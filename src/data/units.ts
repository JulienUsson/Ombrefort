import type { EnemyId, GroupEnemyId, UnitDef, UnitId } from '../sim/types';

export const UNITS: Record<UnitId, UnitDef> = {
  lancier: { hp: 280, dmg: 62, rng: 0.9, spd: 1.15, hit: 1.1, r: 0.45 },
  archere: { hp: 150, dmg: 48, rng: 5, spd: 1.15, hit: 1, r: 0.4, hitsAir: true, proj: true },
  golem: { hp: 2000, dmg: 130, rng: 1.1, spd: 0.65, hit: 1.6, r: 0.85 },
  mage: { hp: 340, dmg: 105, rng: 5, spd: 1, hit: 1.5, r: 0.45, hitsAir: true, proj: true, splash: 1.4 },
  luciole: { hp: 70, dmg: 38, rng: 0.7, spd: 1.9, hit: 0.8, r: 0.3, air: true, hitsAir: true },
  bombardier: { hp: 240, dmg: 75, rng: 4.5, spd: 0.9, hit: 1.6, r: 0.45, proj: true, splash: 1.2 },
  faucon: { hp: 260, dmg: 58, rng: 1.6, spd: 1.7, hit: 1, r: 0.42, air: true, hitsAir: true },
  chevalier: { hp: 900, dmg: 105, rng: 1, spd: 1, hit: 1.2, r: 0.55 },
  ecuyer: { hp: 110, dmg: 40, rng: 0.8, spd: 1.6, hit: 0.9, r: 0.36 },
  cavalier: { hp: 1050, dmg: 210, rng: 1, spd: 1.6, hit: 1.6, r: 0.65, buildingsOnly: true },
  pretresse: { hp: 360, dmg: 32, rng: 4, spd: 1, hit: 1.2, r: 0.42, hitsAir: true, proj: true, heal: 40, healR: 2.6 },
  necro: { hp: 420, dmg: 48, rng: 4.5, spd: 0.9, hit: 1.4, r: 0.45, hitsAir: true, proj: true, summon: { u: 'squelette', n: 2, every: 6 } },
  squelette: { hp: 70, dmg: 36, rng: 0.7, spd: 1.5, hit: 0.9, r: 0.32 },
  sapeur: { hp: 200, dmg: 300, rng: 0.8, spd: 1.6, hit: 0.5, r: 0.4, buildingsOnly: true, splash: 1.5, kamikaze: true },
  baliste: { hp: 800, dmg: 150, rng: 6.5, spd: 0, hit: 1.1, r: 0.75, hitsAir: true, proj: true, building: true, life: 30 },
  rodeur: { hp: 150, dmg: 46, rng: 0.8, spd: 1.4, hit: 1, r: 0.4 },
  brute: { hp: 650, dmg: 95, rng: 1, spd: 0.85, hit: 1.4, r: 0.65 },
  cracheur: { hp: 190, dmg: 55, rng: 4.5, spd: 1.05, hit: 1.3, r: 0.42, hitsAir: true, proj: true },
  chauve: { hp: 110, dmg: 40, rng: 0.7, spd: 1.9, hit: 0.9, r: 0.35, air: true, hitsAir: true },
  belier: { hp: 950, dmg: 210, rng: 0.9, spd: 1.2, hit: 1.5, r: 0.7, buildingsOnly: true },
  boutefeu: { hp: 120, dmg: 220, rng: 0.7, spd: 1.7, hit: 0.5, r: 0.38, splash: 1.4, kamikaze: true },
  chaman: { hp: 260, dmg: 30, rng: 3.5, spd: 1, hit: 1.4, r: 0.42, hitsAir: true, proj: true, heal: 30, healR: 2.8 },
  spectre: { hp: 480, dmg: 70, rng: 0.8, spd: 0.9, hit: 1.2, r: 0.5, air: true, hitsAir: true },
  carapace: { hp: 700, dmg: 60, rng: 0.9, spd: 0.8, hit: 1.2, r: 0.6, armor: 30 },
  mere: { hp: 900, dmg: 50, rng: 0.9, spd: 0.6, hit: 1.5, r: 0.7, summon: { u: 'larve', n: 3, every: 7 } },
  larve: { hp: 55, dmg: 24, rng: 0.6, spd: 1.8, hit: 0.8, r: 0.28 },
  mortier: { hp: 300, dmg: 110, rng: 7, spd: 0.7, hit: 3, r: 0.5, proj: true, splash: 1.3 },
  colosse: { hp: 4200, dmg: 260, rng: 1.3, spd: 0.55, hit: 2, r: 1.15, splash: 1.2 },
  king: { hp: 4200, dmg: 105, rng: 8.5, spd: 0, hit: 0.8, r: 1.6, hitsAir: true, proj: true, building: true },
  obelisk: { hp: 1100, dmg: 42, rng: 6, spd: 0, hit: 0.9, r: 1.3, hitsAir: true, proj: true, building: true },
};

export const ENEMY_NAMES: Record<EnemyId, string> = {
  rodeur: 'Rôdeurs',
  chauve: 'Chauves-ombres',
  cracheur: 'Cracheurs',
  brute: 'Brutes',
  belier: 'Béliers',
  colosse: 'Colosse',
  boutefeu: 'Boutefeux',
  chaman: 'Chamans',
  spectre: 'Spectres',
  carapace: 'Carapaces',
  mere: 'Mères des larves',
  larve: 'Larves',
  mortier: 'Mortiers',
};

export const SHADOWS: Record<EnemyId | 'obelisk', { name: string; desc: string }> = {
  rodeur: { name: 'Rôdeur', desc: 'Ombre de base, rapide, en meute de trois.' },
  chauve: { name: 'Chauve-ombre', desc: 'Volante : seules les troupes qui touchent les volants, les sorts et les tours peuvent la frapper.' },
  cracheur: { name: 'Cracheur', desc: 'Crache de loin, sur le sol comme sur les volants.' },
  brute: { name: 'Brute', desc: 'Lente et épaisse, frappe fort au corps à corps.' },
  belier: { name: 'Bélier', desc: 'Ignore vos troupes et fonce sur le donjon.' },
  colosse: { name: 'Colosse', desc: 'Le Gardien des étages 5 et 10. Ses coups touchent tout autour de lui.' },
  boutefeu: { name: 'Boutefeu', desc: 'Court sur la première cible venue et explose. Les volants ne craignent rien.' },
  chaman: { name: 'Chaman', desc: 'Soigne les ombres autour de lui. À abattre en premier.' },
  spectre: { name: 'Spectre', desc: "Volant robuste : il faut de quoi toucher les volants pour l'arrêter." },
  carapace: { name: 'Carapace', desc: "Son armure retire 30 dégâts à chaque coup : les essaims s'y cassent les dents, pas les gros coups ni les sorts." },
  mere: { name: 'Mère des larves', desc: "Lente, elle pond trois larves toutes les 7 s tant qu'elle vit." },
  larve: { name: 'Larve', desc: 'Pondue par la Mère des larves. Fragile mais rapide.' },
  mortier: { name: 'Mortier', desc: 'Bombarde de très loin, avec des dégâts de zone au sol.' },
  obelisk: { name: "Tour d'ombre", desc: "Garde la rangée du haut. Toutes doivent tomber pour conquérir l'étage." },
};

export const GROUPS: Record<GroupEnemyId, { n: number; cost: number; from: number }> = {
  rodeur: { n: 3, cost: 2, from: 1 },
  chauve: { n: 3, cost: 2, from: 2 },
  cracheur: { n: 2, cost: 2.5, from: 2 },
  brute: { n: 1, cost: 3, from: 3 },
  belier: { n: 1, cost: 4, from: 4 },
  boutefeu: { n: 2, cost: 3, from: 3 },
  chaman: { n: 1, cost: 3, from: 4 },
  spectre: { n: 1, cost: 4, from: 5 },
  carapace: { n: 1, cost: 3.5, from: 5 },
  mere: { n: 1, cost: 5, from: 6 },
  mortier: { n: 1, cost: 4, from: 7 },
};

export const ARMOR_MIN = 0.25;
export const STRUCTURE_HP_PER_FLOOR = 0.07;
export const ELITE_HP_MULT = 1.15;
export const FLOOR_CURVE = {
  budget: [7, 9, 11, 12.5, 14, 15.2, 16.4, 17.5, 18.5, 19.5],
  hp: [1, 1.08, 1.16, 1.24, 1.31, 1.38, 1.44, 1.5, 1.55, 1.6],
  dmg: [1, 1.04, 1.08, 1.12, 1.15, 1.18, 1.21, 1.24, 1.26, 1.28],
  mana: [1, 1, 1.05, 1.1, 1.15, 1.2, 1.25, 1.3, 1.35, 1.4],
} as const;
export const floorCurve = (key: keyof typeof FLOOR_CURVE, floor: number): number => {
  const t = FLOOR_CURVE[key];
  return t[Math.max(0, Math.min(t.length - 1, floor - 1))]!;
};
export const LANE_BUDGET: Record<number, number> = { 1: 0.35, 2: 1, 3: 1 };
export const TOWER_COUNT_HP: Record<number, number> = { 2: 1, 3: 0.7, 4: 0.55 };
export const WAVE_GROWTH = 0.05;
export const OVERTIME = { from: 150, perMinute: 0.5 } as const;
export const FALLEN_LANE_SHARE = 0.5;
export const GROUP_GAP = { base: 3.8, perFloor: 0.15, min: 1.6 } as const;
export const WAVE_SHAPES: Record<'combat' | 'elite' | 'boss', readonly number[]> = {
  combat: [0.6, 0.8, 1],
  elite: [0.8, 1, 1.2],
  boss: [0.6, 0.8, 0.5],
};
