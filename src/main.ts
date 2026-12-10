import './style.css';
import { COLS, ROWS } from './data/arena';
import { type View, render } from './render/draw';
import { buildCardIcons } from './render/icons';
import { TICK, newGame, step, titleScene } from './sim';
import { el } from './ui/dom';
import { Hud } from './ui/hud';
import { type Game, bindInput } from './ui/input';

const canvas = el<HTMLCanvasElement>('#arena');
const ctx = canvas.getContext('2d');
if (!ctx) throw new Error('Canvas 2D unavailable');
const stage = el('#stage');
const wrap = el('#wrap');
const view: View = { scale: 20, dpr: 1 };

const game: Game = {
  state: titleScene(Date.now()),
  pointer: null,
  newGame() {
    this.state = newGame(Date.now());
  },
};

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

const hud = new Hud(buildCardIcons());
bindInput(game, canvas);

let last = performance.now();
let acc = 0;
let clock = 0;

function frame(now: number): void {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  clock += dt;
  acc += dt;
  while (acc >= TICK) {
    step(game.state, TICK);
    acc -= TICK;
  }
  render(ctx as CanvasRenderingContext2D, game.state, view, game.pointer, clock);
  hud.update(game.state);
  requestAnimationFrame(frame);
}

document.addEventListener('visibilitychange', () => {
  const s = game.state;
  if (document.hidden && (s.phase === 'play' || s.phase === 'between')) s.paused = true;
});

requestAnimationFrame(frame);
