import shellui from '@shellui/sdk';

export const embedded = typeof window !== 'undefined' && window.parent !== window;

/** Shell route for an app path like "/professionnels/<id>". Inside the shell, the shell navigates
 * (so the sidebar follows); standalone, the hash router does. */
export function go(path: string) {
  const p = path.startsWith('/') ? path : '/' + path;
  if (embedded) {
    try {
      shellui.navigate(p);
      return;
    } catch {
      /* fall back to the hash router */
    }
  }
  window.location.hash = '#' + p;
}

export const routes = {
  map: () => '/carte',
  pro: (id: string) => `/professionnels/${id}`,
  pros: () => '/professionnels',
  trade: (id: string) => `/metiers/${id}`,
  trades: () => '/metiers',
  kh: (id: string) => `/savoir-faire/${id}`,
  khs: () => '/savoir-faire',
  graph: (id?: string) => (id ? `/graphe/${id}` : '/graphe'),
  session: (id: string) => `/sessions/${id}`,
  sessions: () => '/sessions',
  resource: (id: string, t?: number) => `/sessions/ressource/${id}${t != null ? `?t=${Math.floor(t)}` : ''}`,
  practice: (id: string) => `/pratiques/${id}`,
  practices: () => '/pratiques',
  rights: () => '/droits',
  agreement: (id: string) => `/droits/${id}`,
  search: (q?: string) => (q ? `/recherche?q=${encodeURIComponent(q)}` : '/recherche'),
};
