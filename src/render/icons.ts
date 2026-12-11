import { FORMATIONS } from '../data/arena';
import { CARDS, CARD_IDS } from '../data/cards';
import { UNITS } from '../data/units';
import type { CardId, UnitId } from '../sim/types';
import { circ, line, poly, shade } from './shapes';
import { drawUnit } from './sprites';

const SIZE = 120;
const BOX = 2.8;

export function buildCardIcons(): Record<CardId, string> {
  const out = {} as Record<CardId, string>;
  for (const k of CARD_IDS) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = SIZE;
    const c = canvas.getContext('2d');
    if (!c) continue;
    c.scale(SIZE / BOX, SIZE / BOX);
    const card = CARDS[k];
    if (card.kind === 'spell' && card.freeze) {
      circ(c, 1.4, 1.4, 1, '#bfe6ff');
      shade(c, 1.4, 1.4, 1);
      for (let i = 0; i < 6; i++) {
        const a = i * 1.047;
        line(c, 1.4, 1.4, 1.4 + Math.cos(a) * 0.8, 1.4 + Math.sin(a) * 0.8, '#2f7fc1', 0.12);
        circ(c, 1.4 + Math.cos(a) * 0.55, 1.4 + Math.sin(a) * 0.55, 0.1, '#2f7fc1');
      }
    } else if (card.kind === 'spell' && card.effect === 'heal') {
      circ(c, 1.4, 1.4, 1, '#c9f5d2');
      shade(c, 1.4, 1.4, 1);
      c.fillStyle = '#2f9a4a';
      c.fillRect(1.22, 0.75, 0.36, 1.3);
      c.fillRect(0.75, 1.22, 1.3, 0.36);
    } else if (card.kind === 'spell' && card.effect === 'rage') {
      circ(c, 1.4, 1.4, 1, '#ffd0e6');
      shade(c, 1.4, 1.4, 1);
      poly(c, [[1.4, 0.55], [1.75, 1.2], [1.55, 1.2], [1.85, 2.15], [1.15, 1.35], [1.35, 1.35], [1.05, 0.55]], '#d6246e');
    } else if (card.kind === 'spell' && k === 'fleches') {
      circ(c, 1.4, 1.4, 1, '#e8dcc4');
      shade(c, 1.4, 1.4, 1);
      for (const ox of [-0.45, 0, 0.45]) {
        line(c, 1.4 + ox + 0.3, 0.7, 1.4 + ox - 0.15, 1.95, '#6b4423', 0.08);
        poly(c, [[1.4 + ox - 0.22, 2.15], [1.4 + ox - 0.28, 1.88], [1.4 + ox - 0.05, 1.95]], '#5b6470');
      }
    } else if (card.kind === 'spell' && card.effect === 'bolt') {
      circ(c, 1.4, 1.4, 1, '#3b3357');
      shade(c, 1.4, 1.4, 1);
      poly(c, [[1.55, 0.5], [0.95, 1.5], [1.35, 1.5], [1.15, 2.3], [1.85, 1.15], [1.45, 1.15], [1.7, 0.5]], '#ffe45c');
    } else if (card.kind === 'spell') {
      circ(c, 1.9, 0.9, 0.7, 'rgba(255,150,50,.45)');
      circ(c, 1.35, 1.55, 0.75, '#6b3b22');
      shade(c, 1.35, 1.55, 0.75);
      circ(c, 1.15, 1.35, 0.3, '#ffb347');
      circ(c, 1.6, 1.8, 0.15, '#3d2010');
    } else {
      const n = Math.min(card.count, 3) as 1 | 2 | 3;
      const s = UNITS[card.unit].r > 0.6 ? 1 : 1.25;
      c.translate(1.4, 1.45);
      c.scale(s, s);
      for (const [ox, oy] of FORMATIONS[n]) drawUnit(c, card.unit, ox * 0.9, oy * 0.9, 0, null);
    }
    out[k] = canvas.toDataURL();
  }
  return out;
}

const unitIcons = new Map<UnitId, string>();

export function unitIcon(u: UnitId): string {
  const hit = unitIcons.get(u);
  if (hit !== undefined) return hit;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIZE;
  const c = canvas.getContext('2d');
  if (!c) return '';
  const r = UNITS[u].r;
  const box = r * 2.2 + 1.2;
  c.scale(SIZE / box, SIZE / box);
  drawUnit(c, u, box / 2, box / 2 + r * 0.1, 0, null);
  const url = canvas.toDataURL();
  unitIcons.set(u, url);
  return url;
}
