import { useEffect, useMemo, useRef, useState } from 'react';
import { LngLatBounds, Map as MapLibreMap, Marker, NavigationControl, setWorkerUrl } from 'maplibre-gl';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import 'maplibre-gl/dist/maplibre-gl.css';
import type { Archive, Row } from '../data';
import { go, routes } from '../nav';
import { A, Hero, WithArchive } from '../ui';
import { lab, count } from '../labels';
import { getLang, t, useI18n } from '../i18n';
import { WorkshopButton } from '../WorkshopButton';
import { workshopOfPro } from '../workshops';

setWorkerUrl(workerUrl);

const STYLE = 'https://tiles.openfreemap.org/styles/positron';
const ROMANDIE: [number, number] = [6.95, 46.68];

type Pin = { pro: Row; loc: Row; trades: Row[] };

function pins(a: Archive): Pin[] {
  const out: Pin[] = [];
  for (const pro of a.pros.values()) {
    const aff = (a.proAff.get(pro.id) ?? [])[0];
    const loc = aff?.location_id ? a.locations.get(aff.location_id) : null;
    if (!loc || loc.latitude == null) continue;
    const trades = (a.proTrades.get(pro.id) ?? []).map((t) => a.trades.get(t.trade_id)).filter(Boolean) as Row[];
    out.push({ pro, loc, trades });
  }
  return out;
}

function pinElement(p: Pin, onSelect: (pin: Pin) => void): HTMLButtonElement {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'pin';
  btn.title = p.pro.display_name;
  const initials = `${p.pro.first_name?.[0] ?? ''}${p.pro.last_name?.[0] ?? ''}`;
  const mark = document.createElement('span');
  mark.textContent = initials;
  btn.append(mark);
  btn.addEventListener('click', () => onSelect(p));
  return btn;
}

function MapView({ a }: { a: Archive }) {
  useI18n();
  const all = useMemo(() => pins(a), [a]);
  const tradeOptions = useMemo(() => {
    const m = new Map<string, Row>();
    all.forEach((p) => p.trades.forEach((t) => m.set(t.id, t)));
    return [...m.values()].sort((x, y) => x.name.localeCompare(y.name, getLang() === 'en' ? 'en' : 'fr'));
  }, [all]);
  const [trade, setTrade] = useState<string>('');
  const [selected, setSelected] = useState<Pin | null>(null);
  const shown = trade ? all.filter((p) => p.trades.some((t) => t.id === trade)) : all;
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<MapLibreMap | null>(null);
  const markers = useRef<Marker[]>([]);

  useEffect(() => {
    if (!el.current || map.current) return;
    const m = new MapLibreMap({
      container: el.current,
      style: STYLE,
      center: ROMANDIE,
      zoom: 8,
      scrollZoom: false,
      attributionControl: { compact: false },
    });
    m.addControl(new NavigationControl({ showCompass: false }), 'top-left');
    map.current = m;
    const ro = new ResizeObserver(() => m.resize());
    ro.observe(el.current);
    const onLoad = () => m.resize();
    m.on('load', onLoad);
    return () => {
      m.off('load', onLoad);
      ro.disconnect();
      markers.current.forEach((mk) => mk.remove());
      markers.current = [];
      m.remove();
      map.current = null;
    };
  }, []);

  useEffect(() => {
    const m = map.current;
    if (!m) return;
    markers.current.forEach((mk) => mk.remove());
    markers.current = [];
    const bounds = new LngLatBounds();
    const seen = new Map<string, number>();
    for (const p of shown) {
      const k = `${p.loc.latitude},${p.loc.longitude}`;
      const n = seen.get(k) ?? 0;
      seen.set(k, n + 1);
      const lat = Number(p.loc.latitude) + n * 0.012;
      const lng = Number(p.loc.longitude) + n * 0.018;
      bounds.extend([lng, lat]);
      const mk = new Marker({ element: pinElement(p, setSelected), anchor: 'center' })
        .setLngLat([lng, lat])
        .addTo(m);
      markers.current.push(mk);
    }
    const fit = () => {
      if (shown.length > 1) m.fitBounds(bounds, { padding: 30, maxZoom: 10, duration: 0 });
    };
    if (m.loaded()) fit();
    else m.once('load', fit);
  }, [shown.map((p) => p.pro.id).join()]);

  return (
    <>
      <div className="map-toolbar">
        <label>
          {t('map.trade')}{' '}
          <select value={trade} onChange={(e) => { setTrade(e.target.value); setSelected(null); }}>
            <option value="">{t('map.allTrades')}</option>
            {tradeOptions.map((t) => (
              <option key={t.id} value={t.id}>{t.name}</option>
            ))}
          </select>
        </label>
        <span className="muted">{count(shown.length, 'map.count')}</span>
      </div>
      <div className="map-wrap">
        <div ref={el} className="map" role="region" aria-label={t('map.aria')} />
        {selected && (
          <aside className="map-card" aria-live="polite">
            <button className="map-card-close" onClick={() => setSelected(null)} aria-label={t('close')}>×</button>
            <p className="kicker">{selected.loc.municipality}, {selected.loc.region}</p>
            <h3>{selected.pro.display_name}</h3>
            <p className="muted small">{lab('activity', selected.pro.activity_status)}</p>
            <div className="chips">
              {selected.trades.map((t) => <A key={t.id} to={routes.trade(t.id)} className="chip">{t.name}</A>)}
            </div>
            <p className="small">{selected.pro.biography}</p>
            <button className="btn" onClick={() => go(routes.pro(selected.pro.id))}>{t('map.seeProfile')}</button>{' '}
            <WorkshopButton workshop={workshopOfPro(selected.pro.id)} className="btn btn-light" />
          </aside>
        )}
      </div>
      <p className="muted small">{t('map.disclaimer')}</p>
      <div className="grid cards-3">
        {shown.map((p) => (
          <button
            key={p.pro.id}
            className="card card-btn"
            onClick={() => {
              setSelected(p);
              map.current?.easeTo({ center: [Number(p.loc.longitude), Number(p.loc.latitude)], zoom: 11, duration: 400 });
            }}
          >
            <strong>{p.pro.display_name}</strong>
            <span className="muted small">{p.trades.map((t) => t.name).join(', ')} · {p.loc.municipality}</span>
          </button>
        ))}
      </div>
    </>
  );
}

export default function MapPage() {
  useI18n();
  return (
    <div className="page">
      <WithArchive>
        {(a) => (
          <>
            <Hero image="basketry-filming" kicker={t('map.kicker')} title={t('map.title')}>
              <p>
                {t('map.lead', { pros: count(a.pros.size, 'count.professional'), sheets: count(a.knowHow.size, 'count.sheet'), resources: count(a.resources.size, 'count.resource') })}
              </p>
            </Hero>
            <MapView a={a} />
          </>
        )}
      </WithArchive>
    </div>
  );
}
