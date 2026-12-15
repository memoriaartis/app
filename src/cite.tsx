import type { Archive, Row } from './data';
import { passageResource } from './data';
import { routes } from './nav';
import { A, Badge } from './ui';
import { fmtMs, lab } from './labels';
import { t } from './i18n';

export function passageLabel(p: Row) {
  if (p.locator_type === 'temps') return t('cite.time', { start: fmtMs(p.start_ms), end: fmtMs(p.end_ms) });
  if (p.locator_type === 'pages') return p.start_page === p.end_page ? t('cite.page', { n: p.start_page }) : t('cite.pages', { start: p.start_page, end: p.end_page });
  return t('cite.whole');
}

/** A source citation chip: resource title plus locator, linking to the resource at that moment. */
export function Cite({ a, passageId, label }: { a: Archive; passageId: string; label?: string }) {
  const p = a.passages.get(passageId);
  const r = passageResource(a, passageId);
  if (!p || !r) return null;
  const at = p.locator_type === 'temps' ? p.start_ms / 1000 : undefined;
  return (
    <A to={routes.resource(r.id, at)} className="cite" title={t('cite.open')}>
      <span className="cite-icon" aria-hidden>
        {r.resource_type === 'video' ? '▶' : r.resource_type === 'audio' ? '♪' : '¶'}
      </span>
      <span className="cite-text">
        {label ?? r.title} <span className="cite-loc">{passageLabel(p)}</span>
      </span>
    </A>
  );
}

export function AnnotationCard({ a, an, showKh = true, active = false }: { a: Archive; an: Row; showKh?: boolean; active?: boolean }) {
  const pro = an.professional_id ? a.pros.get(an.professional_id) : null;
  const kh = an.know_how_id ? a.knowHow.get(an.know_how_id) : null;
  const step = an.know_how_step_id ? a.steps.get(an.know_how_step_id) : null;
  return (
    <article className={`annotation st-${an.statement_type} ${active ? 'is-active' : ''}`}>
      <div className="annotation-head">
        <span className={`stmt stmt-${an.statement_type}`}>{lab('statement', an.statement_type)}</span>
        <Badge v={null} kind="neutral">
          {lab('category', an.category)}
        </Badge>
        <Badge v={an.validation_status}>{lab('validation', an.validation_status)}</Badge>
      </div>
      <p className="annotation-body">
        {an.statement_type === 'propos_professionnel' ? <q>{an.content}</q> : an.content}
      </p>
      <div className="annotation-meta">
        {pro && (
          <A to={routes.pro(pro.id)} className="mini-link">
            {pro.display_name}
          </A>
        )}
        {showKh && kh && (
          <A to={routes.kh(kh.id)} className="mini-link">
            {kh.title}
            {step ? t('cite.step', { n: step.position }) : ''}
          </A>
        )}
        <Cite a={a} passageId={an.source_passage_id} />
      </div>
    </article>
  );
}
