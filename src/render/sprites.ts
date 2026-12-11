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

export function drawUnit(c: Ctx, u: UnitId, x: number, y: number, t: number, e: Entity | null, ang = 0): void {
  const d = UNITS[u];
  const r = d.r;
  const air = !!d.air;
  ell(c, x, y + r * 0.6 + (air ? 0.45 : 0), r * 0.95, r * 0.42, 'rgba(0,0,0,.22)');
  const b = y + (air ? -0.35 + Math.sin(t * 7 + x * 3) * 0.07 : Math.sin(t * 6 + x * 5) * 0.025);
  const sw = e ? e.atk * 2.2 : 0;
  c.save();
  if (ang) {
    c.translate(x, b);
    c.rotate(ang);
    c.translate(-x, -b);
  }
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
    case 'chevalier':
      circ(c, x, b, r, TEAM);
      shade(c, x, b, r);
      circ(c, x, b - 0.1, 0.3, STEEL);
      c.fillStyle = '#2a2f3a';
      c.fillRect(x - 0.18, b - 0.14, 0.36, 0.06);
      poly(c, [[x - 0.05, b - 0.4], [x + 0.05, b - 0.4], [x, b - 0.62]], '#c0392b');
      ell(c, x - 0.48, b + 0.1, 0.2, 0.3, '#7d8794');
      circ(c, x - 0.48, b + 0.1, 0.08, GOLD);
      line(c, x + 0.45, b + 0.3, x + 0.45, b - 0.75 - sw, '#d9dde3', 0.09);
      line(c, x + 0.3, b + 0.1, x + 0.6, b + 0.1, GOLD, 0.07);
      break;
    case 'ecuyer':
      circ(c, x, b, r, TEAM);
      shade(c, x, b, r);
      circ(c, x, b - 0.06, 0.19, SKIN);
      c.beginPath();
      c.arc(x, b - 0.08, 0.21, Math.PI, 0);
      c.fillStyle = '#8a5a33';
      c.fill();
      line(c, x + 0.3, b + 0.15, x + 0.36, b - 0.42 - sw, '#d9dde3', 0.06);
      break;
    case 'cavalier':
      ell(c, x, b + 0.15, 0.42, 0.62, '#7a5132');
      shade(c, x, b + 0.15, 0.5);
      ell(c, x, b + 0.72, 0.2, 0.18, '#5e3d24');
      circ(c, x, b - 0.05, 0.36, TEAM);
      circ(c, x, b - 0.12, 0.22, STEEL);
      line(c, x + 0.32, b + 0.15, x + 0.32, b - 0.95 - sw, '#7a5230', 0.08);
      poly(c, [[x + 0.32, b - 1.2 - sw], [x + 0.22, b - 0.92 - sw], [x + 0.42, b - 0.92 - sw]], STEEL);
      poly(c, [[x + 0.34, b - 0.85 - sw], [x + 0.62, b - 0.75 - sw], [x + 0.34, b - 0.65 - sw]], GOLD);
      break;
    case 'pretresse': {
      circ(c, x, b, r, '#f2efe6');
      shade(c, x, b, r);
      circ(c, x, b - 0.06, 0.2, SKIN);
      c.beginPath();
      c.arc(x, b - 0.08, 0.24, Math.PI * 0.85, Math.PI * 2.15);
      c.fillStyle = '#5fbf7a';
      c.fill();
      line(c, x + 0.36, b + 0.35, x + 0.36, b - 0.5, '#c9a35a', 0.07);
      const g = 0.11 + Math.sin(t * 5) * 0.02;
      circ(c, x + 0.36, b - 0.56, g * 2, 'rgba(140,255,170,.35)');
      circ(c, x + 0.36, b - 0.56, g, '#c9ffd6');
      break;
    }
    case 'necro': {
      circ(c, x, b, r, '#3a2a52');
      shade(c, x, b, r);
      poly(c, [[x - 0.32, b - 0.05], [x + 0.32, b - 0.05], [x, b - 0.62]], '#2a1d3d');
      circ(c, x, b - 0.1, 0.17, '#d8d2e6');
      circ(c, x - 0.06, b - 0.12, 0.04, '#a77bff');
      circ(c, x + 0.06, b - 0.12, 0.04, '#a77bff');
      line(c, x + 0.38, b + 0.35, x + 0.38, b - 0.55, '#4a3a2a', 0.07);
      const g = 0.12 + Math.sin(t * 6 + x) * 0.03;
      circ(c, x + 0.38, b - 0.6, g * 1.9, 'rgba(167,123,255,.35)');
      circ(c, x + 0.38, b - 0.6, g * 0.8, '#d6c2ff');
      break;
    }
    case 'squelette':
      circ(c, x, b, r, '#e9e4d4');
      shade(c, x, b, r);
      circ(c, x - 0.1, b - 0.06, 0.07, '#2a2233');
      circ(c, x + 0.1, b - 0.06, 0.07, '#2a2233');
      line(c, x - 0.1, b + 0.14, x + 0.1, b + 0.14, '#2a2233', 0.04);
      line(c, x + 0.28, b + 0.1, x + 0.34, b - 0.32 - sw, '#bfb8a6', 0.05);
      break;
    case 'sapeur':
      circ(c, x, b, r, TEAM);
      shade(c, x, b, r);
      circ(c, x, b - 0.06, 0.2, SKIN);
      c.beginPath();
      c.arc(x, b - 0.08, 0.22, Math.PI, 0);
      c.fillStyle = '#c98a1e';
      c.fill();
      c.fillStyle = '#8c2a1e';
      c.fillRect(x - 0.36, b + 0.05, 0.22, 0.34);
      c.fillRect(x - 0.1, b + 0.05, 0.22, 0.34);
      line(c, x - 0.25, b + 0.05, x - 0.32, b - 0.12, '#3a2a1a', 0.04);
      circ(c, x - 0.32, b - 0.14, 0.05 + Math.abs(Math.sin(t * 18)) * 0.04, '#ffcf3a');
      break;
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
    case 'boutefeu': {
      circ(c, x, b, r, '#3a1f2a');
      shade(c, x, b, r);
      eyes(c, x, b - 0.04, 0.11);
      line(c, x, b - r, x + 0.12, b - r - 0.22, '#5a3b22', 0.05);
      const k = Math.abs(Math.sin(t * 16 + x));
      circ(c, x + 0.13, b - r - 0.26, 0.1 + k * 0.06, 'rgba(255,160,40,.6)');
      circ(c, x + 0.13, b - r - 0.26, 0.05, '#fff1a0');
      break;
    }
    case 'chaman': {
      circ(c, x, b, r, SHADOW_BODY);
      shade(c, x, b, r);
      poly(c, [[x - 0.3, b - 0.15], [x + 0.3, b - 0.15], [x, b - 0.7]], '#4b2a5e');
      eyes(c, x, b - 0.04, 0.1);
      line(c, x + 0.38, b + 0.35, x + 0.38, b - 0.55, '#3a2a1a', 0.06);
      const g = 0.1 + Math.sin(t * 5 + x) * 0.02;
      circ(c, x + 0.38, b - 0.6, g * 2, 'rgba(182,255,74,.3)');
      circ(c, x + 0.38, b - 0.6, g, SHADOW_EYE);
      break;
    }
    case 'spectre': {
      const f = Math.sin(t * 4 + x) * 0.08;
      poly(c, [[x - r, b], [x - r * 0.8, b + 0.55 + f], [x - r * 0.3, b + 0.35], [x, b + 0.6 - f], [x + r * 0.3, b + 0.35], [x + r * 0.8, b + 0.55 + f], [x + r, b]], 'rgba(60,48,90,.85)');
      circ(c, x, b, r, 'rgba(70,58,104,.92)');
      shade(c, x, b, r);
      eyes(c, x, b - 0.06, 0.13);
      circ(c, x, b + 0.15, 0.08, '#15101d');
      break;
    }
    case 'carapace':
      circ(c, x, b, r, SHADOW_BODY);
      c.beginPath();
      c.arc(x, b + 0.05, r * 0.95, Math.PI * 1.05, Math.PI * 1.95);
      c.lineTo(x + r * 0.7, b + 0.35);
      c.lineTo(x - r * 0.7, b + 0.35);
      c.closePath();
      c.fillStyle = '#5d5f6b';
      c.fill();
      shade(c, x, b, r);
      for (const k of [-0.28, 0, 0.28]) line(c, x + k, b - r * 0.75, x + k * 1.2, b + 0.3, 'rgba(20,20,30,.45)', 0.05);
      eyes(c, x, b + 0.18, 0.11);
      line(c, x + 0.5, b + 0.1, x + 0.7, b + 0.5 + sw * 0.3, '#4a4c56', 0.12);
      break;
    case 'mere':
      ell(c, x, b + 0.15, r * 1.05, r * 0.85, '#2c2238');
      shade(c, x, b + 0.15, r);
      for (const [ox, oy] of [[-0.35, 0.35], [0.1, 0.45], [0.38, 0.2]] as const) circ(c, x + ox, b + oy, 0.13, 'rgba(182,255,74,.55)');
      circ(c, x, b - 0.3, 0.32, SHADOW_BODY);
      eyes(c, x, b - 0.34, 0.1);
      horns(c, x, b - 0.5, 0.25);
      break;
    case 'larve':
      ell(c, x, b, r * 1.1, r * 0.8, '#3d3152');
      shade(c, x, b, r);
      circ(c, x - 0.07, b - 0.04, 0.05, SHADOW_EYE);
      circ(c, x + 0.07, b - 0.04, 0.05, SHADOW_EYE);
      break;
    case 'mortier':
      circ(c, x, b, r, SHADOW_BODY);
      shade(c, x, b, r);
      eyes(c, x - 0.12, b + 0.05, 0.09);
      c.save();
      c.translate(x + 0.15, b - 0.1);
      c.rotate(-0.5 - sw * 0.2);
      c.fillStyle = '#4a4c56';
      c.fillRect(-0.13, -0.62, 0.26, 0.62);
      c.restore();
      circ(c, x + 0.15, b - 0.1, 0.16, '#33343c');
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
    case 'king':
      drawKeep(c, x, y);
      break;
    case 'obelisk':
      drawShadowTower(c, x, y, t);
      break;
  }
  c.restore();
}

export function drawKeep(c: Ctx, x: number, y: number): void {
  const r = UNITS.king.r;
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
  const pts: Array<[number, number]> = [];
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    const q = i % 2 ? 0.22 : 0.5;
    pts.push([x + Math.cos(a) * q, y + Math.sin(a) * q]);
  }
  poly(c, pts, GOLD);
}

export function drawShadowTower(c: Ctx, x: number, y: number, t: number): void {
  const r = UNITS.obelisk.r;
  ell(c, x + 0.25, y + 0.4, r * 1.05, r * 0.8, 'rgba(0,0,0,.3)');
  const spikes: Array<[number, number]> = [];
  const n = 9;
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
  ell(c, x, y, 0.36, 0.22, SHADOW_EYE);
  circ(c, x, y, 0.12, '#1d1628');
}
