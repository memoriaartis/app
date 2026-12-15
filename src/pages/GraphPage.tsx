import { useParams } from 'react-router-dom';
import { useState } from 'react';
import type { Archive } from '../data';
import { routes } from '../nav';
import Graph, { typeColor } from '../graph';
import { A, Badge, Hero, WithArchive } from '../ui';
import { lab, count } from '../labels';
import { t, useI18n } from '../i18n';

function Panel({ a, id }: { a: Archive; id: string | null }) {
  const { t } = useI18n();
  if (!id) return <div className="panel"><p className="muted">{t('graph.hint')}</p></div>;
  const k = a.knowHow.get(id);
  if (!k) return null;
  const out = (a.relsFrom.get(id) ?? []).map((r) => ({ r, o: a.knowHow.get(r.target_know_how_id) }));
  const inn = (a.relsTo.get(id) ?? []).map((r) => ({ r, o: a.knowHow.get(r.know_how_id) }));
  return (
    <div className="panel">
      <p className="kicker">{lab('recordType', k.record_type)}</p>
      <h3>{k.title}</h3>
      <p className="small">{k.summary}</p>
      <ul className="list">
        {out.map(({ r, o }) => o && <li key={r.id}><Badge v={null} kind="neutral">{lab('relType', r.relationship_type)}</Badge> {o.title}{r.justification && <p className="muted small">{r.justification}</p>}</li>)}
        {inn.map(({ r, o }) => o && <li key={r.id}>{o.title} <span className="muted small">{t('kh.citedAs', { rel: lab('relType', r.relationship_type).toLowerCase() })}</span></li>)}
      </ul>
      <A to={routes.kh(k.id)} className="btn">{t('graph.openSheet')}</A>
    </div>
  );
}

export default function GraphPage() {
  useI18n();
  const { id } = useParams();
  const [sel, setSel] = useState<string | null>(id ?? null);
  return (
    <div className="page">
      <WithArchive>
        {(a) => (
          <>
            <Hero kicker={t('graph.kicker')} title={t('graph.title')}>
              <p>{t('graph.lead', { sheets: count(a.knowHow.size, 'count.sheet'), links: count(a.rels.length, 'count.link') })}</p>
            </Hero>
            <div className="legend">
              {Object.entries(typeColor).map(([t, c]) => <span key={t}><i style={{ background: c }} /> {lab('recordType', t)}</span>)}
            </div>
            <div className="graph-layout">
              <div className="graph-box"><Graph a={a} focus={id} selected={sel} onSelect={setSel} /></div>
              <Panel a={a} id={sel} />
            </div>
          </>
        )}
      </WithArchive>
    </div>
  );
}
