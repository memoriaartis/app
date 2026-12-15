import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { ArchiveError, buildArchive, fetchArchive, type Archive, type Tables } from './data';
import { useI18n } from './i18n';
import { localizeTables } from './localize';

type State = { status: 'loading' } | { status: 'error'; error: ArchiveError } | { status: 'ready'; archive: Archive };
const Ctx = createContext<{ state: State; reload: () => void }>({ state: { status: 'loading' }, reload: () => {} });

const CACHE_KEY = 'memoriaartis.archive.v1';
const CACHE_MS = 5 * 60 * 1000;

function readCache(): Tables | null {
  try {
    const raw = sessionStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const { at, data } = JSON.parse(raw);
    return Date.now() - at < CACHE_MS ? data : null;
  } catch {
    return null;
  }
}

export function ArchiveProvider({ children }: { children: ReactNode }) {
  const { lang } = useI18n();
  const [raw, setRaw] = useState<Tables | null>(() => readCache());
  const [error, setError] = useState<ArchiveError | null>(null);
  const [loading, setLoading] = useState(() => !readCache());

  const load = useCallback(async (force = false) => {
    if (!force && readCache()) {
      setRaw(readCache());
      setError(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const data = await fetchArchive();
      try {
        sessionStorage.setItem(CACHE_KEY, JSON.stringify({ at: Date.now(), data }));
      } catch {
        /* storage full: keep in memory only */
      }
      setRaw(data);
    } catch (e) {
      setError(e instanceof ArchiveError ? e : new ArchiveError('unknown', String(e)));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const archive = useMemo(() => (raw ? buildArchive(localizeTables(raw, lang)) : null), [raw, lang]);
  const state: State = loading && !archive
    ? { status: 'loading' }
    : error && !archive
      ? { status: 'error', error }
      : archive
        ? { status: 'ready', archive }
        : { status: 'loading' };

  return <Ctx.Provider value={{ state, reload: () => load(true) }}>{children}</Ctx.Provider>;
}

export const useArchiveState = () => useContext(Ctx);
