import '@fontsource/lilita-one/latin-400.css';
import '@fontsource/nunito/latin-600.css';
import '@fontsource/nunito/latin-700.css';
import '@fontsource/nunito/latin-800.css';
import './style.css';
import { App } from './app';
import { COLS, ROWS } from './data/arena';
import { type View, render } from './render/draw';
import { buildCardIcons } from './render/icons';
import { TICK } from './sim';
import { el } from './ui/dom';
import { Hud } from './ui/hud';
import { bindInput } from './ui/input';
import { setupPwa } from './ui/pwa';

const canvas = el<HTMLCanvasElement>('#arena');
const ctx = canvas.getContext('2d');
if (!ctx) throw new Error('Canvas 2D unavailable');
const stage = el('#stage');
const wrap = el('#wrap');
const view: View = { scale: 20, dpr: 1 };

function fit(): void {
  view.scale = Math.max(6, Math.min(wrap.clientWidth / COLS, wrap.clientHeight / ROWS));
  view.dpr = Math.min(2, window.devicePixelRatio || 1);
  stage.style.width = `${view.scale * COLS}px`;
  stage.style.height = `${view.scale * ROWS}px`;
  canvas.width = Math.round(view.scale * COLS * view.dpr);
  canvas.height = Math.round(view.scale * ROWS * view.dpr);
}

const resizer = new ResizeObserver(fit);
resizer.observe(wrap);
fit();

const app = new App();
const pwa = setupPwa();
const hud = new Hud(buildCardIcons(), pwa.install);
bindInput(app, canvas, () => void pwa.prompt());

document.addEventListener('visibilitychange', () => {
  if (document.hidden) app.pauseFight();
});
window.addEventListener('pagehide', () => app.persist());

let last = performance.now();
let acc = 0;
let clock = 0;

function frame(now: number): void {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  clock += dt;
  acc += dt * app.speed;
  while (acc >= TICK) {
    app.tick(TICK);
    acc -= TICK;
  }
  render(ctx as CanvasRenderingContext2D, app.active, view, app.pointer, clock);
  hud.update(app);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
