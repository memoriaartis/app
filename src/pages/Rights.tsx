import { useParams } from 'react-router-dom';
import type { Archive } from '../data';
import { routes } from '../nav';
import { A, Badge, Empty, Field, Hero, NotFound, Section, WithArchive } from '../ui';
import { fmtDate, lab, count } from '../labels';
import { getLang, t, useI18n } from '../i18n';

const USAGES = ['conservation', 'consultation', 'diffusion', 'reutilisation', 'ia_transmission_interne', 'entrainement_ia_externe'];

function Overview({ a }: { a: Archive }) {
  useI18n();
  const agreements = [...a.agreements.values()].sort((x, y) => x.title.localeCompare(y.title, getLang() === 'en' ? 'en' : 'fr'));
  const resIds = [...new Set(a.rights.map((r) => r.resource_id))];
  return (
    <>
      <Hero image="jewellery-sketch" kicker={t('rights.kicker')} title={t('rights.title')}>
        <p>{t('rights.lead')}</p>
      </Hero>
      <Section title={t('rights.agreements')}>
        {agreements.length === 0 ? <Empty>{t('rights.noAgreements')}</Empty> : (
          <div className="grid cards-2">
            {agreements.map((ag) => {
              const pro = ag.professional_id ? a.pros.get(ag.professional_id) : null;
              return (
                <A key={ag.id} to={routes.agreement(ag.id)} className="card card-link">
                  <h3>{ag.title}</h3>
                  <p className="muted small">{pro?.display_name}{ag.signed_on ? t('rights.signedOn', { date: fmtDate(ag.signed_on) }) : ''}</p>
                  <p className="small clamp">{ag.conditions}</p>
                  <div className="card-foot"><Badge v={ag.status}>{lab('agStatus', ag.status)}</Badge><span className="muted small">{count((a.agRights.get(ag.id) ?? []).length, 'count.right')}</span></div>
                </A>
              );
            })}
          </div>
        )}
      </Section>
      <Section title={t('rights.matrix')}>
        {resIds.length === 0 ? <Empty>{t('rights.noRights')}</Empty> : (
          <div className="table-wrap">
            <table className="matrix">
              <thead><tr><th>{t('rights.resourceCol')}</th>{USAGES.map((u) => <th key={u}>{lab('usage', u)}</th>)}</tr></thead>
              <tbody>
                {resIds.map((rid) => {
                  const r = a.resources.get(rid);
                  const rows = a.resRights.get(rid) ?? [];
                  return (
                    <tr key={rid}>
                      <th scope="row">{r ? <A to={routes.resource(r.id)}>{r.title}</A> : t('noun.resource')}</th>
                      {USAGES.map((u) => {
                        const x = rows.find((y) => y.usage === u);
                        return <td key={u}>{x ? <Badge v={x.decision}>{lab('decision', x.decision)}</Badge> : <span className="muted small" title={t('rights.undefinedTitle')}>{t('rights.undefined')}</span>}</td>;
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Section>
    </>
  );
}

function Agreement({ a, id }: { a: Archive; id: string }) {
  const { t } = useI18n();
  const ag = a.agreements.get(id);
  if (!ag) return <NotFound what={t('noun.agreement')} />;
  const pro = ag.professional_id ? a.pros.get(ag.professional_id) : null;
  const org = ag.organization_id ? a.orgs.get(ag.organization_id) : null;
  const ev = ag.evidence_resource_id ? a.resources.get(ag.evidence_resource_id) : null;
  const rights = a.agRights.get(id) ?? [];
  return (
    <>
      <nav className="crumbs"><A to={routes.rights()}>{t('nav.rights')}</A> / {ag.title}</nav>
      <header className="detail-head plain"><div>
        <p className="kicker">{t('noun.agreement')}</p>
        <h1>{ag.title}</h1>
        <Badge v={ag.status}>{lab('agStatus', ag.status)}</Badge>
      </div></header>
      <div className="two-col">
        <Section title={t('rights.granted')}>
          {rights.length === 0 ? <Empty>{t('rights.noneYet')}</Empty> : (
            <ul className="list">
              {rights.map((x) => {
                const r = a.resources.get(x.resource_id);
                return <li key={x.id}><Badge v={x.decision}>{lab('decision', x.decision)}</Badge> {lab('usage', x.usage)} {t('rights.on')} {r ? <A to={routes.resource(r.id)}>{r.title}</A> : t('rights.aResource')}<p className="muted small">{t('rights.public', { audience: x.target_audience })}{x.authorized_until ? t('rights.until', { date: fmtDate(x.authorized_until) }) : ''}{x.conditions ? ` · ${x.conditions}` : ''}</p></li>;
              })}
            </ul>
          )}
        </Section>
        <aside><dl className="panel">
          <Field label={t('rights.professional')}>{pro && <A to={routes.pro(pro.id)}>{pro.display_name}</A>}</Field>
          <Field label={t('rights.organisation')}>{org?.name}</Field>
          <Field label={t('rights.signed')}>{ag.signed_on ? fmtDate(ag.signed_on) : null}</Field>
          <Field label={t('rights.conditions')}>{ag.conditions}</Field>
          <Field label={t('rights.evidence')}>{ev && <A to={routes.resource(ev.id)}>{ev.title}</A>}</Field>
        </dl></aside>
      </div>
    </>
  );
}

export default function Rights() {
  useI18n();
  const { id } = useParams();
  return <div className="page"><WithArchive>{(a) => (id ? <Agreement a={a} id={id} /> : <Overview a={a} />)}</WithArchive></div>;
}
