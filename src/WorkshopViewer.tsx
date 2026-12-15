import { useEffect, useRef, useState } from 'react';
import { Application, Asset, Color, Entity, FILLMODE_FILL_WINDOW, RESOLUTION_AUTO, Vec3, Mouse, TouchDevice, Keyboard } from 'playcanvas';
import { CameraControls } from 'playcanvas/scripts/esm/camera-controls.mjs';
import type { Workshop } from './workshops';
import { getLang, t, useI18n } from './i18n';

/**
 * Full-screen workshop viewer. Loaded lazily (PlayCanvas engine is the heavy part), so the rest of the app never pays for it.
 * Self-hosted splats use PlayCanvas (SOG / compressed PLY, the formats SuperSplat exports). Captures that cannot be
 * downloaded are shown through the official SuperSplat player in an iframe.
 */
function Splat({ w, onError, onReady }: { w: Workshop & { capture: { kind: 'splat' } }; onError: () => void; onReady: (done: number, total: number) => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const el = canvas.current!;
    let app: Application | null = null;
    try {
      if (!el.getContext('webgl2')) throw new Error('webgl2');
      app = new Application(el, { graphicsDeviceOptions: { antialias: false, alpha: false }, mouse: new Mouse(el), touch: new TouchDevice(el), keyboard: new Keyboard(window) });
      app.setCanvasFillMode(FILLMODE_FILL_WINDOW);
      app.setCanvasResolution(RESOLUTION_AUTO);
      const cam = new Entity('camera');
      cam.addComponent('camera', { clearColor: new Color(0.06, 0.06, 0.07), fov: w.capture.start?.fov ?? 65, nearClip: 0.05, farClip: 500 });
      cam.addComponent('script');
      const controls = cam.script!.create(CameraControls, { properties: { enableFly: true, enableOrbit: true, moveSpeed: 2.5, moveFastSpeed: 6 } }) as unknown as CameraControls;
      app.root.addChild(cam);
      const { position = [0, 1.5, 4], target = [0, 1, 0] } = w.capture.start ?? {};
      const v = (a: number[]) => new Vec3(a[0], a[1], a[2]);
      let done = 0;
      const total = w.capture.parts.length;
      onReady(0, total);
      for (const url of w.capture.parts) {
        const asset = new Asset(url, 'gsplat', { url });
        asset.once('load', () => {
          const e = new Entity('splat');
          e.setLocalEulerAngles(0, 0, 180); // SuperSplat and PLY captures are stored upside down
          e.addComponent('gsplat', { asset });
          app!.root.addChild(e);
          onReady(++done, total);
        });
        asset.once('error', onError);
        app.assets.add(asset);
        app.assets.load(asset);
      }
      controls.reset(v(target), v(position));
      app.start();
    } catch {
      onError();
    }
    return () => app?.destroy();
  }, [w.id]);
  return <canvas ref={canvas} className="wk-canvas" aria-label={w.title[getLang()]} />;
}

export default function WorkshopViewer({ workshop: w, onClose }: { workshop: Workshop; onClose: () => void }) {
  useI18n();
  const [state, setState] = useState<{ done: number; total: number; failed: boolean }>({ done: 0, total: 1, failed: false });
  useEffect(() => {
    const key = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', key);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', key); document.body.style.overflow = prev; };
  }, [onClose]);
  const loading = w.capture.kind === 'splat' && !state.failed && state.done < state.total;
  return (
    <div className="wk" role="dialog" aria-modal="true" aria-label={w.title[getLang()]}>
      {w.capture.kind === 'embed' ? (
        <iframe className="wk-canvas" src={w.capture.url} title={w.title[getLang()]} allow="fullscreen; xr-spatial-tracking; gyroscope; accelerometer" />
      ) : state.failed ? (
        <div className="wk-msg">
          <p><strong>{t('wk.failTitle')}</strong></p>
          <p className="muted">{t('wk.failBody')}</p>
          <a className="btn btn-light" href={w.credit.url} target="_blank" rel="noopener noreferrer">{t('wk.openOriginal')}</a>
        </div>
      ) : (
        <Splat w={w as any} onError={() => setState((s) => ({ ...s, failed: true }))} onReady={(done, total) => setState({ done, total, failed: false })} />
      )}
      {loading && (
        <div className="wk-msg" role="status">
          <p>{t('loading.workshop')}</p>
          <progress value={state.done} max={state.total} />
        </div>
      )}
      <button className="wk-close" onClick={onClose} aria-label={t('wk.close')}>×</button>
      <div className="wk-bar">
        <strong>{w.title[getLang()]}</strong>
        <span>{w.capture.kind === 'splat' ? t('wk.controls') : ''}{t('wk.credit').split('{credit}')[0]}<a href={w.credit.url} target="_blank" rel="noopener noreferrer">{w.credit.text[getLang()]}</a>{t('wk.credit').split('{credit}')[1].replace('{license}', w.credit.license[getLang()])}</span>
      </div>
    </div>
  );
}
