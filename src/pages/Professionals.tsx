import { useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import type { Archive, Row } from '../data';
import { routes } from '../nav';
import { A, Badge, Chips, Empty, Field, Hero, NotFound, Section, WithArchive } from '../ui';
import { AnnotationCard } from '../cite';
import { fmtDate, lab, count } from '../labels';
import { getLang, t, useI18n } from '../i18n';
import { norm } from '../search';
import { WorkshopButton } from '../WorkshopButton';
import { workshopOfPro } from '../workshops';

export function proTrades(a: Archive, id: string) {
  return (a.proTrades.get(id) ?? []).map((t) => a.trades.get(t.trade_id)).filter(Boolean) as Row[];
}
export function proPlace(a: Archive, id: string) {
  const aff = (a.proAff.get(id) ?? [])[0];
  return { aff, org: aff ? a.orgs.get(aff.organization_id) : null, loc: aff?.location_id ? a.locations.get(aff.location_id) : null };
}

function List({ a }: { a: Archive }) {
  useI18n();
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const pros = useMemo(() => [...a.pros.values()].sort((x, y) => x.last_name.localeCompare(y.last_name, getLang() === 'en' ? 'en' : 'fr')), [a]);
  const shown = pros.filter((p) => {
    if (status && p.activity_status !== status) return false;
    if (!q) return true;
    const hay = norm([p.display_name, p.biography, ...proTrades(a, p.id).map((t) => t.name), proPlace(a, p.id).loc?.municipality].join(' '));
    return norm(q).split(/\s+/).every((w) => hay.includes(w));
  });
  return (
    <>
      <Hero image="shoemaker-archive" kicker={t('pro.kicker')} title={t('pro.title')}>
        <p>{t('pro.lead')}</p>
      </Hero>
      <div className="toolbar">
        <input className="input" type="search" placeholder={t('pro.filter')} value={q} onChange={(e) => setQ(e.target.value)} aria-label={t('pro.filterAria')} />
        <select className="input" value={status} onChange={(e) => setStatus(e.target.value)} aria-label={t('pro.status')}>
          <option value="">{t('pro.allStatuses')}</option>
          <option value="en_activite">{lab('activity', 'en_activite')}</option>
          <option value="retraite">{lab('activity', 'retraite')}</option>
        </select>
      </div>
      {shown.length === 0 && <Empty>{t('pro.empty')}</Empty>}
      <div className="grid cards-2">
        {shown.map((p) => {
          const { loc } = proPlace(a, p.id);
          return (
            <A key={p.id} to={routes.pro(p.id)} className="card card-link">
              <div className="card-row">
                <span className="avatar" aria-hidden>{p.first_name?.[0]}{p.last_name?.[0]}</span>
                <div>
                  <h3>{p.display_name}</h3>
                  <p className="muted small">{proTrades(a, p.id).map((t) => t.name).join(', ')}{loc ? ` · ${loc.municipality} (${loc.region})` : ''}</p>
                </div>
              </div>
              <p className="small clamp">{p.biography}</p>
              <div className="card-foot">
                <Badge v={p.activity_status}>{lab('activity', p.activity_status)}</Badge>
                <span className="muted small">{count((a.proKh.get(p.id) ?? []).length, 'count.knowHow')} · {count((a.proPractices.get(p.id) ?? []).length, 'count.practice')}</span>
              </div>
            </A>
          );
        })}
      </div>
    </>
  );
}

function Detail({ a, id }: { a: Archive; id: string }) {
  useI18n();
  const p = a.pros.get(id);
  if (!p) return <NotFound what={t('noun.professional')} />;
  const trades = proTrades(a, id);
  const { aff, org, loc } = proPlace(a, id);
  const kh = (a.proKh.get(id) ?? []).map((r) => ({ r, k: a.knowHow.get(r.know_how_id)! })).filter((x) => x.k);
  const sessions = (a.proSessions.get(id) ?? []).map((r) => ({ r, s: a.sessions.get(r.collection_session_id)! })).filter((x) => x.s);
  const res = (a.proRes.get(id) ?? []).map((r) => ({ r, res: a.resources.get(r.resource_id)! })).filter((x) => x.res);
  const practices = a.proPractices.get(id) ?? [];
  const words = (a.proAnn.get(id) ?? []).filter((an) => an.statement_type === 'propos_professionnel');
  const agreements = a.proAgreements.get(id) ?? [];
  return (
    <>
      <nav className="crumbs"><A to={routes.pros()}>{t('nav.professionals')}</A> / {p.display_name}</nav>
      <header className="detail-head">
        <span className="avatar avatar-lg" aria-hidden>{p.first_name?.[0]}{p.last_name?.[0]}</span>
        <div>
          <p className="kicker">{trades.map((t) => t.name).join(' · ')}</p>
          <h1>{p.display_name}</h1>
          <p className="lead">{p.biography}</p>
          <Badge v={p.activity_status}>{lab('activity', p.activity_status)}</Badge>
        </div>
      </header>
      <div className="two-col">
        <div>
          <Section title={t('pro.knowHow')}>
            {kh.length === 0 ? <Empty>{t('pro.knowHowEmpty')}</Empty> : (
              <ul className="list">
                {kh.map(({ r, k }) => (
                  <li key={k.id}>
                    <A to={routes.kh(k.id)}>{k.title}</A> <Badge v={null} kind="neutral">{lab('pkh', r.relationship_type)}</Badge>
                    {r.specific_details && <p className="muted small">{r.specific_details}</p>}
                  </li>
                ))}
              </ul>
            )}
          </Section>
          <Section title={t('pro.practices')}>
            {practices.length === 0 ? <Empty>{t('pro.practicesEmpty')}</Empty> : (
              <ul className="list">
                {practices.map((dp) => (
                  <li key={dp.id}><A to={routes.practice(dp.id)}>{dp.title}</A> <Badge v={dp.validation_status}>{lab('validation', dp.validation_status)}</Badge></li>
                ))}
              </ul>
            )}
          </Section>
          <Section title={t('pro.words')}>
            {words.length === 0 ? <Empty>{t('pro.wordsEmpty')}</Empty> : words.map((an) => <AnnotationCard key={an.id} a={a} an={an} />)}
          </Section>
        </div>
        <aside>
          <div className="panel">
            <dl>
              <Field label={t('pro.workshop')}>{org?.name}</Field>
              <Field label={t('pro.commune')}>{loc ? `${loc.municipality}, ${loc.region}` : null}</Field>
              <Field label={t('pro.role')}>{aff?.role}</Field>
              <Field label={t('pro.since')}>{aff?.start_date ? fmtDate(aff.start_date) : null}</Field>
            </dl>
            <WorkshopButton workshop={workshopOfPro(id)} />
            {loc && <A to={routes.map()} className="mini-link">{t('pro.onMap')}</A>}
            <p className="muted small">{t('pro.privacy')}</p>
          </div>
          <div className="panel">
            <h3>{t('pro.trades')}</h3>
            <Chips items={trades.map((t) => ({ key: t.id, to: routes.trade(t.id), label: t.name }))} />
          </div>
          <div className="panel">
            <h3>{t('pro.sessions')}</h3>
            {sessions.length === 0 ? <Empty>{t('pro.sessionsEmpty')}</Empty> : (
              <ul className="list">
                {sessions.map(({ r, s }) => (
                  <li key={s.id}><A to={routes.session(s.id)}>{s.title}</A><p className="muted small">{fmtDate(s.started_at)} · {r.role}</p></li>
                ))}
              </ul>
            )}
          </div>
          <div className="panel">
            <h3>{t('pro.resources')}</h3>
            {res.length === 0 ? <Empty>{t('pro.resourcesEmpty')}</Empty> : (
              <ul className="list">
                {res.map(({ r, res: x }) => (
                  <li key={x.id + r.role}><A to={routes.resource(x.id)}>{x.title}</A><p className="muted small">{lab('resRole', r.role)}</p></li>
                ))}
              </ul>
            )}
          </div>
          <div className="panel">
            <h3>{t('pro.agreements')}</h3>
            {agreements.length === 0 ? <Empty>{t('pro.agreementsEmpty')}</Empty> : agreements.map((ag) => (
              <p key={ag.id}><A to={routes.agreement(ag.id)}>{ag.title}</A> <Badge v={ag.status}>{lab('agStatus', ag.status)}</Badge></p>
            ))}
          </div>
        </aside>
      </div>
    </>
  );
}

export default function Professionals() {
  useI18n();
  const { id } = useParams();
  return <div className="page"><WithArchive>{(a) => (id ? <Detail a={a} id={id} /> : <List a={a} />)}</WithArchive></div>;
}
