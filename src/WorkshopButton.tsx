import { lazy, Suspense, useState } from 'react';
import type { Workshop } from './workshops';
import { t, useI18n } from './i18n';

const Viewer = lazy(() => import('./WorkshopViewer'));

/** "Visiter l'atelier" button. The viewer chunk is only fetched on first click. */
export function WorkshopButton({ workshop, className = 'btn' }: { workshop?: Workshop; className?: string }) {
  useI18n();
  const [open, setOpen] = useState(false);
  if (!workshop) return null;
  return (
    <>
      <button className={className} onClick={() => setOpen(true)}>{t('wk.visit')}</button>
      {open && <Suspense fallback={<div className="wk"><div className="wk-msg" role="status"><p>{t('loading.workshop')}</p></div></div>}><Viewer workshop={workshop} onClose={() => setOpen(false)} /></Suspense>}
    </>
  );
}
