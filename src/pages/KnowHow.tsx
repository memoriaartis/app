import { useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import type { Archive, Row } from '../data';
import { routes } from '../nav';
import { A, Badge, Chips, Empty, Field, Hero, NotFound, Section, WithArchive } from '../ui';
import { AnnotationCard } from '../cite';
import { lab, count } from '../labels';
import { getLang, t, useI18n } from '../i18n';
import { norm } from '../search';
import Graph from '../graph';

function khTrades(a: Archive, id: string) {
  return (a.khTrades.get(id) ?? []).map((r) => a.trades.get(r.trade_id)).filter(Boolean) as Row[];
}

function List({ a }: { a: Archive }) {
  useI18n();
  const [q, setQ] = useState('');
  const [type, setType] = useState('');
  const all = useMemo(() => [...a.knowHow.values()].sort((x, y) => x.title.localeCompare(y.title, getLang() === 'en' ? 'en' : 'fr')), [a]);
  const shown = all.filter((k) => (!type || k.record_type === type) && (!q || norm([k.title, k.summary, k.code, ...khTrades(a, k.id).map((t) => t.name)].join(' ')).includes(norm(q))));
  return (
    <>
      <Hero image="lathe-workshop" kicker={t('kh.kicker')} title={t('kh.title')}>
        <p>{t('kh.lead')}</p>
        <p><A to={routes.graph()} className="btn btn-light">{t('kh.exploreGraph')}</A></p>
      </Hero>
      <div className="toolbar">
        <input className="input" type="search" placeholder={t('kh.filter')} value={q} onChange={(e) => setQ(e.target.value)} aria-label={t('kh.filterAria')} />
        <select className="input" value={type} onChange={(e) => setType(e.target.value)} aria-label={t('kh.type')}>
          <option value="">{t('kh.allTypes')}</option>
          {['savoir_faire', 'competence', 'geste', 'connaissance', 'processus'].map((t) => <option key={t} value={t}>{lab('recordType', t)}</option>)}
        </select>
      </div>
      {shown.length === 0 && <Empty>{t('kh.empty')}</Empty>}
      <div className="grid cards-2">
        {shown.map((k) => (
          <A key={k.id} to={routes.kh(k.id)} className="card card-link">
            <p className="kicker">{lab('recordType', k.record_type)} · {k.code}</p>
            <h3>{k.title}</h3>
            <p className="small clamp">{k.summary}</p>
            <div className="card-foot">
              <Badge v={k.documentation_status}>{lab('docStatus', k.documentation_status)}</Badge>
              <span className="muted small">{count((a.khSteps.get(k.id) ?? []).length, 'count.step')} · {count((a.khAnn.get(k.id) ?? []).length, 'count.annotation')}</span>
            </div>
          </A>
        ))}
      </div>
    </>
  );
}

function Detail({ a, id }: { a: Archive; id: string }) {
  const { t } = useI18n();
  const k = a.knowHow.get(id);
  if (!k) return <NotFound what={t('noun.sheet')} />;
  const steps = a.khSteps.get(id) ?? [];
  const trades = khTrades(a, id);
  const pros = (a.khPros.get(id) ?? []).map((r) => ({ r, p: a.pros.get(r.professional_id)! })).filter((x) => x.p);
  const relsOut = (a.relsFrom.get(id) ?? []).map((r) => ({ r, k: a.knowHow.get(r.target_know_how_id)! })).filter((x) => x.k);
  const relsIn = (a.relsTo.get(id) ?? []).map((r) => ({ r, k: a.knowHow.get(r.know_how_id)! })).filter((x) => x.k);
  const tools = a.khTools.get(id) ?? [];
  const resources = (a.khRes.get(id) ?? []).map((r) => a.resources.get(r.resource_id)).filter(Boolean) as Row[];
  const anns = a.khAnn.get(id) ?? [];
  const practices = a.khPractices.get(id) ?? [];
  const stepAnns = (stepId: string) => anns.filter((x) => x.know_how_step_id === stepId);
  const generalAnns = anns.filter((x) => !x.know_how_step_id);
  return (
    <>
      <nav className="crumbs"><A to={routes.khs()}>{t('nav.knowHow')}</A> / {k.title}</nav>
      <header className="detail-head plain">
        <div>
          <p className="kicker">{lab('recordType', k.record_type)} · {k.code}</p>
          <h1>{k.title}</h1>
          <p className="lead">{k.summary}</p>
          <Badge v={k.documentation_status}>{lab('docStatus', k.documentation_status)}</Badge>{' '}
          <Chips items={trades.map((t) => ({ key: t.id, to: routes.trade(t.id), label: t.name }))} />
        </div>
      </header>
      <div className="two-col">
        <div>
          <dl className="panel facts">
            <Field label={t('kh.objective')}>{k.objective}</Field>
            <Field label={t('kh.context')}>{k.context}</Field>
            <Field label={t('kh.scope')}>{k.scope}</Field>
            <Field label={t('kh.prereq')}>{k.prerequisite_notes}</Field>
            <Field label={t('kh.outcome')}>{k.outcome_criteria}</Field>
            <Field label={t('kh.limits')}>{k.limitations}</Field>
          </dl>
          <Section title={t('kh.steps', { n: steps.length })}>
            {steps.length === 0 ? <Empty>{t('kh.stepsTodo')}</Empty> : (
              <ol className="steps">
                {steps.map((s) => {
                  const uses = (a.stepUses.get(s.id) ?? []).map((u) => a.knowHow.get(u.used_know_how_id)).filter(Boolean) as Row[];
                  const sa = stepAnns(s.id);
                  return (
                    <li key={s.id} className="step">
                      <h3><span className="step-n">{s.position}</span> {s.title}</h3>
                      {s.description && <p>{s.description}</p>}
                      <dl className="step-facts">
                        <Field label={t('kh.decisions')}>{s.decisions}</Field>
                        <Field label={t('kh.sensations')}>{s.sensations}</Field>
                        <Field label={t('kh.constraints')}>{s.constraints}</Field>
                        <Field label={t('kh.adaptations')}>{s.adaptations}</Field>
                        <Field label={t('kh.errors')}>{s.common_errors}</Field>
                        <Field label={t('kh.corrections')}>{s.corrections}</Field>
                        <Field label={t('kh.criterion')}>{s.outcome_criteria}</Field>
                      </dl>
                      {uses.length > 0 && <p className="small">{t('kh.uses')}{uses.map((u, i) => <span key={u.id}>{i ? ', ' : ''}<A to={routes.kh(u.id)}>{u.title}</A></span>)}</p>}
                      {sa.map((an) => <AnnotationCard key={an.id} a={a} an={an} showKh={false} />)}
                    </li>
                  );
                })}
              </ol>
            )}
          </Section>
          {generalAnns.length > 0 && (
            <Section title={t('kh.sheetAnnotations')}>
              {generalAnns.map((an) => <AnnotationCard key={an.id} a={a} an={an} showKh={false} />)}
            </Section>
          )}
          {anns.length === 0 && <p className="empty">{t('kh.noAnnotations')}</p>}
        </div>
        <aside>
          <div className="panel">
            <h3>{t('kh.links')}</h3>
            {relsOut.length + relsIn.length === 0 ? <Empty>{t('kh.noLinks')}</Empty> : (
              <ul className="list">
                {relsOut.map(({ r, k: o }) => <li key={r.id}><Badge v={null} kind="neutral">{lab('relType', r.relationship_type)}</Badge> <A to={routes.kh(o.id)}>{o.title}</A>{r.justification && <p className="muted small">{r.justification}</p>}</li>)}
                {relsIn.map(({ r, k: o }) => <li key={r.id}><A to={routes.kh(o.id)}>{o.title}</A> <span className="muted small">{t('kh.citedAs', { rel: lab('relType', r.relationship_type).toLowerCase() })}</span></li>)}
              </ul>
            )}
            <div className="mini-graph"><Graph a={a} focus={id} compact /></div>
            <A to={routes.graph(id)} className="mini-link">{t('kh.openGraph')}</A>
          </div>
          <div className="panel">
            <h3>{t('kh.professionals')}</h3>
            {pros.length === 0 ? <Empty>{t('kh.noPros')}</Empty> : (
              <ul className="list">{pros.map(({ r, p }) => <li key={p.id}><A to={routes.pro(p.id)}>{p.display_name}</A> <span className="muted small">{lab('pkh', r.relationship_type)}</span></li>)}</ul>
            )}
          </div>
          <div className="panel">
            <h3>{t('kh.sources')}</h3>
            {resources.length === 0 ? <Empty>{t('kh.noSources')}</Empty> : (
              <ul className="list">{resources.map((r) => <li key={r.id}><A to={routes.resource(r.id)}>{r.title}</A> <span className="muted small">{lab('resType', r.resource_type)}</span></li>)}</ul>
            )}
          </div>
          {practices.length > 0 && (
            <div className="panel">
              <h3>{t('kh.practices')}</h3>
              <ul className="list">{practices.map((p) => <li key={p.id}><A to={routes.practice(p.id)}>{p.title}</A></li>)}</ul>
            </div>
          )}
          <div className="panel">
            <h3>{t('kh.tools')}</h3>
            {tools.length === 0 ? <Empty>{t('kh.noTools')}</Empty> : (
              <ul className="list">{tools.map((t) => { const pr = a.prodRes.get(t.production_resource_id); return pr ? <li key={t.id}>{pr.name} <span className="muted small">{lab('prodType', pr.production_resource_type)}{t.quantity ? ` · ${t.quantity} ${t.unit ?? ''}` : ''}</span></li> : null; })}</ul>
            )}
          </div>
        </aside>
      </div>
    </>
  );
}

export default function KnowHow() {
  useI18n();
  const { id } = useParams();
  return <div className="page"><WithArchive>{(a) => (id ? <Detail a={a} id={id} /> : <List a={a} />)}</WithArchive></div>;
}
