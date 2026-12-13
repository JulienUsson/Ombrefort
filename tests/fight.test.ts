import { describe, expect, it } from 'vitest';
import { AI, AMPLE_MANA, DEPLOY_MIN_Y, MANA_MAX, MANA_START, RIVER_BOTTOM, RIVER_TOP, SPAWN_ZONE, WAVE_LULL } from '../src/data/arena';
import { LAYOUTS } from '../src/data/layouts';
import { CARDS, RELIC_FX, STARTER_DECK, TOWER_SPELL_MULT } from '../src/data/cards';
import { ARMOR_MIN, GROUPS, OVERTIME, UNITS } from '../src/data/units';
import { type CardId, type RelicId, type State, TICK, addEntity, advance, cardCost, isTower, manaRate, nextWave, playCard, step } from '../src/sim';
import { pickTarget } from '../src/sim/combat';
import { deckOf, fight, inHand, runUntilDone, startPlay } from './helpers';

const LANES = fight().lanes;
const BRIDGES = LANES.map((l) => l.x);
const lane = (i: number) => LANES[i]!;

describe('fight', () => {
  it('is deterministic for a given seed and inputs', () => {
    const [a, b] = [fight({ seed: 42 }), fight({ seed: 42 })];
    for (const s of [a, b]) {
      advance(s, 6);
      playCard(s, 0, 9, 20);
      advance(s, 20);
    }
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
  });

  it('deals one card fewer than the deck while the deck is small', () => {
    const small = fight();
    expect(small.hand).toHaveLength(3);
    expect(small.cyc).toHaveLength(1);
    const big = fight({ deck: deckOf(['lance', 'arch', 'lucio', 'meteor', 'gel', 'golem', 'mage']) });
    expect(big.hand).toHaveLength(4);
    expect(big.cyc).toHaveLength(3);
    expect(new Set([...big.hand, ...big.cyc]).size).toBe(7);
  });

  it('keeps shadows coming without a pause until the towers fall', () => {
    const s = fight();
    advance(s, 6);
    expect(s.phase).toBe('play');
    s.q = [];
    s.ents = s.ents.filter((e) => e.side === 'p' || isTower(e.u));
    step(s, TICK);
    expect(s.phase).toBe('play');
    expect(s.q.length).toBeGreaterThan(0);
    expect(s.q[0]?.t).toBeGreaterThanOrEqual(WAVE_LULL);
    const before = s.wave;
    advance(s, 120);
    expect(s.phase === 'play' || s.phase === 'over').toBe(true);
    expect(s.wave).toBeGreaterThan(before);
  });

  it('keeps sending bigger waves until the enemy towers fall', () => {
    const s = fight({ floor: 5 });
    const size = (q: { n: number }[]) => q.reduce((t, g) => t + g.n, 0);
    const first = size(s.q);
    s.waves = [];
    s.wave = 6;
    expect(size(nextWave(s))).toBeGreaterThan(first);
  });

  it('cannot win without troops: the keep never reaches the enemy towers', () => {
    for (let seed = 1; seed <= 5; seed++) {
      const s = fight({ seed });
      runUntilDone(s, 200);
      expect(s.phase).not.toBe('won');
      for (const t of s.ents.filter((e) => e.u === 'obelisk')) expect(t.hp).toBe(t.max);
    }
  });

  it('wins the floor only once every enemy tower has fallen, and clears the shadows', () => {
    const s = startPlay(fight({ layout: 3 }));
    addEntity(s, 'rodeur', 'e', 3.5, 12);
    const towers = s.ents.filter((e) => e.u === 'obelisk');
    expect(towers).toHaveLength(3);
    for (const t of towers.slice(0, 2)) t.hp = 0;
    step(s, TICK);
    expect(s.phase).toBe('play');
    towers[2]!.hp = 0;
    step(s, TICK);
    expect(s.phase).toBe('won');
    expect(s.ents.some((e) => e.side === 'e')).toBe(false);
    expect(s.kills).toBe(0);
  });

  it('builds each layout: one bridge and lane per entry, a row of enemy towers, a single keep', () => {
    LAYOUTS.forEach((layout, i) => {
      const s = fight({ layout: i });
      expect(s.layout).toBe(layout.name);
      expect(s.lanes.map((l) => l.x)).toEqual([...layout.bridges].sort((a, b) => a - b));
      const towers = s.ents.filter((e) => e.u === 'obelisk');
      expect(towers.map((t) => t.x)).toEqual(layout.towers);
      expect(new Set(towers.map((t) => t.y)).size).toBe(1);
      expect(s.ents.filter((e) => e.side === 'p')).toHaveLength(1);
      expect(s.ents.find((e) => e.side === 'p')?.u).toBe('king');
      for (const t of towers) {
        const own = t.ln < 0 ? s.lanes.filter((l) => t.x >= l.min - 0.5 && t.x <= l.max + 0.5) : [s.lanes[t.ln]];
        expect(own.length).toBeGreaterThan(0);
      }
    });
    expect(fight({ layout: 5 }).ents.find((e) => e.u === 'obelisk' && e.x === 9)?.ln).toBe(-1);
  });

  it('spawns shadows anywhere in the enemy half of their lane', () => {
    const s = startPlay(fight({ layout: 3 }));
    const spots = new Set<string>();
    for (let i = 0; i < 40; i++) {
      s.q = [{ t: 0, u: 'colosse', n: 1, ln: i % 3 }];
      s.wt = 0;
      step(s, TICK);
      const foe = s.ents.find((e) => e.u === 'colosse');
      if (!foe) throw new Error('no spawn');
      const l = s.lanes[foe.ln]!;
      expect(foe.ln).toBe(i % 3);
      expect(foe.y).toBeGreaterThanOrEqual(SPAWN_ZONE.top - 0.5);
      expect(foe.y).toBeLessThan(RIVER_TOP);
      expect(foe.x).toBeGreaterThanOrEqual(l.min - 1e-9);
      expect(foe.x).toBeLessThanOrEqual(l.max + 1e-9);
      spots.add(`${Math.round(foe.x)},${Math.round(foe.y)}`);
      s.ents = s.ents.filter((e) => e.u !== 'colosse');
    }
    expect(spots.size).toBeGreaterThan(15);
  });

  it('intercepts a push with shadows spawned in front of the attacking troops', () => {
    let ambushes = 0;
    for (let seed = 1; seed <= 20; seed++) {
      const s = startPlay(fight({ seed, layout: 3 }));
      const golem = addEntity(s, 'golem', 'p', 15, 9);
      s.q = [{ t: 0, u: 'rodeur', n: 1, ln: 0 }];
      step(s, TICK);
      const foe = s.ents.find((e) => e.u === 'rodeur');
      if (!foe) throw new Error('no spawn');
      if (foe.ln === golem.ln && foe.y < golem.y && golem.y - foe.y <= AI.ambush + 1 && Math.abs(foe.x - golem.x) <= 1.5) ambushes++;
    }
    expect(ambushes).toBeGreaterThan(2);
    expect(ambushes).toBeLessThan(15);
  });

  it('sends the other shadows down the lane the player defends least', () => {
    const s = startPlay(fight({ seed: 3, layout: 3 }));
    addEntity(s, 'golem', 'p', 3, 20);
    addEntity(s, 'golem', 'p', 15, 20);
    for (let i = 0; i < 10; i++) {
      s.q = [{ t: 0, u: 'rodeur', n: 1, ln: 0 }];
      s.wt = 0;
      step(s, TICK);
    }
    const foes = s.ents.filter((e) => e.u === 'rodeur');
    expect(foes).toHaveLength(10);
    expect(foes.every((e) => e.ln === 1)).toBe(true);
  });

  it('punishes an empty mana bar by pulling the next group forward, then waits', () => {
    const s = startPlay(fight());
    s.q = [{ t: 9, u: 'rodeur', n: 1, ln: 0 }, { t: 12, u: 'rodeur', n: 1, ln: 1 }];
    s.wt = 0;
    s.mana = 0.5;
    step(s, TICK);
    expect(s.q[0]?.t).toBeCloseTo(9 - AI.punishPull, 5);
    expect(s.q[1]?.t).toBeCloseTo(12 - AI.punishPull, 5);
    s.mana = 0.5;
    step(s, TICK);
    expect(s.q[0]?.t).toBeCloseTo(9 - AI.punishPull, 5);
    const calm = startPlay(fight());
    calm.q = [{ t: 9, u: 'rodeur', n: 1, ln: 0 }];
    calm.wt = 0;
    calm.mana = AI.punishMana + 1;
    step(calm, TICK);
    expect(calm.q[0]?.t).toBe(9);
  });

  it('grows the waves faster once a fight drags on', () => {
    const size = (q: { n: number }[]) => q.reduce((t, g) => t + g.n, 0);
    const early = fight({ seed: 4, floor: 3 });
    early.waves = [];
    early.wave = 5;
    const late = fight({ seed: 4, floor: 3 });
    late.waves = [];
    late.wave = 5;
    late.time = OVERTIME.from + 240;
    expect(size(nextWave(late))).toBeGreaterThan(size(nextWave(early)) * 1.5);
  });

  it('sends the troops of a cleared lane to the nearest lane with towers left', () => {
    const s = startPlay(fight({ layout: 3 }));
    const lancer = addEntity(s, 'lancier', 'p', 3, 18);
    expect(lancer.ln).toBe(0);
    s.ents.find((e) => e.u === 'obelisk' && e.x === 3)!.hp = 0;
    step(s, TICK);
    s.phase = 'play';
    for (let i = 0; i < 12 / TICK; i++) {
      s.wt = 0;
      s.q = [];
      step(s, TICK);
    }
    expect(lancer.ln).toBe(1);
    expect(Math.abs(lancer.x - 9)).toBeLessThan(3);
  });

  it('keeps shadows coming out of a lane whose obelisk has fallen', () => {
    const s = startPlay(fight());
    const left = s.ents.find((e) => e.u === 'obelisk' && e.ln === 0);
    if (!left) throw new Error('no obelisk');
    left.hp = 0;
    step(s, TICK);
    s.phase = 'play';
    s.q = [
      { t: 0, u: 'rodeur', n: 4, ln: 0 },
      { t: 0, u: 'rodeur', n: 3, ln: 1 },
      { t: 0, u: 'colosse', n: 1, ln: 0 },
    ];
    step(s, TICK);
    const foes = s.ents.filter((e) => e.side === 'e' && !isTower(e.u));
    expect(foes.filter((e) => e.u === 'rodeur' && e.ln === 0)).toHaveLength(2);
    expect(foes.filter((e) => e.u === 'rodeur' && e.ln === 1)).toHaveLength(3);
    expect(foes.find((e) => e.u === 'colosse')?.ln).toBe(0);
    expect(s.phase).toBe('play');
  });

  it('sends troops up their lane to attack the enemy obelisk', () => {
    const s = startPlay(fight());
    inHand(s, 'golem');
    s.mana = MANA_MAX;
    playCard(s, 0, lane(0).x, 20);
    const obelisk = s.ents.find((e) => e.u === 'obelisk' && e.ln === 0);
    if (!obelisk) throw new Error('no obelisk');
    s.q = [];
    for (let i = 0; i < 30 / TICK && obelisk.hp === obelisk.max; i++) {
      s.wt = 0;
      step(s, TICK);
    }
    expect(obelisk.hp).toBeLessThan(obelisk.max);
    expect(s.ents.find((e) => e.u === 'obelisk' && e.ln === 1)?.hp).toBe(obelisk.max);
  });

  it('keeps a unit on the building it started hitting, even when shadows come close', () => {
    const s = startPlay(fight());
    const tower = s.ents.find((e) => e.u === 'obelisk' && e.ln === 0);
    if (!tower) throw new Error('no tower');
    const lancer = addEntity(s, 'lancier', 'p', tower.x, tower.y + 2.2);
    for (let i = 0; i < 1 / TICK; i++) {
      s.wt = 0;
      s.q = [];
      step(s, TICK);
    }
    expect(lancer.tid).toBe(tower.id);
    expect(tower.hp).toBeLessThan(tower.max);
    const foe = addEntity(s, 'rodeur', 'e', lancer.x + 0.8, lancer.y + 0.3);
    for (let i = 0; i < 2 / TICK; i++) {
      s.wt = 0;
      s.q = [];
      foe.hp = foe.max;
      step(s, TICK);
      expect(lancer.tid).toBe(tower.id);
    }
    const fresh = addEntity(s, 'lancier', 'p', tower.x + 0.5, tower.y + 6);
    addEntity(s, 'rodeur', 'e', fresh.x, fresh.y - 1.2);
    s.wt = 0;
    step(s, TICK);
    expect(UNITS[s.ents.find((e) => e.id === fresh.tid)?.u ?? 'obelisk'].building).toBeFalsy();
  });

  it('ignores enemies in the other lane', () => {
    const s = startPlay(fight());
    const lancer = addEntity(s, 'lancier', 'p', lane(0).max - 1, 20);
    addEntity(s, 'rodeur', 'e', lane(1).min + 1, 20);
    expect(lancer.ln).toBe(0);
    expect(pickTarget(s, lancer)?.u).not.toBe('rodeur');
  });

  it('never lets a unit drift away from its lane nor cross into the other one', () => {
    const s = fight({ seed: 9, floor: 4, deck: deckOf(['lance', 'golem', 'lucio', 'faucon', 'bomb', 'arch']) });
    const outside = new Map<number, number>();
    const away = (x: number, ln: number) => Math.max(0, lane(ln).min - x, x - lane(ln).max);
    let n = 0;
    for (let i = 0; i < 150 / TICK && (s.phase === 'play' || s.phase === 'between'); i++) {
      if (i % 90 === 0) {
        s.mana = MANA_MAX;
        playCard(s, i % 4, 7 + (i % 5), 18 + (i % 7));
      }
      step(s, TICK);
      for (const e of s.ents) {
        if (UNITS[e.u].spd === 0 || e.ln < 0) continue;
        const d = away(e.x, e.ln);
        const key = e.id * 10 + e.ln;
        expect(d).toBeLessThanOrEqual((outside.get(key) ?? d) + 1e-9);
        outside.set(key, d);
        n++;
      }
    }
    expect(n).toBeGreaterThan(1000);
  });

  it('drops a troop in the middle where asked and walks it into the nearest lane', () => {
    const s = fight();
    inHand(s, 'golem');
    s.mana = MANA_MAX;
    playCard(s, 0, 8.6, 20);
    const golem = s.ents.find((e) => e.u === 'golem');
    if (!golem) throw new Error('no golem');
    expect(golem.x).toBeCloseTo(8.6);
    expect(golem.ln).toBe(0);
    advance(s, 8);
    expect(golem.x).toBeLessThanOrEqual(lane(0).max + 1e-9);
    expect(golem.y).toBeLessThan(20);
  });

  it('hits enemy towers with spells for reduced damage', () => {
    const s = startPlay(fight());
    const obelisk = s.ents.find((e) => e.u === 'obelisk');
    if (!obelisk) throw new Error('no obelisk');
    inHand(s, 'meteor');
    s.mana = MANA_MAX;
    playCard(s, 0, obelisk.x, obelisk.y);
    advance(s, 1);
    expect(obelisk.max - obelisk.hp).toBeCloseTo(CARDS.meteor.kind === 'spell' ? CARDS.meteor.amount * TOWER_SPELL_MULT : 0, 0);
  });

  it('spends mana and cycles the played card to the back of the queue', () => {
    const s = fight();
    const first = s.hand[0];
    const next = s.cyc[0];
    s.mana = MANA_MAX;
    expect(playCard(s, 0, 9, 22)).toBe(true);
    expect(s.hand[0]).toBe(next);
    expect(s.cyc.at(-1)).toBe(first);
  });

  it('refuses a card it cannot pay', () => {
    const s = fight();
    inHand(s, 'golem');
    s.mana = 4;
    expect(playCard(s, 0, 9, 22)).toBe(false);
    expect(s.mana).toBe(4);
  });

  it('makes upgraded troops tougher and stronger', () => {
    const s = fight();
    inHand(s, 'golem', 3);
    s.mana = MANA_MAX;
    playCard(s, 0, 9, 22);
    const golem = s.ents.find((e) => e.u === 'golem');
    expect(golem?.max).toBe(Math.round(UNITS.golem.hp * 1.4));
    expect(golem?.pow).toBeCloseTo(1.4);
  });

  it('keeps troops on the player side of the river', () => {
    const s = fight();
    inHand(s, 'golem');
    s.mana = MANA_MAX;
    playCard(s, 0, 9, 3);
    expect(s.ents.find((e) => e.u === 'golem')?.y).toBeGreaterThanOrEqual(DEPLOY_MIN_Y);
  });

  it('makes ground enemies cross the river on a bridge only', () => {
    const s = startPlay(fight());
    addEntity(s, 'rodeur', 'e', 9, 2);
    addEntity(s, 'brute', 'e', 1, 2);
    for (let i = 0; i < 40 / TICK && s.phase === 'play'; i++) {
      step(s, TICK);
      for (const e of s.ents) {
        if (e.side !== 'e' || e.y <= RIVER_TOP || e.y >= RIVER_BOTTOM) continue;
        expect(Math.min(...BRIDGES.map((b) => Math.abs(e.x - b)))).toBeLessThanOrEqual(1.1);
      }
    }
  });

  it('freezes enemies caught in a frost spell', () => {
    const s = startPlay(fight());
    const e = addEntity(s, 'brute', 'e', 9, 8);
    inHand(s, 'gel');
    s.mana = MANA_MAX;
    playCard(s, 0, 9, 8);
    const y = e.y;
    advance(s, 2);
    expect(e.y).toBeCloseTo(y);
    expect(e.hp).toBeLessThan(e.max);
  });

  it('heals the keep and troops in range', () => {
    const s = fight();
    const king = s.ents.find((e) => e.u === 'king');
    if (!king) throw new Error('no keep');
    king.hp = 500;
    inHand(s, 'soin');
    s.mana = MANA_MAX;
    playCard(s, 0, king.x, king.y);
    expect(king.hp).toBe(850);
  });

  it('strikes the three toughest enemies with lightning', () => {
    const s = startPlay(fight());
    const small = addEntity(s, 'rodeur', 'e', 9, 6);
    const big = [addEntity(s, 'brute', 'e', 7, 6), addEntity(s, 'brute', 'e', 11, 6), addEntity(s, 'cracheur', 'e', 9, 8)];
    inHand(s, 'eclair');
    s.mana = MANA_MAX;
    playCard(s, 0, 9, 7);
    expect(small.hp).toBe(small.max);
    for (const e of big) expect(e.hp).toBeLessThan(e.max);
  });

  it('blows a sapper up on the first building it reaches, hurting what stands around', () => {
    const s = startPlay(fight());
    const tower = s.ents.find((e) => e.u === 'obelisk' && e.ln === 0);
    if (!tower) throw new Error('no tower');
    const foe = addEntity(s, 'rodeur', 'e', tower.x + 0.4, tower.y + 1.6);
    const sapper = addEntity(s, 'sapeur', 'p', tower.x, tower.y + 6);
    for (let i = 0; i < 8 / TICK && sapper.hp > 0; i++) {
      s.wt = 0;
      s.q = [];
      foe.frz = 1;
      step(s, TICK);
    }
    expect(s.ents.includes(sapper)).toBe(false);
    expect(tower.max - tower.hp).toBeCloseTo(UNITS.sapeur.dmg, 0);
    expect(foe.hp).toBeLessThan(foe.max);
  });

  it('heals wounded allies around the priestess, and only them', () => {
    const s = startPlay(fight());
    const priest = addEntity(s, 'pretresse', 'p', 9, 22);
    const near = addEntity(s, 'chevalier', 'p', 10, 22);
    const far = addEntity(s, 'chevalier', 'p', 9, 28);
    near.hp = far.hp = 300;
    priest.frz = 0;
    step(s, 1);
    expect(near.hp).toBeCloseTo(300 + UNITS.pretresse.heal!, 0);
    expect(far.hp).toBe(300);
  });

  it('raises skeletons in her lane, scaled with her level', () => {
    const s = startPlay(fight());
    s.mana = MANA_MAX;
    inHand(s, 'necro', 3);
    playCard(s, 0, lane(1).x, 25);
    const necro = s.ents.find((e) => e.u === 'necro');
    if (!necro) throw new Error('no necro');
    const skeletons = () => s.ents.filter((e) => e.u === 'squelette');
    for (let i = 0; i < 2.9 / TICK; i++) {
      s.wt = 0;
      step(s, TICK);
    }
    expect(skeletons()).toHaveLength(0);
    advance(s, 0.2);
    expect(skeletons()).toHaveLength(2);
    for (const k of skeletons()) {
      expect(k.ln).toBe(1);
      expect(k.max).toBe(Math.round(UNITS.squelette.hp * necro.pow));
    }
    advance(s, UNITS.necro.summon!.every);
    expect(skeletons().length).toBeGreaterThanOrEqual(3);
  });

  it('sends the cavalier past shadows straight at the buildings', () => {
    const s = startPlay(fight());
    const rider = addEntity(s, 'cavalier', 'p', lane(0).x, 18);
    addEntity(s, 'rodeur', 'e', lane(0).x + 0.6, 17);
    s.wt = 0;
    step(s, TICK);
    expect(UNITS[s.ents.find((e) => e.id === rider.tid)?.u ?? 'rodeur'].building).toBe(true);
  });

  it('speeds up the troops caught in a rage spell, not the shadows', () => {
    const s = startPlay(fight());
    const fast = addEntity(s, 'chevalier', 'p', lane(0).x, 25);
    const slow = addEntity(s, 'chevalier', 'p', lane(1).x, 25);
    const foe = addEntity(s, 'brute', 'e', lane(0).x + 1.5, 25);
    inHand(s, 'rage');
    s.mana = MANA_MAX;
    playCard(s, 0, fast.x, fast.y);
    expect(fast.rg).toBeCloseTo(CARDS.rage.kind === 'spell' ? CARDS.rage.rage! : 0);
    expect(slow.rg).toBeUndefined();
    expect(foe.rg).toBeUndefined();
    const [y0, y1] = [fast.y, slow.y];
    for (let i = 0; i < 1 / TICK; i++) {
      s.wt = 0;
      s.q = [];
      foe.x = 30;
      step(s, TICK);
    }
    expect(y0 - fast.y).toBeCloseTo((y1 - slow.y) * 1.4, 1);
    advance(s, 6);
    expect(fast.rg).toBe(0);
  });

  it('rains arrows on every shadow in a wide area, flyers included', () => {
    const s = startPlay(fight());
    const foes = [addEntity(s, 'rodeur', 'e', 6, 8), addEntity(s, 'chauve', 'e', 9, 6), addEntity(s, 'rodeur', 'e', 12, 8)];
    const out = addEntity(s, 'rodeur', 'e', 9, 2);
    inHand(s, 'fleches');
    s.mana = MANA_MAX;
    playCard(s, 0, 9, 8);
    for (const e of foes) expect(e.hp).toBe(e.max - 110);
    expect(out.hp).toBe(out.max);
  });

  it('blows a boutefeu up on the first troop it reaches, sparing flyers', () => {
    const s = startPlay(fight());
    const knight = addEntity(s, 'chevalier', 'p', lane(0).x, 20);
    const bug = addEntity(s, 'luciole', 'p', lane(0).x + 0.5, 20);
    const bomb = addEntity(s, 'boutefeu', 'e', lane(0).x, 17.5);
    for (let i = 0; i < 4 / TICK && s.ents.includes(bomb); i++) {
      s.wt = 0;
      s.q = [];
      knight.frz = bug.frz = 1;
      step(s, TICK);
    }
    expect(s.ents.includes(bomb)).toBe(false);
    expect(knight.max - knight.hp).toBeCloseTo(UNITS.boutefeu.dmg, 0);
    expect(bug.hp).toBe(bug.max);
  });

  it('leaves a full-health Lancier standing after a boutefeu blast, even on floor 10', () => {
    const s = startPlay(fight({ floor: 10 }));
    const pike = addEntity(s, 'lancier', 'p', lane(0).x, 20);
    const bomb = addEntity(s, 'boutefeu', 'e', lane(0).x, 18.5);
    for (let i = 0; i < 4 / TICK && s.ents.includes(bomb); i++) {
      s.wt = 0;
      s.q = [];
      pike.frz = 1;
      step(s, TICK);
    }
    expect(s.ents.includes(bomb)).toBe(false);
    expect(pike.hp).toBeGreaterThan(0);
  });

  it('takes a sapper several blasts to bring down a floor 1 tower', () => {
    const s = fight();
    const tower = s.ents.find((e) => e.u === 'obelisk');
    expect(UNITS.sapeur.dmg * 4).toBeLessThan(tower?.max ?? 0);
  });

  it('heals shadows around the shaman', () => {
    const s = startPlay(fight());
    const shaman = addEntity(s, 'chaman', 'e', 9, 6);
    const brute = addEntity(s, 'brute', 'e', 10, 6);
    brute.hp = 300;
    brute.frz = 2;
    step(s, 1);
    expect(brute.hp).toBeCloseTo(300 + UNITS.chaman.heal! * shaman.pow, 0);
  });

  it('shrugs off small hits with the carapace armor, but not spells', () => {
    const s = startPlay(fight());
    const shell = addEntity(s, 'carapace', 'e', lane(0).x, 18);
    const lancer = addEntity(s, 'lancier', 'p', lane(0).x, 18.9);
    const bug = addEntity(s, 'luciole', 'p', lane(0).x + 0.6, 18.4);
    shell.frz = 99;
    lancer.cd = bug.cd = 0;
    const before = shell.hp;
    step(s, TICK);
    const armor = UNITS.carapace.armor!;
    expect(before - shell.hp).toBeCloseTo(UNITS.lancier.dmg - armor + UNITS.luciole.dmg * ARMOR_MIN, 3);
    lancer.hp = bug.hp = 0;
    const hp = shell.hp;
    inHand(s, 'fleches');
    s.mana = MANA_MAX;
    playCard(s, 0, shell.x, shell.y);
    expect(hp - shell.hp).toBe(110);
  });

  it('lets the brood mother lay larvae in her lane until she dies', () => {
    const s = startPlay(fight({ floor: 6 }));
    const mother = addEntity(s, 'mere', 'e', lane(1).x, 5);
    mother.ln = 1;
    const larvae = () => s.ents.filter((e) => e.u === 'larve');
    for (let i = 0; i < 3.6 / TICK; i++) {
      s.wt = 0;
      s.q = [];
      step(s, TICK);
    }
    expect(larvae()).toHaveLength(3);
    for (const l of larvae()) expect(l.ln).toBe(1);
    mother.hp = 0;
    for (let i = 0; i < 10 / TICK; i++) {
      s.wt = 0;
      s.q = [];
      for (const l of larvae()) l.frz = 1;
      step(s, TICK);
    }
    expect(larvae()).toHaveLength(3);
  });

  it('brings in each shadow type from its floor on, never earlier', () => {
    const seen = new Map<string, number>();
    for (let floor = 1; floor <= 11; floor++) {
      for (let seed = 1; seed <= 12; seed++) {
        const s = fight({ floor, seed });
        for (const w of [...s.waves, nextWave(s), nextWave(s), nextWave(s)]) for (const g of w) if (!seen.has(g.u)) seen.set(g.u, floor);
      }
    }
    for (const [u, g] of Object.entries(GROUPS)) expect(seen.get(u)).toBe(g.from);
  });

  describe('relics', () => {
    const play = (relics: RelicId[], key: CardId, x = lane(0).x, y = 24, lvl = 1) => {
      const s = startPlay(fight({ relics }));
      s.mana = MANA_MAX;
      inHand(s, key, lvl);
      playCard(s, 0, x, y);
      return s;
    };
    const troops = (s: State, u: string) => s.ents.filter((e) => e.u === u);

    it('adds a unit to swarms with the pack banner', () => {
      expect(troops(play([], 'ecuy'), 'ecuyer')).toHaveLength(4);
      expect(troops(play(['banner'], 'ecuy'), 'ecuyer')).toHaveLength(5);
      expect(troops(play(['banner'], 'arch'), 'archere')).toHaveLength(2);
    });

    it('makes big troops tougher with the living rampart, not small ones', () => {
      expect(troops(play(['bulwark'], 'chev'), 'chevalier')[0]?.max).toBe(Math.round(UNITS.chevalier.hp * RELIC_FX.bulwark.hp));
      expect(troops(play(['bulwark'], 'lance'), 'lancier')[0]?.max).toBe(UNITS.lancier.hp);
    });

    it('cuts the cost of flyers and spells, and makes the first spell free', () => {
      const s = startPlay(fight({ relics: ['wings', 'focus', 'echo'] }));
      expect(cardCost(s, 'faucon')).toBe(CARDS.faucon.cost - 1);
      expect(cardCost(s, 'lance')).toBe(CARDS.lance.cost);
      expect(cardCost(s, 'meteor')).toBe(0);
      s.mana = 5;
      inHand(s, 'gel');
      playCard(s, 0, 9, 8);
      expect(s.mana).toBeCloseTo(5);
      expect(cardCost(s, 'meteor')).toBe(CARDS.meteor.cost - 1);
    });

    it('raises a skeleton where a troop falls, and heals the troops around with the martyr', () => {
      const s = startPlay(fight({ relics: ['ossuary', 'martyr'] }));
      const dead = addEntity(s, 'lancier', 'p', 9, 24);
      const near = addEntity(s, 'chevalier', 'p', 10, 24);
      near.hp = 100;
      dead.hp = 0;
      step(s, TICK);
      expect(troops(s, 'squelette')).toHaveLength(1);
      expect(near.hp).toBeGreaterThanOrEqual(100 + RELIC_FX.martyr.heal);
    });

    it('strengthens skeletons and adds one to each raise with the phylactery', () => {
      const s = play(['phylactery'], 'necro', lane(1).x, 25);
      advance(s, 3.1);
      const sk = troops(s, 'squelette');
      expect(sk).toHaveLength(3);
      expect(sk[0]?.max).toBe(Math.round(UNITS.squelette.hp * RELIC_FX.phylactery));
    });

    it('gives mana back on kills, and mana and keep health on a fallen tower', () => {
      const s = startPlay(fight({ relics: ['harvest', 'plunder'] }));
      const king = s.ents.find((e) => e.u === 'king')!;
      king.hp = 1000;
      s.mana = 0;
      addEntity(s, 'rodeur', 'e', 9, 6).hp = 0;
      s.ents.find((e) => e.u === 'obelisk')!.hp = 0;
      step(s, TICK);
      expect(s.mana).toBeCloseTo(RELIC_FX.harvest + RELIC_FX.plunder.mana + TICK * manaRate(s), 3);
      expect(king.hp).toBe(1000 + RELIC_FX.plunder.heal);
    });

    it('enrages troops under any spell with the surge', () => {
      const s = startPlay(fight({ relics: ['surge'] }));
      const k = addEntity(s, 'chevalier', 'p', 9, 22);
      inHand(s, 'fleches');
      s.mana = MANA_MAX;
      playCard(s, 0, 9, 22);
      expect(k.rg).toBe(RELIC_FX.surge);
    });

    it('strikes the toughest shadow every few seconds with the static coil', () => {
      const s = startPlay(fight({ relics: ['static'] }));
      const small = addEntity(s, 'rodeur', 'e', 9, 4);
      const big = addEntity(s, 'brute', 'e', 9, 6);
      small.frz = big.frz = 99;
      for (let i = 0; i < (RELIC_FX.static.every + 0.1) / TICK; i++) {
        s.wt = 0;
        s.q = [];
        step(s, TICK);
      }
      expect(big.max - big.hp).toBeCloseTo(RELIC_FX.static.dmg, 0);
      expect(small.hp).toBe(small.max);
    });

    it('hits around the target with the war axe, harder on towers with the siege ram', () => {
      const s = startPlay(fight({ relics: ['cleave', 'siege', 'vampire'] }));
      const tower = s.ents.find((e) => e.u === 'obelisk')!;
      const knight = addEntity(s, 'chevalier', 'p', tower.x, tower.y + 2);
      const side = addEntity(s, 'rodeur', 'e', tower.x + 1, tower.y + 1.2);
      side.frz = 99;
      knight.lk = tower.id;
      knight.tid = tower.id;
      knight.cd = 0;
      knight.hp = 500;
      step(s, TICK);
      expect(tower.max - tower.hp).toBeCloseTo(UNITS.chevalier.dmg * RELIC_FX.siege, 0);
      expect(side.hp).toBeLessThan(side.max);
      expect(knight.hp).toBeCloseTo(500 + UNITS.chevalier.dmg * RELIC_FX.vampire, 0);
    });

    it('makes flyers tougher and stronger with a clear sky', () => {
      const bird = troops(play(['sky'], 'faucon'), 'faucon')[0]!;
      expect(bird.max).toBe(Math.round(UNITS.faucon.hp * RELIC_FX.sky));
      expect(bird.pow).toBeCloseTo(RELIC_FX.sky);
    });
  });

  it('starts with the keep health carried by the run', () => {
    const s = fight({ keep: 900 });
    expect(s.ents.find((e) => e.u === 'king')?.hp).toBe(900);
    expect(fight({ keep: 99999 }).ents.find((e) => e.u === 'king')?.hp).toBe(UNITS.king.hp);
  });

  it('applies relics to the fight', () => {
    const s = fight({ relics: ['ample', 'tdmg'] });
    expect(s.mana).toBe(MANA_START + AMPLE_MANA);
    expect(s.ents.find((e) => e.u === 'king')?.pow).toBeCloseTo(1.3);
  });

  it('ends the fight when the king tower falls', () => {
    const s = fight();
    const king = s.ents.find((e) => e.u === 'king');
    if (!king) throw new Error('no king');
    king.hp = 0;
    step(s, TICK);
    expect(s.phase).toBe('over');
  });

  it('sends the Colosse on boss floors and a heavy enemy with elites', () => {
    const bosses = (floor: number) => {
      const s = fight({ floor, kind: 'boss' });
      return [s.q, ...s.waves].flat().filter((g) => g.u === 'colosse').length;
    };
    expect(bosses(6)).toBe(1);
    expect(bosses(12)).toBe(2);
    const plain = fight({ floor: 2, kind: 'combat' });
    expect([plain.q, ...plain.waves].flat().some((g) => g.u === 'colosse')).toBe(false);
    for (let seed = 1; seed <= 5; seed++) {
      const s = fight({ seed, floor: 4, kind: 'elite', deck: deckOf(STARTER_DECK) });
      for (const wave of s.waves) expect(wave.some((g) => g.u === 'brute' || g.u === 'belier')).toBe(true);
    }
  });
});
