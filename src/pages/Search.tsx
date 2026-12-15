import { useEffect, useMemo, useState, type ReactElement } from "react";
import { useSearchParams } from 'react-router-dom';
import type { Archive } from '../data';
import { A, Empty, Hero, WithArchive } from '../ui';
import { search, norm } from '../search';
import { t, useI18n } from '../i18n';
import { routes } from '../nav';

const SUGGEST = ['osier', 'trempe', 'pigeage', 'tour', 'Jura', 'sensation', 'erreur', 'IA'];

function Mark({ text, q }: { text: string; q: string }) {
  const words = norm(q).split(/[^a-z0-9]+/).filter((w) => w.length > 1);
  if (!words.length) return <>{text}</>;
  const n = norm(text);
  const marks: [number, number][] = [];
  for (const w of words) { let i = n.indexOf(w); while (i >= 0) { marks.push([i, i + w.length]); i = n.indexOf(w, i + w.length); } }
  marks.sort((x, y) => x[0] - y[0]);
  const out: (string | ReactElement)[] = [];
  let pos = 0;
  marks.forEach(([s, e], k) => { if (s < pos) return; out.push(text.slice(pos, s)); out.push(<mark key={k}>{text.slice(s, e)}</mark>); pos = e; });
  out.push(text.slice(pos));
  return <>{out}</>;
}

function Results({ a }: { a: Archive }) {
  useI18n();
  const [params, setParams] = useSearchParams();
  const qParam = params.get('q') ?? '';
  const [q, setQ] = useState(qParam);
  const [kind, setKind] = useState('');
  // Keep the field in sync when the hash query changes (deep links, suggestions, back).
  useEffect(() => { setQ(qParam); }, [qParam]);
  useEffect(() => {
    const t = setTimeout(() => {
      if (q !== qParam) setParams(q ? { q } : {}, { replace: true });
    }, 250);
    return () => clearTimeout(t);
  }, [q, qParam, setParams]);
  const hits = useMemo(() => search(a, q), [a, q]);
  const kinds = [...new Map(hits.map((h) => [h.kind, h.kindLabel])).entries()];
  const shown = kind ? hits.filter((h) => h.kind === kind) : hits;
  return (
    <>
      <Hero kicker={t('search.kicker')} title={t('search.title')}>
        <p>{t('search.lead')}</p>
      </Hero>
      <input className="input input-lg" type="search" autoFocus placeholder={t('search.placeholder')} value={q} onChange={(e) => { setQ(e.target.value); setKind(''); }} aria-label={t('search.aria')} />
      {!q && <p className="suggest">{t('search.try')} {SUGGEST.map((s) => <button key={s} className="chip" onClick={() => setQ(s)}>{s}</button>)}</p>}
      {q && (
        <div className="facets">
          <button className={`chip ${!kind ? 'on' : ''}`} onClick={() => setKind('')}>{t('search.all', { n: hits.length })}</button>
          {kinds.map(([k, l]) => <button key={k} className={`chip ${kind === k ? 'on' : ''}`} onClick={() => setKind(k)}>{l} ({hits.filter((h) => h.kind === k).length})</button>)}
        </div>
      )}
      {q && shown.length === 0 && <Empty>{t('search.empty', { q })}</Empty>}
      <ul className="results">
        {shown.slice(0, 80).map((h) => (
          <li key={h.kind + h.id}>
            <A to={h.to} className="result">
              <span className="kicker">{h.kindLabel}</span>
              <strong><Mark text={h.title} q={q} /></strong>
              {h.snippet && <span className="small muted"><Mark text={h.snippet} q={q} /></span>}
            </A>
          </li>
        ))}
      </ul>
      {shown.length > 80 && <p className="muted small">{t('search.truncated')}</p>}
      <p className="muted small"><A to={routes.khs()}>{t('search.browse')}</A></p>
    </>
  );
}

export default function Search() {
  useI18n();
  return <div className="page"><WithArchive>{(a) => <Results a={a} />}</WithArchive></div>;
}
