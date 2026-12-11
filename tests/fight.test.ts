import { describe, expect, it } from 'vitest';
import { AMPLE_MANA, BRIDGES, DEPLOY_MIN_Y, MANA_MAX, MANA_START, RIVER_BOTTOM, RIVER_TOP, WAVE_PAUSE } from '../src/data/arena';
import { STARTER_DECK } from '../src/data/cards';
import { UNITS } from '../src/data/units';
import { TICK, addEntity, advance, playCard, step } from '../src/sim';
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

  it('splits a floor into three waves with a pause between them', () => {
    const s = fight();
    expect(s.wave).toBe(1);
    expect(s.waveCount).toBe(3);
    expect(s.waves).toHaveLength(2);
    advance(s, 6);
    expect(s.phase).toBe('play');
    s.q = [];
    s.ents = s.ents.filter((e) => e.side === 'p');
    step(s, TICK);
    expect(s.phase).toBe('between');
    expect(s.wave).toBe(2);
    expect(s.bt).toBe(WAVE_PAUSE);
    advance(s, WAVE_PAUSE + 0.1);
    expect(s.phase).toBe('play');
    s.waves = [];
    s.q = [];
    s.ents = s.ents.filter((e) => e.side === 'p');
    step(s, TICK);
    expect(s.phase).toBe('won');
  });

  it('makes later waves bigger', () => {
    const s = fight({ floor: 5 });
    const size = (q: { n: number }[]) => q.reduce((t, g) => t + g.n, 0);
    const third = s.waves[1] ?? [];
    expect(size(third)).toBeGreaterThan(size(s.q));
  });

  it('needs cards to hold the first floor: the towers alone fall behind', () => {
    let lost = 0;
    for (let seed = 1; seed <= 10; seed++) {
      const s = fight({ seed });
      runUntilDone(s);
      const hp = s.ents.filter((e) => e.u === 'tower' || e.u === 'king').reduce((t, e) => t + e.hp, 0);
      if (s.phase === 'over' || hp < 2 * UNITS.tower.hp + UNITS.king.hp) lost++;
    }
    expect(lost).toBe(10);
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
