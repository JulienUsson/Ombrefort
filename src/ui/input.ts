import type { Action, App } from '../app';
import { COLS, ROWS } from '../data/arena';
import type { Pointer } from '../render/draw';
import { canAct, playCard } from '../sim';
import { el } from './dom';

interface Drag {
  slot: number;
  x: number;
  y: number;
  moved: boolean;
  was: number | null;
}

export function bindInput(app: App, canvas: HTMLCanvasElement, install: () => void): void {
  const cards = el('#cards');
  let drag: Drag | null = null;

  const setPointer = (ev: PointerEvent): Pointer => {
    const r = canvas.getBoundingClientRect();
    const x = ((ev.clientX - r.left) / r.width) * COLS;
    const y = ((ev.clientY - r.top) / r.height) * ROWS;
    app.pointer = { x, y, inside: x >= 0 && x <= COLS && y >= 0 && y <= ROWS };
    return app.pointer;
  };

  const fight = () => (app.inFight ? app.fight : null);

  const deploy = (): void => {
    const s = fight();
    const p = app.pointer;
    if (!s || s.sel === null || !p?.inside) return;
    playCard(s, s.sel, p.x, p.y);
  };

  const select = (slot: number): void => {
    const s = fight();
    if (!s || !canAct(s) || slot >= s.hand.length) return;
    s.sel = s.sel === slot ? null : slot;
  };

  cards.addEventListener('pointerdown', (ev) => {
    const b = (ev.target as HTMLElement).closest<HTMLElement>('.card');
    const s = fight();
    if (!b || !s || !canAct(s)) return;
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
    const s = fight();
    if (d.moved) {
      if (p.inside) deploy();
    } else if (s && d.was === d.slot) {
      s.sel = null;
    }
    if (ev.pointerType === 'touch' && fight()?.sel == null) app.pointer = null;
  });

  window.addEventListener('pointercancel', () => {
    drag = null;
  });

  canvas.addEventListener('pointerup', (ev) => {
    if (drag) return;
    setPointer(ev);
    deploy();
    if (ev.pointerType === 'touch') app.pointer = null;
  });

  canvas.addEventListener('pointerleave', () => {
    if (!drag) app.pointer = null;
  });

  window.addEventListener('keydown', (ev) => {
    if (!el('#ov').hidden) {
      if (ev.key === 'Escape' && app.deckOpen) app.do('close');
      return;
    }
    const s = fight();
    if (ev.key >= '1' && ev.key <= '4') select(Number(ev.key) - 1);
    else if (ev.key === 'Escape' && s) s.sel = null;
    else if (ev.key === ' ' && !(ev.target as HTMLElement).closest?.('button')) {
      ev.preventDefault();
      app.do('pause');
    }
  });

  el('#pauseB').addEventListener('click', () => app.do('pause'));
  el('#speedB').addEventListener('click', () => app.toggleSpeed());
  el('#deckB').addEventListener('click', () => app.do(app.deckOpen ? 'close' : 'deck'));
  el('#ovs').addEventListener('click', (ev) => {
    const b = (ev.target as HTMLElement).closest<HTMLButtonElement>('[data-act]');
    if (!b || b.disabled) return;
    const act = b.dataset.act ?? '';
    if (act === 'install') install();
    else app.do(act as Action, b.dataset.arg ?? '');
  });
}
