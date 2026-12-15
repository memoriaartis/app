import type { Archive } from './data';
import { routes } from './nav';
import { passageResource } from './data';
import { getLang, t } from './i18n';

export const norm = (s: unknown) =>
  String(s ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/œ/g, 'oe')
    .replace(/æ/g, 'ae');

export type Hit = { kind: string; kindLabel: string; id: string; title: string; snippet: string; to: string; score: number };

type Doc = { kind: string; kindLabel: string; id: string; title: string; body: string[]; to: string };

function docs(a: Archive): Doc[] {
  const out: Doc[] = [];
  for (const p of a.pros.values()) {
    const trades = (a.proTrades.get(p.id) ?? []).map((t) => a.trades.get(t.trade_id)?.name);
    out.push({ kind: 'pro', kindLabel: t('search.kind.pro'), id: p.id, title: p.display_name, body: [p.biography, ...trades], to: routes.pro(p.id) });
  }
  for (const tr of a.trades.values()) out.push({ kind: 'trade', kindLabel: t('search.kind.trade'), id: tr.id, title: tr.name, body: [tr.description, tr.code], to: routes.trade(tr.id) });
  for (const k of a.knowHow.values()) {
    const steps = (a.khSteps.get(k.id) ?? []).flatMap((s) => [s.title, s.description, s.sensations, s.common_errors]);
    out.push({ kind: 'kh', kindLabel: t('search.kind.kh'), id: k.id, title: k.title, body: [k.summary, k.objective, k.context, k.code, ...steps], to: routes.kh(k.id) });
  }
  for (const s of a.sessions.values()) out.push({ kind: 'session', kindLabel: t('search.kind.session'), id: s.id, title: s.title, body: [s.context, s.protocol], to: routes.session(s.id) });
  for (const r of a.resources.values()) out.push({ kind: 'resource', kindLabel: t('search.kind.resource'), id: r.id, title: r.title, body: [r.description, r.context, r.provenance], to: routes.resource(r.id) });
  for (const seg of a.segments.values()) {
    const p = a.passages.get(seg.source_passage_id);
    const r = passageResource(a, seg.source_passage_id);
    if (!r) continue;
    out.push({ kind: 'segment', kindLabel: t('search.kind.segment'), id: seg.id, title: t('search.speaker', { name: seg.speaker_name ?? t('search.speakerFallback'), title: r.title }), body: [seg.text], to: routes.resource(r.id, p ? Number(p.start_ms) / 1000 : undefined) });
  }
  for (const an of a.annotations.values()) {
    const r = passageResource(a, an.source_passage_id);
    const p = a.passages.get(an.source_passage_id);
    if (!r) continue;
    out.push({ kind: 'annotation', kindLabel: t('search.kind.annotation'), id: an.id, title: r.title, body: [an.content], to: routes.resource(r.id, p?.locator_type === 'temps' ? Number(p.start_ms) / 1000 : undefined) });
  }
  for (const dp of a.practices.values()) {
    const steps = (a.practiceStepsBy.get(dp.id) ?? []).flatMap((s) => [s.title, s.description]);
    out.push({ kind: 'practice', kindLabel: t('search.kind.practice'), id: dp.id, title: dp.title, body: [dp.description, dp.practice_conditions, ...steps], to: routes.practice(dp.id) });
  }
  const toolKh = new Map<string, string>();
  for (const rows of a.khTools.values()) for (const r of rows) if (!toolKh.has(r.production_resource_id)) toolKh.set(r.production_resource_id, r.know_how_id);
  for (const pr of a.prodRes.values()) {
    const kh = toolKh.get(pr.id);
    const khTitle = kh ? a.knowHow.get(kh)?.title : null;
    out.push({ kind: 'tool', kindLabel: t('search.kind.tool'), id: pr.id, title: pr.name, body: [pr.description, pr.manufacturer, khTitle ? t('search.usedIn', { title: khTitle }) : ''], to: kh ? routes.kh(kh) : routes.search(pr.name) });
  }
  for (const o of a.orgs.values()) out.push({ kind: 'org', kindLabel: t('search.kind.org'), id: o.id, title: o.name, body: [o.description], to: routes.map() });
  return out;
}

const cache = new WeakMap<Archive, { d: Doc; title: string; body: string }[]>();

function snippet(texts: string[], words: string[]) {
  for (const t of texts) {
    if (!t) continue;
    const n = norm(t);
    const i = words.map((w) => n.indexOf(w)).filter((x) => x >= 0).sort((x, y) => x - y)[0];
    if (i != null) {
      const start = Math.max(0, i - 60);
      return (start > 0 ? '…' : '') + t.slice(start, start + 180) + (start + 180 < t.length ? '…' : '');
    }
  }
  return texts.find(Boolean)?.slice(0, 160) ?? '';
}

export function search(a: Archive, q: string): Hit[] {
  const words = norm(q).split(/[^a-z0-9]+/).filter((w) => w.length > 1);
  if (!words.length) return [];
  let idx = cache.get(a);
  if (!idx) {
    idx = docs(a).map((d) => ({ d, title: norm(d.title), body: norm(d.body.filter(Boolean).join(' ')) }));
    cache.set(a, idx);
  }
  const hits: Hit[] = [];
  for (const { d, title, body } of idx) {
    let score = 0;
    let all = true;
    for (const w of words) {
      const inT = title.includes(w);
      const inB = body.includes(w);
      if (!inT && !inB) {
        // Light stemming: tolerate a trailing s / x / e.
        const stem = w.replace(/(es|s|x|e)$/, '');
        if (stem.length > 3 && (title.includes(stem) || body.includes(stem))) score += 1;
        else all = false;
      }
      if (inT) score += title.startsWith(w) || title.includes(' ' + w) ? 6 : 4;
      if (inB) score += 1 + Math.min(3, body.split(w).length - 2);
    }
    if (!all || score === 0) continue;
    score += ({ pro: 3, kh: 3, practice: 2, trade: 2, segment: 1, annotation: 1, tool: -1, org: -1 } as Record<string, number>)[d.kind] ?? 0;
    hits.push({ kind: d.kind, kindLabel: d.kindLabel, id: d.id, title: d.title, snippet: snippet(d.body.filter(Boolean) as string[], words), to: d.to, score });
  }
  return hits.sort((x, y) => y.score - x.score || x.title.localeCompare(y.title, getLang() === 'en' ? 'en' : 'fr'));
}
