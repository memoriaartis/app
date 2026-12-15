import { useMemo, useState } from 'react';
import type { Archive } from './data';
import { go, routes } from './nav';
import { lab } from './labels';
import { t } from './i18n';

type N = { id: string; label: string; type: string; x: number; y: number; vx: number; vy: number };
type E = { s: string; t: string; type: string };

export const typeColor: Record<string, string> = {
  savoir_faire: '#35434c',
  competence: '#7a5c3e',
  geste: '#a0522d',
  connaissance: '#5b7553',
  processus: '#6b5b8a',
};
const relDash: Record<string, string> = { prerequis: '', associe: '4 4', variante_de: '1 5', partie_de: '8 3' };

function layout(nodes: N[], edges: E[], w: number, h: number) {
  const idx = new Map(nodes.map((n, i) => [n.id, i]));
  // Deterministic start on a circle.
  nodes.forEach((n, i) => {
    const ang = (i / nodes.length) * Math.PI * 2;
    n.x = w / 2 + Math.cos(ang) * w * 0.3;
    n.y = h / 2 + Math.sin(ang) * h * 0.3;
  });
  const k = Math.sqrt((w * h) / Math.max(1, nodes.length)) * 0.9;
  for (let it = 0; it < 400; it++) {
    const temp = (1 - it / 400) * 0.1 * w;
    for (const n of nodes) { n.vx = 0; n.vy = 0; }
    for (let i = 0; i < nodes.length; i++)
      for (let j = i + 1; j < nodes.length; j++) {
        const a = nodes[i], b = nodes[j];
        let dx = a.x - b.x, dy = a.y - b.y;
        const d = Math.max(1, Math.hypot(dx, dy));
        const f = (k * k) / d;
        dx /= d; dy /= d;
        a.vx += dx * f; a.vy += dy * f; b.vx -= dx * f; b.vy -= dy * f;
      }
    for (const e of edges) {
      const a = nodes[idx.get(e.s)!], b = nodes[idx.get(e.t)!];
      if (!a || !b) continue;
      let dx = a.x - b.x, dy = a.y - b.y;
      const d = Math.max(1, Math.hypot(dx, dy));
      const f = (d * d) / k;
      dx /= d; dy /= d;
      a.vx -= dx * f; a.vy -= dy * f; b.vx += dx * f; b.vy += dy * f;
    }
    for (const n of nodes) {
      // gravity keeps isolated nodes in view
      n.vx += (w / 2 - n.x) * 0.5;
      n.vy += (h / 2 - n.y) * 0.8;
      const d = Math.max(1, Math.hypot(n.vx, n.vy));
      n.x += (n.vx / d) * Math.min(d, temp);
      n.y += (n.vy / d) * Math.min(d, temp);
    }
  }
  // Fit the result into the box, keeping room for labels.
  const mx = 100, myTop = 44, myBot = 24;
  const xs = nodes.map((n) => n.x), ys = nodes.map((n) => n.y);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  for (const n of nodes) {
    n.x = x1 > x0 ? mx + ((n.x - x0) / (x1 - x0)) * (w - 2 * mx) : w / 2;
    n.y = y1 > y0 ? myTop + ((n.y - y0) / (y1 - y0)) * (h - myTop - myBot) : h / 2;
  }
}

export default function Graph({ a, focus, compact = false, onSelect, selected }: { a: Archive; focus?: string; compact?: boolean; onSelect?: (id: string) => void; selected?: string | null }) {
  const W = compact ? 360 : 960;
  const H = compact ? 260 : 620;
  const [hover, setHover] = useState<string | null>(null);
  const { nodes, edges } = useMemo(() => {
    let edges: E[] = a.rels.map((r) => ({ s: r.know_how_id, t: r.target_know_how_id, type: r.relationship_type }));
    let ids = new Set<string>();
    if (compact && focus) {
      ids.add(focus);
      edges = edges.filter((e) => e.s === focus || e.t === focus);
      edges.forEach((e) => { ids.add(e.s); ids.add(e.t); });
    } else {
      ids = new Set([...a.knowHow.keys()]);
    }
    const nodes: N[] = [...ids].map((id) => a.knowHow.get(id)).filter(Boolean).map((k) => ({ id: k!.id, label: k!.title, type: k!.record_type, x: 0, y: 0, vx: 0, vy: 0 }));
    nodes.sort((x, y) => x.id.localeCompare(y.id));
    layout(nodes, edges, W, H);
    return { nodes, edges };
  }, [a, focus, compact, W, H]);
  const pos = new Map(nodes.map((n) => [n.id, n]));
  const hot = hover ?? selected ?? (compact ? null : focus) ?? null;
  const neighbors = new Set<string>();
  if (hot) edges.forEach((e) => { if (e.s === hot) neighbors.add(e.t); if (e.t === hot) neighbors.add(e.s); });
  if (compact && nodes.length <= 1) return <p className="muted small">{t('graph.noLink')}</p>;
  const click = (id: string) => (onSelect ? onSelect(id) : go(routes.kh(id)));
  const short = (s: string) => (s.length > 30 ? s.slice(0, 28) + '…' : s);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className={`graph ${compact ? 'graph-compact' : ''}`} role="img" aria-label={t('graph.aria')}>
      <defs>
        <marker id="arrow" viewBox="0 0 10 10" refX="22" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0,0 L10,5 L0,10 z" fill="#575e55" />
        </marker>
      </defs>
      {edges.map((e, i) => {
        const s = pos.get(e.s), t = pos.get(e.t);
        if (!s || !t) return null;
        const on = hot && (e.s === hot || e.t === hot);
        return (
          <line key={i} x1={s.x} y1={s.y} x2={t.x} y2={t.y} className={`edge ${on ? 'on' : hot ? 'dim' : ''}`} strokeDasharray={relDash[e.type] ?? ''} markerEnd={e.type === 'prerequis' ? 'url(#arrow)' : undefined}>
            <title>{lab('relType', e.type)}</title>
          </line>
        );
      })}
      {nodes.map((n) => {
        const isHot = n.id === hot;
        const dim = hot && !isHot && !neighbors.has(n.id);
        return (
          <g key={n.id} transform={`translate(${n.x},${n.y})`} className={`node ${isHot ? 'hot' : ''} ${dim ? 'dim' : ''}`} tabIndex={0} role="link"
            onMouseEnter={() => setHover(n.id)} onMouseLeave={() => setHover(null)} onFocus={() => setHover(n.id)} onBlur={() => setHover(null)}
            onClick={() => click(n.id)} onKeyDown={(e) => { if (e.key === 'Enter') click(n.id); }}>
            <circle r={n.id === focus ? 11 : 8} fill={typeColor[n.type] ?? '#35434c'} />
            <text y={-14} textAnchor="middle">{short(n.label)}</text>
            <title>{n.label} ({lab('recordType', n.type)})</title>
          </g>
        );
      })}
    </svg>
  );
}
