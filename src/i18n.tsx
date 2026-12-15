import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import shellui from '@shellui/sdk';
import { embedded } from './nav';
import { ui } from './ui-strings';

export type Lang = 'fr' | 'en';

const STORAGE = 'memoriaartis.lang';

function browserLang(): Lang {
  try {
    const code = (navigator.language || (navigator as any).userLanguage || '').toLowerCase();
    return code.startsWith('fr') ? 'fr' : 'en';
  } catch {
    return 'en';
  }
}

function readStored(): Lang | null {
  try {
    const v = localStorage.getItem(STORAGE);
    if (v === 'fr' || v === 'en') return v;
  } catch {
    /* private mode */
  }
  return null;
}

function writeStored(lang: Lang) {
  try {
    localStorage.setItem(STORAGE, lang);
  } catch {
    /* private mode */
  }
}

function shellLang(settings?: any): Lang | null {
  const code = settings?.language?.code;
  return code === 'fr' || code === 'en' ? code : null;
}

/** Initial choice: stored switcher value, otherwise the browser language (English if not French). */
export function initialLang(): Lang {
  return readStored() ?? browserLang();
}

type Vars = Record<string, string | number>;

function fill(template: string, vars?: Vars) {
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (_, k) => (vars[k] != null ? String(vars[k]) : `{${k}}`));
}

let current: Lang = 'fr';

export const getLang = () => current;

export function t(key: string, vars?: Vars): string {
  const row = ui[key];
  const raw = row?.[current] ?? row?.fr ?? key;
  return fill(raw, vars);
}

export function tn(n: number, oneKey: string, manyKey: string, vars?: Vars): string {
  return t(n > 1 ? manyKey : oneKey, { n, ...vars });
}

type Ctx = { lang: Lang; setLang: (l: Lang) => void; t: typeof t; tn: typeof tn };
const I18nCtx = createContext<Ctx>({ lang: 'fr', setLang: () => {}, t, tn });

function applyDocumentLang(lang: Lang) {
  current = lang;
  if (typeof document !== 'undefined') document.documentElement.lang = lang;
}

function pushShellLang(lang: Lang) {
  if (!embedded) return;
  try {
    shellui.sendMessageToParent({
      type: 'SHELLUI_SETTINGS_UPDATED',
      payload: { settings: { language: { code: lang } } },
    } as any);
  } catch {
    /* standalone, or the shell refused the update */
  }
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() => {
    const initial = initialLang();
    applyDocumentLang(initial);
    return initial;
  });

  const setLang = useCallback((next: Lang) => {
    applyDocumentLang(next);
    writeStored(next);
    setLangState(next);
    pushShellLang(next);
  }, []);

  useEffect(() => {
    const onSettings = (m: any) => {
      const st = m?.payload?.settings ?? m?.payload;
      const code = shellLang(st);
      if (!code) return;
      setLangState((prev) => {
        if (prev === code) return prev;
        applyDocumentLang(code);
        writeStored(code);
        return code;
      });
    };
    const off1 = shellui.addMessageListener('SHELLUI_SETTINGS', onSettings);
    const off2 = shellui.addMessageListener('SHELLUI_SETTINGS_UPDATED', onSettings);
    // If the shell already has a language and the user has not chosen one in the app, follow the shell only
    // when it matches a stored shell preference later; first paint stays on browser or stored app lang.
    return () => {
      off1();
      off2();
    };
  }, []);

  return <I18nCtx.Provider value={{ lang, setLang, t, tn }}>{children}</I18nCtx.Provider>;
}

export const useI18n = () => useContext(I18nCtx);

export function LanguageSwitch({ className = 'lang-switch' }: { className?: string }) {
  const { lang, setLang } = useI18n();
  return (
    <div className={className} role="group" aria-label={t('lang.group')}>
      <button type="button" className={lang === 'fr' ? 'on' : ''} onClick={() => setLang('fr')} aria-pressed={lang === 'fr'} lang="fr">
        FR
      </button>
      <button type="button" className={lang === 'en' ? 'on' : ''} onClick={() => setLang('en')} aria-pressed={lang === 'en'} lang="en">
        EN
      </button>
    </div>
  );
}
