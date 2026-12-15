import { useEffect, useMemo, useRef, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import type { Archive, Row } from '../data';
import { mediaCredit, mediaSources, originalFile } from '../data';
import { routes } from '../nav';
import { A, Badge, Empty, Field, Hero, NotFound, Section, WithArchive } from '../ui';
import { AnnotationCard, passageLabel } from '../cite';
import { fmtDate, fmtMs, lab, count } from '../labels';
import { getLang, t, useI18n } from '../i18n';
import { WorkshopButton } from '../WorkshopButton';
import { workshopOfResource } from '../workshops';

function sessionPlace(a: Archive, s: Row) {
  const loc = s.location_id ? a.locations.get(s.location_id) : null;
  return loc ? `${loc.municipality}, ${loc.region}` : '';
}

function List({ a }: { a: Archive }) {
  useI18n();
  const sessions = [...a.sessions.values()].sort((x, y) => String(y.started_at).localeCompare(String(x.started_at)));
  const orphans = [...a.resources.values()].filter((r) => !r.collection_session_id);
  return (
    <>
      <Hero image="basketry-filming" kicker={t('ses.kicker')} title={t('ses.title')}>
        <p>{t('ses.lead')}</p>
      </Hero>
      {sessions.length === 0 && <Empty>{t('ses.empty')}</Empty>}
      <div className="timeline">
        {sessions.map((s) => {
          const res = a.sessionRes.get(s.id) ?? [];
          const pros = (a.sessionPros.get(s.id) ?? []).map((r) => a.pros.get(r.professional_id)?.display_name).filter(Boolean);
          return (
            <A key={s.id} to={routes.session(s.id)} className="card card-link">
              <p className="kicker">{fmtDate(s.started_at)} · {sessionPlace(a, s)}</p>
              <h3>{s.title}</h3>
              <p className="small clamp">{s.context}</p>
              <div className="card-foot">
                <span className="muted small">{pros.join(', ')}</span>
                <span className="muted small">{count(res.length, 'count.resource')}</span>
              </div>
            </A>
          );
        })}
      </div>
      {orphans.length > 0 && (
        <Section title={t('ses.orphans')}>
          <ul className="list">{orphans.map((r) => <li key={r.id}><A to={routes.resource(r.id)}>{r.title}</A> <span className="muted small">{lab('resType', r.resource_type)}</span></li>)}</ul>
        </Section>
      )}
    </>
  );
}

function SessionDetail({ a, id }: { a: Archive; id: string }) {
  const { t } = useI18n();
  const s = a.sessions.get(id);
  if (!s) return <NotFound what={t('noun.session')} />;
  const pros = (a.sessionPros.get(id) ?? []).map((r) => ({ r, p: a.pros.get(r.professional_id)! })).filter((x) => x.p);
  const res = a.sessionRes.get(id) ?? [];
  return (
    <>
      <nav className="crumbs"><A to={routes.sessions()}>{t('nav.sessions')}</A> / {s.title}</nav>
      <header className="detail-head plain">
        <div>
          <p className="kicker">{t('ses.kickerDetail', { when: fmtDate(s.started_at, true), place: sessionPlace(a, s) })}</p>
          <h1>{s.title}</h1>
          <p className="lead">{s.context}</p>
        </div>
      </header>
      <div className="two-col">
        <div>
          <Section title={t('ses.produced')}>
            {res.length === 0 ? <Empty>{t('ses.noRes')}</Empty> : (
              <div className="grid cards-2">
                {res.map((r) => (
                  <A key={r.id} to={routes.resource(r.id)} className="card card-link">
                    <p className="kicker">{lab('resType', r.resource_type)} · {lab('level', r.archival_level)}</p>
                    <h3>{r.title}</h3>
                    <p className="small clamp">{r.description}</p>
                    <div className="card-foot">
                      <Badge v={r.status}>{lab('resStatus', r.status)}</Badge>
                      {mediaSources(a, r.id).length > 0 && <span className="badge badge-ok">{t('ses.synced')}</span>}
                    </div>
                  </A>
                ))}
              </div>
            )}
          </Section>
        </div>
        <aside>
          <dl className="panel">
            <Field label={t('ses.protocol')}>{s.protocol}</Field>
            <Field label={t('ses.leadPerson')}>{s.session_lead}</Field>
            <Field label={t('ses.end')}>{s.ended_at ? fmtDate(s.ended_at, true) : null}</Field>
            <Field label={t('ses.notes')}>{s.notes}</Field>
          </dl>
          <div className="panel">
            <h3>{t('ses.participants')}</h3>
            {pros.length === 0 ? <Empty>{t('ses.noParticipants')}</Empty> : <ul className="list">{pros.map(({ r, p }) => <li key={p.id}><A to={routes.pro(p.id)}>{p.display_name}</A> <span className="muted small">{r.role}</span></li>)}</ul>}
          </div>
        </aside>
      </div>
    </>
  );
}

function ResourceView({ a, id }: { a: Archive; id: string }) {
  const { t } = useI18n();
  const r = a.resources.get(id);
  const [params] = useSearchParams();
  const media = useRef<HTMLVideoElement>(null);
  const [now, setNow] = useState(0);
  const [filter, setFilter] = useState('');
  const srcs = r ? mediaSources(a, id) : [];
  const orig = r ? originalFile(a, id) : null;
  const files = r ? a.resFiles.get(id) ?? [] : [];
  const passages = useMemo(() => files.flatMap((f) => a.filePassages.get(f.id) ?? []).sort((x, y) => (x.start_ms ?? x.start_page ?? 0) - (y.start_ms ?? y.start_page ?? 0)), [a, id]);
  const transcript = files.flatMap((f) => a.fileTranscripts.get(f.id) ?? [])[0];
  const segments = transcript ? a.trSegments.get(transcript.id) ?? [] : [];
  const t0 = params.get('t');
  useEffect(() => {
    if (t0 != null && media.current) {
      const t = Number(t0);
      const v = media.current;
      const seek = () => { v.currentTime = t; setNow(t * 1000); };
      if (v.readyState >= 1) seek(); else v.addEventListener('loadedmetadata', seek, { once: true });
    } else if (t0 != null) setNow(Number(t0) * 1000);
  }, [t0, id]);
  const activeSeg = useRef<HTMLLIElement>(null);
  const activePassage = passages.find((p) => p.locator_type === 'temps' && now >= p.start_ms && now < p.end_ms);
  useEffect(() => {
    // Scroll the transcript box only, never the page.
    const el = activeSeg.current;
    const box = el?.parentElement;
    if (el && box && box.scrollHeight > box.clientHeight + 4) box.scrollTo({ top: Math.max(0, el.offsetTop - 60), behavior: 'smooth' });
  }, [activePassage?.id]);
  if (!r) return <NotFound what={t('noun.resource')} />;
  const session = r.collection_session_id ? a.sessions.get(r.collection_session_id) : null;
  const pros = (a.resPros.get(id) ?? []).map((x) => ({ x, p: a.pros.get(x.professional_id)! })).filter((y) => y.p);
  const kh = (a.resKh.get(id) ?? []).map((x) => a.knowHow.get(x.know_how_id)).filter(Boolean) as Row[];
  const rights = a.resRights.get(id) ?? [];
  const credit = mediaCredit(a, id);
  const anns = passages.flatMap((p) => a.passageAnn.get(p.id) ?? []);
  const shownAnns = filter ? anns.filter((x) => x.statement_type === filter) : anns;
  const seek = (ms: number) => {
    if (media.current) { media.current.currentTime = ms / 1000; media.current.play().catch(() => {}); }
    setNow(ms);
  };
  const isTimed = passages.some((p) => p.locator_type === 'temps');
  return (
    <>
      <nav className="crumbs"><A to={routes.sessions()}>{t('nav.sessions')}</A>{session && <> / <A to={routes.session(session.id)}>{session.title}</A></>} / {r.title}</nav>
      <header className="detail-head plain">
        <div>
          <p className="kicker">{lab('resType', r.resource_type)} · {lab('level', r.archival_level)} · {fmtDate(r.source_date)}</p>
          <h1>{r.title}</h1>
          <p className="lead">{r.description}</p>
          <Badge v={r.status}>{lab('resStatus', r.status)}</Badge>
        </div>
      </header>
      <div className="player-layout">
        <div className="player-main">
          {srcs.length > 0 ? (
            <figure className="player">
              <video ref={media} controls preload="metadata" playsInline onTimeUpdate={(e) => setNow(e.currentTarget.currentTime * 1000)}>
                {srcs.map((s) => <source key={s} src={s} type={s.endsWith('.webm') ? 'video/webm' : s.endsWith('.mov') ? 'video/quicktime' : undefined} />)}
                {t('res.noVideo')}
              </video>
              {credit && <figcaption className="credit">{credit}</figcaption>}
            </figure>
          ) : workshopOfResource(id) ? (
            <div className="player-placeholder">
              <p>{t('res.visitLead')}</p>
              <p className="muted small">{t('res.capture', { credit: workshopOfResource(id)!.credit.text[getLang()] })}</p>
              <WorkshopButton workshop={workshopOfResource(id)} />
            </div>
          ) : (
            <div className="player-placeholder">
              <p>{t('res.archived', { type: lab('resType', r.resource_type), file: orig ? `: ${orig.original_filename}` : '' })}</p>
              <p className="muted small">{t('res.noCopy')}</p>
            </div>
          )}
          {isTimed && (
            <div className="passage-bar" aria-label={t('res.passagesAria')}>
              {passages.filter((p) => p.locator_type === 'temps').map((p) => {
                const total = orig?.duration_ms || Math.max(...passages.map((x) => x.end_ms || 0)) || 1;
                return (
                  <button key={p.id} className={`passage-tick ${activePassage?.id === p.id ? 'on' : ''} ${(a.passageAnn.get(p.id) ?? []).length ? 'annotated' : ''}`}
                    style={{ left: `${(p.start_ms / total) * 100}%`, width: `${Math.max(1.5, ((p.end_ms - p.start_ms) / total) * 100)}%` }}
                    title={`${p.title}, ${passageLabel(p)}`} onClick={() => seek(p.start_ms)} />
                );
              })}
            </div>
          )}
          <Section title={transcript ? t('res.transcript', { method: lab('method', transcript.method) }) : t('res.passages')} aside={transcript && <Badge v={transcript.status}>{lab('validation', transcript.status)}</Badge>}>
            {segments.length > 0 ? (
              <ol className="transcript">
                {segments.map((sg) => {
                  const p = a.passages.get(sg.source_passage_id);
                  const on = !!p && activePassage?.id === p.id;
                  const hasAnn = p && (a.passageAnn.get(p.id) ?? []).length > 0;
                  return (
                    <li key={sg.id} ref={on ? activeSeg : undefined} className={`seg ${on ? 'on' : ''} ${hasAnn ? 'annotated' : ''}`}>
                      <button className="seg-time" onClick={() => p && seek(p.start_ms)} disabled={!p || p.locator_type !== 'temps'}>{p && p.locator_type === 'temps' ? fmtMs(p.start_ms) : (p ? passageLabel(p) : '')}</button>
                      <div>
                        <span className="seg-speaker">{sg.professional_id ? <A to={routes.pro(sg.professional_id)}>{sg.speaker_name}</A> : sg.speaker_name}</span>
                        <p>{sg.text}</p>
                      </div>
                    </li>
                  );
                })}
              </ol>
            ) : passages.length > 0 ? (
              <ol className="transcript">
                {passages.map((p) => (
                  <li key={p.id} className={`seg ${activePassage?.id === p.id ? 'on' : ''} ${(a.passageAnn.get(p.id) ?? []).length ? 'annotated' : ''}`}>
                    <button className="seg-time" onClick={() => p.locator_type === 'temps' && seek(p.start_ms)} disabled={p.locator_type !== 'temps'}>{passageLabel(p)}</button>
                    <div><p>{p.title}</p></div>
                  </li>
                ))}
              </ol>
            ) : <Empty>{t('res.noPassages')}</Empty>}
          </Section>
        </div>
        <aside className="player-side">
          <Section title={t('res.annotations', { n: anns.length })} aside={
            <select className="input input-sm" value={filter} onChange={(e) => setFilter(e.target.value)} aria-label={t('res.statementType')}>
              <option value="">{t('res.allStatements')}</option>
              <option value="observation">{t('res.obs')}</option>
              <option value="propos_professionnel">{t('res.words')}</option>
              <option value="interpretation">{t('res.interp')}</option>
            </select>}>
            {shownAnns.length === 0 ? <Empty>{anns.length ? t('res.noType') : t('res.noAnn')}</Empty> : shownAnns.map((an) => (
              <div key={an.id} onClick={() => { const p = a.passages.get(an.source_passage_id); if (p?.locator_type === 'temps') seek(p.start_ms); }}>
                <AnnotationCard a={a} an={an} active={activePassage?.id === an.source_passage_id} />
              </div>
            ))}
          </Section>
          <div className="panel">
            <h3>{t('res.people')}</h3>
            {pros.length === 0 ? <Empty>{t('res.noPeople')}</Empty> : <ul className="list">{pros.map(({ x, p }) => <li key={p.id + x.role}><A to={routes.pro(p.id)}>{p.display_name}</A> <span className="muted small">{lab('resRole', x.role)}</span></li>)}</ul>}
            <h3>{t('res.kh')}</h3>
            {kh.length === 0 ? <Empty>{t('res.noKh')}</Empty> : <ul className="list">{kh.map((k) => <li key={k.id}><A to={routes.kh(k.id)}>{k.title}</A></li>)}</ul>}
          </div>
          <dl className="panel">
            <Field label={t('res.provenance')}>{r.provenance}</Field>
            <Field label={t('res.context')}>{r.context}</Field>
            <Field label={t('res.original')}>{orig ? `${orig.original_filename} · ${orig.format}${orig.duration_ms ? ` · ${fmtMs(orig.duration_ms)}` : ''}${orig.page_count ? ` · ${orig.page_count} p.` : ''}` : null}</Field>
          </dl>
          <div className="panel">
            <h3>{t('res.rights')}</h3>
            {rights.length === 0 ? <Empty>{t('res.noRights')}</Empty> : (
              <ul className="list">{rights.map((x) => <li key={x.id}><Badge v={x.decision}>{lab('decision', x.decision)}</Badge> {lab('usage', x.usage)} <span className="muted small">{x.target_audience}</span></li>)}</ul>
            )}
            <A to={routes.rights()} className="mini-link">{t('res.allRights')}</A>
          </div>
        </aside>
      </div>
    </>
  );
}

export default function Sessions() {
  useI18n();
  const { id, rid } = useParams();
  return <div className="page"><WithArchive>{(a) => (rid ? <ResourceView a={a} id={rid} /> : id ? <SessionDetail a={a} id={id} /> : <List a={a} />)}</WithArchive></div>;
}
