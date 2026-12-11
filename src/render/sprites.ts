import { UNITS } from '../data/units';
import type { Entity, UnitId } from '../sim/types';
import { GOLD, HORN, SHADOW_BODY, SHADOW_EYE, SKIN, STEEL, TEAM } from './palette';
import { type Ctx, circ, ell, line, poly, shade } from './shapes';

function eyes(c: Ctx, x: number, y: number, s: number): void {
  circ(c, x - s, y, s * 0.6, SHADOW_EYE);
  circ(c, x + s, y, s * 0.6, SHADOW_EYE);
}

function horns(c: Ctx, x: number, y: number, s: number): void {
  poly(c, [[x - s * 0.7, y], [x - s * 1.25, y - s * 0.9], [x - s * 0.35, y - s * 0.35]], HORN);
  poly(c, [[x + s * 0.7, y], [x + s * 1.25, y - s * 0.9], [x + s * 0.35, y - s * 0.35]], HORN);
}

export function drawUnit(c: Ctx, u: UnitId, x: number, y: number, t: number, e: Entity | null): void {
  const d = UNITS[u];
  const r = d.r;
  const air = !!d.air;
  ell(c, x, y + r * 0.6 + (air ? 0.45 : 0), r * 0.95, r * 0.42, 'rgba(0,0,0,.22)');
  const b = y + (air ? -0.35 + Math.sin(t * 7 + x * 3) * 0.07 : Math.sin(t * 6 + x * 5) * 0.025);
  const sw = e ? e.atk * 2.2 : 0;
  switch (u) {
    case 'lancier':
      circ(c, x, b, r, TEAM);
      shade(c, x, b, r);
      circ(c, x, b - 0.1, 0.24, SKIN);
      c.beginPath();
      c.arc(x, b - 0.12, 0.27, Math.PI, 0);
      c.fillStyle = STEEL;
      c.fill();
      line(c, x + 0.38, b + 0.35, x + 0.38, b - 0.72 - sw, '#7a5230', 0.08);
      poly(c, [[x + 0.38, b - 0.98 - sw], [x + 0.27, b - 0.7 - sw], [x + 0.49, b - 0.7 - sw]], STEEL);
      break;
    case 'archere':
      circ(c, x, b, r, TEAM);
      shade(c, x, b, r);
      circ(c, x, b - 0.08, 0.22, SKIN);
      c.beginPath();
      c.arc(x, b - 0.1, 0.25, Math.PI * 0.9, Math.PI * 2.1);
      c.fillStyle = '#2f7d3a';
      c.fill();
      c.beginPath();
      c.arc(x - 0.1, b, 0.38, Math.PI - 1.15, Math.PI + 1.15);
      c.strokeStyle = '#6b4423';
      c.lineWidth = 0.07;
      c.stroke();
      line(c, x - 0.25, b - 0.35, x - 0.25, b + 0.35, 'rgba(255,255,255,.75)', 0.025);
      break;
    case 'golem':
      circ(c, x, b, r, '#8d918a');
      shade(c, x, b, r);
      circ(c, x - 0.32, b - 0.35, 0.26, '#5c9a3c');
      circ(c, x + 0.38, b + 0.22, 0.18, '#5c9a3c');
      line(c, x - 0.1, b + 0.1, x + 0.2, b + 0.45, 'rgba(40,40,40,.5)', 0.05);
      circ(c, x - 0.22, b - 0.12, 0.09, '#ffb020');
      circ(c, x + 0.22, b - 0.12, 0.09, '#ffb020');
      circ(c, x - 0.62 - sw * 0.2, b + 0.15, 0.26, '#7b7f78');
      circ(c, x + 0.62 + sw * 0.2, b + 0.15, 0.26, '#7b7f78');
      break;
    case 'mage': {
      circ(c, x, b, r, '#e8621c');
      shade(c, x, b, r);
      circ(c, x, b - 0.06, 0.2, SKIN);
      poly(c, [[x - 0.32, b - 0.12], [x + 0.32, b - 0.12], [x + 0.08, b - 0.78]], '#8c1c2b');
      const o = 0.14 + Math.sin(t * 9) * 0.02;
      circ(c, x + 0.42, b - 0.1, o * 1.9, 'rgba(255,160,40,.35)');
      circ(c, x + 0.42, b - 0.1, o, '#ffcf3a');
      break;
    }
    case 'luciole': {
      const f = Math.abs(Math.sin(t * 28 + x));
      circ(c, x, b, 0.34, 'rgba(255,230,90,.3)');
      ell(c, x - 0.2, b - 0.08, 0.2, 0.09 * f + 0.02, 'rgba(255,255,255,.8)');
      ell(c, x + 0.2, b - 0.08, 0.2, 0.09 * f + 0.02, 'rgba(255,255,255,.8)');
      circ(c, x, b, 0.16, '#ffe45c');
      circ(c, x, b + 0.05, 0.08, '#fff6b0');
      break;
    }
    case 'bombardier':
      circ(c, x, b, r, TEAM);
      shade(c, x, b, r);
      circ(c, x, b - 0.08, 0.22, SKIN);
      c.beginPath();
      c.arc(x, b - 0.1, 0.25, Math.PI, 0);
      c.fillStyle = '#5b3a1e';
      c.fill();
      circ(c, x + 0.38, b + 0.12 - sw * 0.3, 0.2, '#2a2a2e');
      line(c, x + 0.44, b - 0.05 - sw * 0.3, x + 0.52, b - 0.2 - sw * 0.3, '#ffcf3a', 0.05);
      break;
    case 'faucon': {
      const f = Math.sin(t * 12 + x) * 0.15;
      poly(c, [[x - 0.1, b], [x - 0.75, b - 0.1 - f], [x - 0.3, b + 0.2]], '#8a5a33');
      poly(c, [[x + 0.1, b], [x + 0.75, b - 0.1 - f], [x + 0.3, b + 0.2]], '#8a5a33');
      circ(c, x, b, 0.26, '#a8703f');
      circ(c, x, b - 0.22, 0.16, '#f1e6d0');
      poly(c, [[x - 0.05, b - 0.36], [x + 0.05, b - 0.36], [x, b - 0.48]], GOLD);
      circ(c, x - 0.06, b - 0.25, 0.03, '#15101d');
      circ(c, x + 0.06, b - 0.25, 0.03, '#15101d');
      poly(c, [[x - 0.12, b + 0.2], [x + 0.12, b + 0.2], [x, b + 0.42]], TEAM);
      break;
    }
    case 'baliste':
      c.fillStyle = '#8a5a2b';
      c.fillRect(x - 0.65, b - 0.6, 1.3, 1.25);
      c.fillStyle = '#6e4520';
      c.fillRect(x - 0.5, b - 0.45, 1, 0.95);
      line(c, x, b + 0.45, x, b - 0.75, '#4a2f17', 0.14);
      c.beginPath();
      c.moveTo(x - 0.68, b - 0.15);
      c.quadraticCurveTo(x, b - 0.62, x + 0.68, b - 0.15);
      c.strokeStyle = '#3b2410';
      c.lineWidth = 0.1;
      c.stroke();
      line(c, x - 0.66, b - 0.15, x + 0.66, b - 0.15, 'rgba(255,255,255,.6)', 0.025);
      poly(c, [[x + 0.45, b + 0.3], [x + 0.75, b + 0.42], [x + 0.45, b + 0.55]], TEAM);
      break;
    case 'rodeur':
      for (const k of [-1, 0, 1]) {
        poly(c, [[x + k * 0.22 - 0.1, b + 0.3], [x + k * 0.22 + 0.1, b + 0.3], [x + k * 0.22, b + 0.55]], SHADOW_BODY);
      }
      circ(c, x, b, r, SHADOW_BODY);
      shade(c, x, b, r);
      eyes(c, x, b - 0.04, 0.13);
      line(c, x - 0.32, b + 0.2, x - 0.42, b + 0.42 + sw * 0.3, '#15101d', 0.06);
      line(c, x + 0.32, b + 0.2, x + 0.42, b + 0.42 + sw * 0.3, '#15101d', 0.06);
      break;
    case 'brute':
      horns(c, x, b - r * 0.55, 0.4);
      circ(c, x, b, r, SHADOW_BODY);
      shade(c, x, b, r);
      eyes(c, x, b - 0.08, 0.16);
      line(c, x + 0.5, b, x + 0.78, b + 0.65 + sw * 0.4, '#5a3b22', 0.16);
      break;
    case 'cracheur':
      circ(c, x, b, r, '#33284a');
      shade(c, x, b, r);
      eyes(c, x, b - 0.14, 0.1);
      circ(c, x, b + 0.14, 0.22, 'rgba(182,255,74,.25)');
      circ(c, x, b + 0.14, 0.12, SHADOW_EYE);
      break;
    case 'chauve': {
      const f = Math.sin(t * 20 + x) * 0.18;
      poly(c, [[x - 0.12, b], [x - 0.6, b - 0.25 - f], [x - 0.45, b + 0.1], [x - 0.62, b + 0.25 + f * 0.5]], '#1f1829');
      poly(c, [[x + 0.12, b], [x + 0.6, b - 0.25 - f], [x + 0.45, b + 0.1], [x + 0.62, b + 0.25 + f * 0.5]], '#1f1829');
      circ(c, x, b, 0.22, SHADOW_BODY);
      eyes(c, x, b - 0.02, 0.07);
      break;
    }
    case 'belier':
      c.fillStyle = '#6b4a2b';
      c.fillRect(x - 0.18, b + 0.15, 0.36, 0.95 + sw * 0.3);
      circ(c, x, b + 1.1 + sw * 0.3, 0.21, STEEL);
      circ(c, x, b, r, SHADOW_BODY);
      shade(c, x, b, r);
      horns(c, x, b - r * 0.5, 0.3);
      eyes(c, x, b - 0.08, 0.14);
      break;
    case 'colosse':
      horns(c, x, b - r * 0.6, 0.7);
      circ(c, x, b, r, '#2f2540');
      shade(c, x, b, r);
      circ(c, x, b + 0.25, r * 0.55, '#3d3152');
      line(c, x - 0.4, b + 0.1, x - 0.1, b + 0.5, 'rgba(182,255,74,.7)', 0.06);
      line(c, x + 0.3, b - 0.4, x + 0.55, b - 0.05, 'rgba(182,255,74,.7)', 0.06);
      eyes(c, x, b - 0.3, 0.24);
      circ(c, x - 0.95, b + 0.3 + sw * 0.3, 0.32, '#2f2540');
      circ(c, x + 0.95, b + 0.3 + sw * 0.3, 0.32, '#2f2540');
      break;
    case 'tower':
    case 'king':
      drawTower(c, u, x, y);
      break;
    case 'obelisk':
    case 'coeur':
      drawShadowTower(c, u, x, y, t);
      break;
  }
}

export function drawTower(c: Ctx, u: 'tower' | 'king', x: number, y: number): void {
  const r = UNITS[u].r;
  ell(c, x + 0.25, y + 0.4, r * 1.05, r * 0.8, 'rgba(0,0,0,.25)');
  circ(c, x, y, r, '#8e979b');
  shade(c, x, y, r);
  c.fillStyle = '#bcc5c8';
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    c.fillRect(x + Math.cos(a) * r * 0.82 - 0.16, y + Math.sin(a) * r * 0.82 - 0.16, 0.32, 0.32);
  }
  circ(c, x, y, r * 0.62, '#6d7579');
  circ(c, x, y, r * 0.48, TEAM);
  shade(c, x, y, r * 0.48);
  if (u === 'king') {
    const pts: Array<[number, number]> = [];
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
      const q = i % 2 ? 0.22 : 0.5;
      pts.push([x + Math.cos(a) * q, y + Math.sin(a) * q]);
    }
    poly(c, pts, GOLD);
  } else {
    circ(c, x, y - 0.05, 0.2, SKIN);
    c.beginPath();
    c.arc(x, y - 0.07, 0.23, Math.PI, 0);
    c.fillStyle = '#2f7d3a';
    c.fill();
  }
}

export function drawShadowTower(c: Ctx, u: 'obelisk' | 'coeur', x: number, y: number, t: number): void {
  const r = UNITS[u].r;
  ell(c, x + 0.25, y + 0.4, r * 1.05, r * 0.8, 'rgba(0,0,0,.3)');
  const spikes: Array<[number, number]> = [];
  const n = u === 'coeur' ? 12 : 9;
  for (let i = 0; i < n * 2; i++) {
    const a = (i / (n * 2)) * Math.PI * 2 - Math.PI / 2;
    const q = i % 2 ? r * 0.86 : r * 1.08;
    spikes.push([x + Math.cos(a) * q, y + Math.sin(a) * q]);
  }
  poly(c, spikes, '#1d1628');
  circ(c, x, y, r * 0.9, SHADOW_BODY);
  shade(c, x, y, r * 0.9);
  circ(c, x, y, r * 0.6, '#1d1628');
  const pulse = 0.5 + Math.sin(t * 3 + x) * 0.15;
  circ(c, x, y, r * 0.48, `rgba(182,255,74,${pulse * 0.35})`);
  if (u === 'coeur') {
    poly(c, [[x, y - 0.55], [x + 0.4, y], [x, y + 0.55], [x - 0.4, y]], SHADOW_EYE);
    circ(c, x, y, 0.16, '#1d1628');
  } else {
    ell(c, x, y, 0.36, 0.22, SHADOW_EYE);
    circ(c, x, y, 0.12, '#1d1628');
  }
}
