import { FORMATIONS } from '../data/arena';
import { CARDS, CARD_IDS } from '../data/cards';
import { UNITS } from '../data/units';
import type { CardId } from '../sim/types';
import { circ, line, shade } from './shapes';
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
