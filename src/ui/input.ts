import { COLS, ROWS } from '../data/arena';
import type { Pointer } from '../render/draw';
import { applyBoon, canAct, playCard } from '../sim';
import type { BoonId, State } from '../sim';
import { el } from './dom';

export interface Game {
  state: State;
  pointer: Pointer | null;
  newGame(): void;
}

interface Drag {
  slot: number;
  x: number;
  y: number;
  moved: boolean;
  was: number | null;
}

export function bindInput(game: Game, canvas: HTMLCanvasElement): void {
  const cards = el('#cards');
  let drag: Drag | null = null;

  const setPointer = (ev: PointerEvent): Pointer => {
    const r = canvas.getBoundingClientRect();
    const x = ((ev.clientX - r.left) / r.width) * COLS;
    const y = ((ev.clientY - r.top) / r.height) * ROWS;
    game.pointer = { x, y, inside: x >= 0 && x <= COLS && y >= 0 && y <= ROWS };
    return game.pointer;
  };

  const deploy = (): void => {
    const s = game.state;
    const p = game.pointer;
    if (s.sel === null || !p?.inside) return;
    playCard(s, s.sel, p.x, p.y);
  };

  const select = (slot: number): void => {
    const s = game.state;
    if (!canAct(s) || slot >= s.hand.length) return;
    s.sel = s.sel === slot ? null : slot;
  };

  const togglePause = (): void => {
    const s = game.state;
    if (s.phase !== 'play' && s.phase !== 'between') return;
    s.paused = !s.paused;
    s.sel = null;
  };

  cards.addEventListener('pointerdown', (ev) => {
    const b = (ev.target as HTMLElement).closest<HTMLElement>('.card');
    const s = game.state;
    if (!b || !canAct(s)) return;
    ev.preventDefault();
    const slot = Number(b.dataset.i);
    drag = { slot, x: ev.clientX, y: ev.clientY, moved: false, was: s.sel };
    s.sel = slot;
  });

  cards.addEventListener('keydown', (ev) => {
    const b = (ev.target as HTMLElement).closest<HTMLElement>('.card');
    if (b && (ev.key === 'Enter' || ev.key === ' ')) {
      ev.preventDefault();
      ev.stopPropagation();
      select(Number(b.dataset.i));
    }
  });

  window.addEventListener('pointermove', (ev) => {
    if (drag && Math.hypot(ev.clientX - drag.x, ev.clientY - drag.y) > 12) drag.moved = true;
    setPointer(ev);
  });

  window.addEventListener('pointerup', (ev) => {
    if (!drag) return;
    const d = drag;
    drag = null;
    const p = setPointer(ev);
    if (d.moved) {
      if (p.inside) deploy();
    } else if (d.was === d.slot) {
      game.state.sel = null;
    }
    if (ev.pointerType === 'touch' && game.state.sel === null) game.pointer = null;
  });

  canvas.addEventListener('pointerup', (ev) => {
    if (drag) return;
    setPointer(ev);
    deploy();
    if (ev.pointerType === 'touch') game.pointer = null;
  });

  canvas.addEventListener('pointerleave', () => {
    if (!drag) game.pointer = null;
  });

  window.addEventListener('keydown', (ev) => {
    if (ev.key >= '1' && ev.key <= '4') select(Number(ev.key) - 1);
    else if (ev.key === 'Escape') game.state.sel = null;
    else if (ev.key === ' ' && !(ev.target as HTMLElement).closest?.('button')) {
      ev.preventDefault();
      togglePause();
    }
  });

  el('#pauseB').addEventListener('click', togglePause);
  el('#resB').addEventListener('click', togglePause);
  el('#callB').addEventListener('click', () => {
    if (game.state.phase === 'between') game.state.bt = 0;
  });
  el('#goB').addEventListener('click', () => game.newGame());
  document.querySelectorAll('.rb').forEach((b) => b.addEventListener('click', () => game.newGame()));
  el('#boons').addEventListener('click', (ev) => {
    const b = (ev.target as HTMLElement).closest<HTMLElement>('.boon');
    if (b?.dataset.b) applyBoon(game.state, b.dataset.b as BoonId);
  });
}
