import { describe, expect, it } from 'vitest';
import { AMPLE_MANA, BRIDGES, DEPLOY_MIN_Y, LANES, MANA_MAX, MANA_START, RIVER_BOTTOM, RIVER_TOP, WAVE_INTERVAL, WAVE_PAUSE } from '../src/data/arena';
import { CARDS, STARTER_DECK, TOWER_SPELL_MULT } from '../src/data/cards';
import { UNITS } from '../src/data/units';
import { TICK, addEntity, advance, isTower, nextWave, playCard, step } from '../src/sim';
import { pickTarget } from '../src/sim/combat';
import { deckOf, fight, inHand, runUntilDone, startPlay } from './helpers';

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

  it('sends the next wave after a pause once the field is clear', () => {
    const s = fight();
    expect(s.wave).toBe(1);
    expect(s.waves).toHaveLength(2);
    advance(s, 6);
    expect(s.phase).toBe('play');
    s.q = [];
    s.ents = s.ents.filter((e) => e.side === 'p' || isTower(e.u));
    step(s, TICK);
    expect(s.phase).toBe('between');
    expect(s.wave).toBe(2);
    expect(s.bt).toBe(WAVE_PAUSE);
    advance(s, WAVE_PAUSE + 0.1);
    expect(s.phase).toBe('play');
  });

  it('sends the next wave on a timer while enemies remain', () => {
    const s = startPlay(fight());
    addEntity(s, 'brute', 'e', 3.5, 9);
    s.wt = WAVE_INTERVAL - 0.01;
    step(s, TICK);
    step(s, TICK);
    expect(s.wave).toBe(2);
    expect(s.phase).toBe('play');
  });

  it('keeps sending bigger waves until the enemy heart falls', () => {
    const s = fight({ floor: 5 });
    const size = (q: { n: number }[]) => q.reduce((t, g) => t + g.n, 0);
    const first = size(s.q);
    s.waves = [];
    s.wave = 6;
    expect(size(nextWave(s))).toBeGreaterThan(first);
  });

  it('cannot win without troops: the towers never take the enemy heart', () => {
    for (let seed = 1; seed <= 5; seed++) {
      const s = fight({ seed });
      runUntilDone(s, 200);
      expect(s.phase).not.toBe('won');
      expect(s.ents.find((e) => e.u === 'coeur')?.hp).toBe(s.ents.find((e) => e.u === 'coeur')?.max);
    }
  });

  it('wins the floor when the enemy heart falls and clears the shadows', () => {
    const s = startPlay(fight());
    addEntity(s, 'rodeur', 'e', 3.5, 12);
    const heart = s.ents.find((e) => e.u === 'coeur');
    if (!heart) throw new Error('no heart');
    heart.hp = 0;
    step(s, TICK);
    expect(s.phase).toBe('won');
    expect(s.ents.some((e) => e.side === 'e')).toBe(false);
    expect(s.kills).toBe(0);
  });

  it('closes the rift of a fallen obelisk', () => {
    const s = startPlay(fight());
    const left = s.ents.find((e) => e.u === 'obelisk' && e.ln === 0);
    if (!left) throw new Error('no obelisk');
    left.hp = 0;
    step(s, TICK);
    s.phase = 'play';
    s.q = [
      { t: 0, u: 'rodeur', n: 3, x: BRIDGES[0] },
      { t: 0, u: 'rodeur', n: 3, x: BRIDGES[1] },
      { t: 0, u: 'colosse', n: 1, x: BRIDGES[0] },
    ];
    step(s, TICK);
    const foes = s.ents.filter((e) => e.side === 'e' && !isTower(e.u));
    expect(foes.filter((e) => e.u === 'rodeur').every((e) => e.ln === 1)).toBe(true);
    expect(foes.filter((e) => e.u === 'rodeur')).toHaveLength(3);
    expect(foes.find((e) => e.u === 'colosse')?.ln).toBe(1);
  });

  it('sends troops up their lane to attack the enemy obelisk', () => {
    const s = startPlay(fight());
    inHand(s, 'golem');
    s.mana = MANA_MAX;
    playCard(s, 0, BRIDGES[0], 20);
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

  it('ignores enemies in the other lane', () => {
    const s = startPlay(fight());
    const lancer = addEntity(s, 'lancier', 'p', LANES[0].max, 20);
    addEntity(s, 'rodeur', 'e', LANES[1].min, 20);
    expect(lancer.ln).toBe(0);
    expect(pickTarget(s, lancer)?.u).not.toBe('rodeur');
  });

  it('keeps every unit inside its lane for a whole fight', () => {
    const s = fight({ seed: 9, floor: 4, deck: deckOf(['lance', 'golem', 'lucio', 'faucon', 'bomb', 'arch']) });
    let n = 0;
    for (let i = 0; i < 150 / TICK && (s.phase === 'play' || s.phase === 'between'); i++) {
      if (i % 90 === 0) {
        s.mana = MANA_MAX;
        playCard(s, i % 4, i % 180 ? 6.5 : 11.5, 18 + (i % 7));
      }
      step(s, TICK);
      for (const e of s.ents) {
        if (UNITS[e.u].spd === 0 || e.ln < 0) continue;
        const lane = LANES[e.ln as 0 | 1];
        expect(e.x).toBeGreaterThanOrEqual(lane.min - 1e-9);
        expect(e.x).toBeLessThanOrEqual(lane.max + 1e-9);
        n++;
      }
    }
    expect(n).toBeGreaterThan(1000);
  });

  it('snaps a troop dropped between the lanes into the nearest lane', () => {
    const s = fight();
    inHand(s, 'golem');
    s.mana = MANA_MAX;
    playCard(s, 0, 8.6, 20);
    const golem = s.ents.find((e) => e.u === 'golem');
    expect(golem?.ln).toBe(0);
    expect(golem?.x).toBeLessThanOrEqual(LANES[0].max);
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

  it('heals towers and troops in range', () => {
    const s = fight();
    const tower = s.ents.find((e) => e.u === 'tower');
    if (!tower) throw new Error('no tower');
    tower.hp = 500;
    inHand(s, 'soin');
    s.mana = MANA_MAX;
    playCard(s, 0, tower.x, tower.y);
    expect(tower.hp).toBe(850);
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

  it('starts with destroyed towers in ruins', () => {
    const s = fight({ towers: [null, 900, 2000] });
    expect(s.ents.filter((e) => e.u === 'tower')).toHaveLength(1);
    expect(s.ruins).toHaveLength(1);
    expect(s.ents.find((e) => e.u === 'king')?.hp).toBe(2000);
  });

  it('applies relics to the fight', () => {
    const s = fight({ relics: ['ample', 'tdmg'] });
    expect(s.mana).toBe(MANA_START + AMPLE_MANA);
    expect(s.ents.find((e) => e.u === 'tower')?.pow).toBeCloseTo(1.3);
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
