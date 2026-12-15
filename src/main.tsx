import { StrictMode, Suspense, lazy } from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useEffect } from 'react';
import shellui from '@shellui/sdk';
import { ArchiveProvider } from './store';
import { embedded } from './nav';
import { A, DemoBanner, Loading } from './ui';
import { I18nProvider, useI18n } from './i18n';
const MapPage = lazy(() => import('./pages/MapPage'));
const Professionals = lazy(() => import('./pages/Professionals'));
const Trades = lazy(() => import('./pages/Trades'));
const KnowHow = lazy(() => import('./pages/KnowHow'));
const GraphPage = lazy(() => import('./pages/GraphPage'));
const Sessions = lazy(() => import('./pages/Sessions'));
const Practices = lazy(() => import('./pages/Practices'));
const Rights = lazy(() => import('./pages/Rights'));
const Search = lazy(() => import('./pages/Search'));
import './styles.css';

function ScrollTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function StandaloneNav() {
  const { t } = useI18n();
  if (embedded) return null;
  const items: [string, string][] = [['/carte', t('nav.map')], ['/professionnels', t('nav.professionals')], ['/metiers', t('nav.trades')], ['/savoir-faire', t('nav.knowHow')], ['/graphe', t('nav.graph')], ['/sessions', t('nav.sessions')], ['/pratiques', t('nav.practices')], ['/droits', t('nav.rights')], ['/recherche', t('nav.search')]];
  return (
    <div className="standalone">
      <p>{t('standalone.hint')} <a href="/">{t('standalone.open')}</a></p>
      <nav>{items.map(([to, l]) => <A key={to} to={to}>{l}</A>)}</nav>
    </div>
  );
}

function App() {
  const { t } = useI18n();
  return (
    <HashRouter>
      <ScrollTop />
      <StandaloneNav />
      <DemoBanner />
      <ArchiveProvider>
        <Suspense fallback={<div className="page"><Loading label={t('loading')} /></div>}>
        <Routes>
          <Route path="/" element={<Navigate to="/carte" replace />} />
          <Route path="/carte" element={<MapPage />} />
          <Route path="/professionnels" element={<Professionals />} />
          <Route path="/professionnels/:id" element={<Professionals />} />
          <Route path="/metiers" element={<Trades />} />
          <Route path="/metiers/:id" element={<Trades />} />
          <Route path="/savoir-faire" element={<KnowHow />} />
          <Route path="/savoir-faire/:id" element={<KnowHow />} />
          <Route path="/graphe" element={<GraphPage />} />
          <Route path="/graphe/:id" element={<GraphPage />} />
          <Route path="/sessions" element={<Sessions />} />
          <Route path="/sessions/ressource/:rid" element={<Sessions />} />
          <Route path="/sessions/:id" element={<Sessions />} />
          <Route path="/pratiques" element={<Practices />} />
          <Route path="/pratiques/:id" element={<Practices />} />
          <Route path="/droits" element={<Rights />} />
          <Route path="/droits/:id" element={<Rights />} />
          <Route path="/recherche" element={<Search />} />
          <Route path="*" element={<div className="page"><div className="state"><h2>{t('notFound.page')}</h2><p><A to="/carte">{t('notFound.back')}</A></p></div></div>} />
        </Routes>
        </Suspense>
      </ArchiveProvider>
      <footer className="app-foot">
        {t('footer')}
      </footer>
    </HashRouter>
  );
}

function applyMode(settings: any) {
  const mode = settings?.appearance?.mode ?? (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  document.documentElement.classList.toggle('dark', mode === 'dark');
}

async function boot() {
  try {
    await shellui.init();
  } catch {
    /* standalone: the app still renders and explains how to sign in */
  }
  applyMode(shellui.initialSettings);
  const onSettings = (m: any) => {
    const st = m?.payload?.settings ?? m?.payload;
    if (st?.appearance) applyMode(st);
    else setTimeout(() => applyMode(shellui.initialSettings), 0);
  };
  shellui.addMessageListener('SHELLUI_SETTINGS', onSettings);
  shellui.addMessageListener('SHELLUI_SETTINGS_UPDATED', onSettings);
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <I18nProvider>
        <App />
      </I18nProvider>
    </StrictMode>,
  );
}
boot();
