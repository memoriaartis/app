import { useParams } from 'react-router-dom';
import type { Archive, Row } from '../data';
import { tradePath } from '../data';
import { routes } from '../nav';
import { A, Badge, Chips, Empty, Hero, NotFound, Section, WithArchive } from '../ui';
import { lab, count } from '../labels';
import { getLang, t, useI18n } from '../i18n';

const byName = (x: Row, y: Row) => x.name.localeCompare(y.name, getLang() === 'en' ? 'en' : 'fr');

function counts(a: Archive, id: string): { pros: number; kh: number } {
  const kids = a.tradeChildren.get(id) ?? [];
  let pros = (a.tradePros.get(id) ?? []).length;
  let kh = (a.tradeKh.get(id) ?? []).length;
  for (const k of kids) {
    const c = counts(a, k.id);
    pros += c.pros;
    kh += c.kh;
  }
  return { pros, kh };
}

function Node({ a, t, depth }: { a: Archive; t: Row; depth: number }) {
  const kids = [...(a.tradeChildren.get(t.id) ?? [])].sort(byName);
  const c = counts(a, t.id);
  return (
    <li className={`tree-node depth-${depth}`}>
      <div className="tree-row">
        <A to={routes.trade(t.id)} className="tree-link">{t.name}</A>
        <span className="muted small">{c.pros ? count(c.pros, 'count.proShort') : ''}{c.pros && c.kh ? ' · ' : ''}{c.kh ? count(c.kh, 'count.sheet') : ''}</span>
      </div>
      {kids.length > 0 && (
        <ul className="tree">{kids.map((k) => <Node key={k.id} a={a} t={k} depth={depth + 1} />)}</ul>
      )}
    </li>
  );
}

function Tree({ a }: { a: Archive }) {
  useI18n();
  const roots = [...a.trades.values()].filter((t) => !t.parent_id).sort(byName);
  return (
    <>
      <Hero image="woodcarving-detail" kicker={t('trades.kicker')} title={t('trades.title')}>
        <p>{t('trades.lead')}</p>
      </Hero>
      {roots.length === 0 ? <Empty>{t('trades.empty')}</Empty> : <ul className="tree tree-root">{roots.map((r) => <Node key={r.id} a={a} t={r} depth={0} />)}</ul>}
    </>
  );
}

function Detail({ a, id }: { a: Archive; id: string }) {
  const { t } = useI18n();
  const tr = a.trades.get(id);
  if (!tr) return <NotFound what={t('noun.trade')} />;
  const path = tradePath(a, id);
  const kids = [...(a.tradeChildren.get(id) ?? [])].sort(byName);
  const pros = (a.tradePros.get(id) ?? []).map((r) => a.pros.get(r.professional_id)).filter(Boolean) as Row[];
  const kh = (a.tradeKh.get(id) ?? []).map((r) => ({ r, k: a.knowHow.get(r.know_how_id)! })).filter((x) => x.k);
  const practices = [...a.practices.values()].filter((p) => p.trade_id === id);
  return (
    <>
      <nav className="crumbs"><A to={routes.trades()}>{t('nav.trades')}</A>{path.slice(0, -1).map((x) => <span key={x.id}> / <A to={routes.trade(x.id)}>{x.name}</A></span>)} / {tr.name}</nav>
      <header className="detail-head plain">
        <div>
          <p className="kicker">{t('trades.code', { code: tr.code })}</p>
          <h1>{tr.name}</h1>
          {tr.description && <p className="lead">{tr.description}</p>}
        </div>
      </header>
      {kids.length > 0 && (
        <Section title={t('trades.sub')}><Chips items={kids.map((k) => ({ key: k.id, to: routes.trade(k.id), label: k.name }))} /></Section>
      )}
      <div className="two-col even">
        <Section title={t('trades.professionals')}>
          {pros.length === 0 ? <Empty>{kids.length ? t('trades.seeSub') : t('trades.noPros')}</Empty> : (
            <ul className="list">{pros.map((p) => <li key={p.id}><A to={routes.pro(p.id)}>{p.display_name}</A> <span className="muted small">{lab('activity', p.activity_status)}</span></li>)}</ul>
          )}
        </Section>
        <Section title={t('trades.knowHow')}>
          {kh.length === 0 ? <Empty>{t('trades.noKh')}</Empty> : (
            <ul className="list">{kh.map(({ r, k }) => <li key={k.id}><A to={routes.kh(k.id)}>{k.title}</A> {r.is_common_foundation && <Badge v={null} kind="neutral">{t('trades.common')}</Badge>}</li>)}</ul>
          )}
        </Section>
      </div>
      {practices.length > 0 && (
        <Section title={t('trades.practices')}>
          <ul className="list">{practices.map((pr) => <li key={pr.id}><A to={routes.practice(pr.id)}>{pr.title}</A></li>)}</ul>
        </Section>
      )}
    </>
  );
}

export default function Trades() {
  useI18n();
  const { id } = useParams();
  return <div className="page"><WithArchive>{(a) => (id ? <Detail a={a} id={id} /> : <Tree a={a} />)}</WithArchive></div>;
}
