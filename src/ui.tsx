import { type ReactNode, type MouseEvent } from 'react';
import { go } from './nav';
import { tone } from './labels';
import { useArchiveState } from './store';
import type { Archive } from './data';
import { LanguageSwitch, useI18n } from './i18n';

const BASE = import.meta.env.BASE_URL;
export const img = (name: string) => `${BASE}brand/images/${name}.jpg`;

export function A({ to, children, className, title }: { to: string; children: ReactNode; className?: string; title?: string }) {
  const onClick = (e: MouseEvent) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    go(to);
  };
  return (
    <a href={'#' + to} onClick={onClick} className={className} title={title}>
      {children}
    </a>
  );
}

export function Badge({ v, children, kind }: { v?: string | null; children: ReactNode; kind?: string }) {
  return <span className={`badge badge-${kind ?? tone(v)}`}>{children}</span>;
}

export function Hero({ image, kicker, title, children, credit }: { image?: string; kicker?: string; title: ReactNode; children?: ReactNode; credit?: string }) {
  const { t } = useI18n();
  return (
    <header className={`hero ${image ? 'hero-img' : ''}`}>
      {image && (
        <figure className="hero-figure">
          <img src={img(image)} alt="" decoding="async" fetchPriority="high" />
          <figcaption>{t('photo.credit')}{credit ? `, ${credit}` : ''}</figcaption>
        </figure>
      )}
      <div className="hero-text">
        {kicker && <p className="kicker">{kicker}</p>}
        <h1>{title}</h1>
        {children && <div className="lead">{children}</div>}
      </div>
    </header>
  );
}

export function Section({ title, children, aside, id }: { title: ReactNode; children: ReactNode; aside?: ReactNode; id?: string }) {
  return (
    <section className="section" id={id}>
      <div className="section-head">
        <h2>{title}</h2>
        {aside}
      </div>
      {children}
    </section>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="empty">{children}</p>;
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  if (children == null || children === '' || children === false) return null;
  return (
    <div className="field">
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

export function DemoBanner() {
  const { t } = useI18n();
  return (
    <div className="demo-banner" role="note">
      <span><strong>{t('demo.kicker')}</strong> {t('demo.banner')}</span>
      <LanguageSwitch />
    </div>
  );
}

export function Loading({ label }: { label?: string }) {
  const { t } = useI18n();
  return (
    <div className="state" aria-busy="true">
      <div className="spinner" />
      <p>{label ?? t('loading.archive')}…</p>
      <div className="skeleton">
        <span />
        <span />
        <span />
      </div>
    </div>
  );
}

export function ErrorState({ title, message, onRetry }: { title: string; message: string; onRetry?: () => void }) {
  const { t } = useI18n();
  return (
    <div className="state state-error" role="alert">
      <h2>{title}</h2>
      <p>{message}</p>
      {onRetry && (
        <button className="btn" onClick={onRetry}>
          {t('retry')}
        </button>
      )}
    </div>
  );
}

export function NotFound({ what }: { what: string }) {
  const { t } = useI18n();
  return <ErrorState title={t('notFound.what', { what })} message={t('notFound.message')} />;
}

/** Renders children with the archive, or the loading and error states. */
export function WithArchive({ children }: { children: (a: Archive) => ReactNode }) {
  const { t } = useI18n();
  const { state, reload } = useArchiveState();
  if (state.status === 'loading') return <Loading />;
  if (state.status === 'error') {
    const code = state.error.code;
    const vars = { status: state.error.status ?? '' };
    const title = t(`error.${code}.title`) === `error.${code}.title` ? t('error.archive') : t(`error.${code}.title`);
    const message = t(`error.${code}.message`, vars) === `error.${code}.message` ? state.error.message : t(`error.${code}.message`, vars);
    return <ErrorState title={title} message={message} onRetry={reload} />;
  }
  return <>{children(state.archive)}</>;
}

export function Chips({ items }: { items: { to: string; label: string; key: string }[] }) {
  if (!items.length) return null;
  return (
    <div className="chips">
      {items.map((i) => (
        <A key={i.key} to={i.to} className="chip">
          {i.label}
        </A>
      ))}
    </div>
  );
}
