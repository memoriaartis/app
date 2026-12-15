import { useParams } from 'react-router-dom';
import type { Archive, Row } from '../data';
import { routes } from '../nav';
import { A, Badge, Empty, Field, Hero, NotFound, Section, WithArchive } from '../ui';
import { AnnotationCard, Cite } from '../cite';
import { fmtDate, lab, count } from '../labels';
import { getLang, t, useI18n } from '../i18n';

function List({ a }: { a: Archive }) {
  useI18n();
  const all = [...a.practices.values()].sort((x, y) => x.title.localeCompare(y.title, getLang() === 'en' ? 'en' : 'fr'));
  return (
    <>
      <Hero image="luthier-workshop" kicker={t('prac.kicker')} title={t('prac.title')}>
        <p>{t('prac.lead')}</p>
      </Hero>
      {all.length === 0 && <Empty>{t('prac.empty')}</Empty>}
      <div className="grid cards-2">
        {all.map((p) => {
          const pro = a.pros.get(p.professional_id);
          const kh = a.knowHow.get(p.know_how_id);
          return (
            <A key={p.id} to={routes.practice(p.id)} className="card card-link">
              <p className="kicker">{t('prac.version', { name: pro?.display_name ?? '', n: p.version_number })}</p>
              <h3>{p.title}</h3>
              <p className="small clamp">{p.description}</p>
              <div className="card-foot">
                <Badge v={p.validation_status}>{lab('validation', p.validation_status)}</Badge>
                <span className="muted small">{kh?.title} · {count((a.practiceSources.get(p.id) ?? []).length, 'count.source')}</span>
              </div>
            </A>
          );
        })}
      </div>
    </>
  );
}

function SourceItem({ a, s }: { a: Archive; s: Row }) {
  if (s.source_type === 'annotation' && s.annotation_id) {
    const an = a.annotations.get(s.annotation_id);
    return an ? <AnnotationCard a={a} an={an} /> : null;
  }
  if (s.source_type === 'transcription' && s.transcript_segment_id) {
    const sg = a.segments.get(s.transcript_segment_id);
    if (!sg) return null;
    return (
      <blockquote className="quote">
        <p>{sg.text}</p>
        <footer>{sg.speaker_name} <Cite a={a} passageId={sg.source_passage_id} /></footer>
      </blockquote>
    );
  }
  if (s.source_passage_id) return <p className="small"><Cite a={a} passageId={s.source_passage_id} /> {s.assignment_notes && <span className="muted">{s.assignment_notes}</span>}</p>;
  return null;
}

function Detail({ a, id }: { a: Archive; id: string }) {
  const { t } = useI18n();
  const p = a.practices.get(id);
  if (!p) return <NotFound what={t('noun.practice')} />;
  const pro = a.pros.get(p.professional_id);
  const kh = a.knowHow.get(p.know_how_id);
  const trade = p.trade_id ? a.trades.get(p.trade_id) : null;
  const loc = p.location_id ? a.locations.get(p.location_id) : null;
  const steps = a.practiceStepsBy.get(id) ?? [];
  const sources = (a.practiceSources.get(id) ?? []).filter((s) => s.is_active !== false);
  const general = sources.filter((s) => !s.practice_step_id);
  const validator = p.validated_by_professional_id ? a.pros.get(p.validated_by_professional_id) : null;
  return (
    <>
      <nav className="crumbs"><A to={routes.practices()}>{t('nav.practices')}</A> / {p.title}</nav>
      <header className="detail-head plain">
        <div>
          <p className="kicker">{t('prac.kickerDetail', { n: p.version_number })}</p>
          <h1>{p.title}</h1>
          <p className="lead">{p.description}</p>
          <Badge v={p.validation_status}>{lab('validation', p.validation_status)}</Badge>
          {validator && <span className="muted small">{t('prac.validatedBy', { name: validator.display_name, date: fmtDate(p.validated_at) })}</span>}
        </div>
      </header>
      <div className="two-col">
        <div>
          <Section title={t('kh.steps', { n: steps.length })}>
            {steps.length === 0 ? <Empty>{t('prac.noSteps')}</Empty> : (
              <ol className="steps">
                {steps.map((s) => {
                  const ref = s.reference_step_id ? a.steps.get(s.reference_step_id) : null;
                  const src = sources.filter((x) => x.practice_step_id === s.id);
                  return (
                    <li key={s.id} className="step">
                      <h3><span className="step-n">{s.position}</span> {s.title}</h3>
                      {s.description && <p>{s.description}</p>}
                      <dl className="step-facts">
                        <Field label={t('kh.decisions')}>{s.decisions}</Field>
                        <Field label={t('kh.sensations')}>{s.sensations}</Field>
                        <Field label={t('kh.adaptations')}>{s.adaptations}</Field>
                        <Field label={t('kh.errors')}>{s.common_errors}</Field>
                        <Field label={t('kh.corrections')}>{s.corrections}</Field>
                      </dl>
                      {ref && kh && <p className="small muted">{t('prac.refStep')}<A to={routes.kh(kh.id)}>{ref.position}. {ref.title}</A></p>}
                      {src.length > 0 ? <div className="sources">{src.map((x) => <SourceItem key={x.id} a={a} s={x} />)}</div> : <p className="warn-note">{t('prac.noSource')}</p>}
                    </li>
                  );
                })}
              </ol>
            )}
          </Section>
          {general.length > 0 && <Section title={t('prac.generalSources')}>{general.map((x) => <SourceItem key={x.id} a={a} s={x} />)}</Section>}
        </div>
        <aside>
          <dl className="panel">
            <Field label={t('prac.professional')}>{pro && <A to={routes.pro(pro.id)}>{pro.display_name}</A>}</Field>
            <Field label={t('prac.knowHow')}>{kh && <A to={routes.kh(kh.id)}>{kh.title}</A>}</Field>
            <Field label={t('prac.trade')}>{trade && <A to={routes.trade(trade.id)}>{trade.name}</A>}</Field>
            <Field label={t('prac.place')}>{loc ? `${loc.municipality}, ${loc.region}` : null}</Field>
            <Field label={t('prac.conditions')}>{p.practice_conditions}</Field>
          </dl>
        </aside>
      </div>
    </>
  );
}

export default function Practices() {
  useI18n();
  const { id } = useParams();
  return <div className="page"><WithArchive>{(a) => (id ? <Detail a={a} id={id} /> : <List a={a} />)}</WithArchive></div>;
}
