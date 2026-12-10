import { describe, expect, it } from 'vitest';
import { BRIDGES, DEPLOY_MIN_Y, LAST_WAVE, MANA_MAX, RIVER_BOTTOM, RIVER_TOP } from '../src/data/arena';
import { CARDS } from '../src/data/cards';
import {
  TICK,
  addEntity,
  advance,
  applyBoon,
  createState,
  makeWave,
  newGame,
  playCard,
  startWave,
  step,
  type CardId,
  type State,
} from '../src/sim';

function runWave(s: State, maxSeconds = 120): void {
  for (let i = 0; i < maxSeconds / TICK && s.phase === 'play'; i++) step(s, TICK);
}

function giveCard(s: State, key: CardId, slot = 0): void {
  s.hand[slot] = key;
}

describe('simulation', () => {
  it('is deterministic for a given seed and inputs', () => {
    const a = newGame(42);
    const b = newGame(42);
    for (const s of [a, b]) {
      advance(s, 6);
      playCard(s, 0, 9, 20);
      advance(s, 20);
    }
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
  });

  it('starts with three towers, a hand of four and the first wave queued', () => {
    const s = newGame(1);
    expect(s.ents.filter((e) => e.u === 'tower')).toHaveLength(2);
    expect(s.ents.filter((e) => e.u === 'king')).toHaveLength(1);
    expect(s.hand).toHaveLength(4);
    expect(new Set([...s.hand, ...s.cyc]).size).toBe(Object.keys(CARDS).length);
    expect(s.nextQ?.length).toBeGreaterThan(0);
  });

  it.each([1, 2, 3, 4, 5, 6, 7, 8, 9, 10])('lets the towers alone hold the first wave (seed %i)', (seed) => {
    const s = newGame(seed);
    advance(s, 6);
    expect(s.phase).toBe('play');
    runWave(s);
    expect(s.phase).toBe('between');
    expect(s.wave).toBe(1);
    expect(s.kills).toBeGreaterThan(0);
  });

  it('spends mana, cycles the hand and refuses cards it cannot pay', () => {
    const s = newGame(3);
    giveCard(s, 'golem');
    s.mana = 6;
    expect(playCard(s, 0, 9, 22)).toBe(true);
    expect(s.mana).toBeCloseTo(1);
    expect(s.cyc.at(-1)).toBe('golem');
    expect(s.hand[0]).not.toBe('golem');
    giveCard(s, 'golem', 1);
    expect(playCard(s, 1, 9, 22)).toBe(false);
    expect(s.mana).toBeCloseTo(1);
  });

  it('keeps troops on the player side of the river', () => {
    const s = newGame(5);
    giveCard(s, 'golem');
    s.mana = MANA_MAX;
    playCard(s, 0, 9, 3);
    const golem = s.ents.find((e) => e.u === 'golem');
    expect(golem?.y).toBeGreaterThanOrEqual(DEPLOY_MIN_Y);
  });

  it('makes ground enemies cross the river on a bridge only', () => {
    const s = newGame(9);
    s.phase = 'play';
    s.wave = 1;
    s.q = [];
    addEntity(s, 'rodeur', 'e', 9, 2);
    addEntity(s, 'brute', 'e', 1, 2);
    for (let i = 0; i < 40 / TICK; i++) {
      step(s, TICK);
      for (const e of s.ents) {
        if (e.side !== 'e' || e.y <= RIVER_TOP || e.y >= RIVER_BOTTOM) continue;
        const d = Math.min(...BRIDGES.map((b) => Math.abs(e.x - b)));
        expect(d).toBeLessThanOrEqual(1.1);
      }
      if (s.phase !== 'play') break;
    }
  });

  it('freezes enemies caught in a frost spell', () => {
    const s = newGame(11);
    s.phase = 'play';
    s.wave = 1;
    s.q = [];
    const e = addEntity(s, 'brute', 'e', 9, 8);
    giveCard(s, 'gel');
    s.mana = MANA_MAX;
    playCard(s, 0, 9, 8);
    const y = e.y;
    advance(s, 2);
    expect(e.y).toBeCloseTo(y);
    expect(e.hp).toBeLessThan(e.max);
  });

  it('offers three boons every third wave and applies the chosen one', () => {
    const s = newGame(13);
    s.wave = 2;
    startWave(s);
    s.q = [];
    step(s, TICK);
    expect(s.phase).toBe('boon');
    expect(s.offer).toHaveLength(3);
    const k = s.offer.includes('tdmg') ? 'tdmg' : s.offer[0];
    if (!k) throw new Error('no boon');
    applyBoon(s, k);
    expect(s.phase).toBe('between');
    expect(s.taken).toEqual([k]);
  });

  it('offers to rebuild a destroyed tower', () => {
    const s = newGame(17);
    s.ents = s.ents.filter((e) => !(e.u === 'tower' && e.x === BRIDGES[0]));
    s.wave = 2;
    startWave(s);
    s.q = [];
    step(s, TICK);
    expect(s.offer).toContain('rebuild');
    applyBoon(s, 'rebuild');
    expect(s.ents.filter((e) => e.u === 'tower')).toHaveLength(2);
  });

  it('ends the game when the king tower falls', () => {
    const s = newGame(19);
    const king = s.ents.find((e) => e.u === 'king');
    if (!king) throw new Error('no king');
    king.hp = 0;
    step(s, TICK);
    expect(s.phase).toBe('over');
  });

  it('wins after the last wave', () => {
    const s = newGame(23);
    s.wave = LAST_WAVE - 1;
    startWave(s);
    s.q = [];
    step(s, TICK);
    expect(s.phase).toBe('win');
  });

  it('schedules a boss on waves 5, 10 and two on the last one', () => {
    const s = createState(29);
    const bosses = (w: number) => makeWave(s, w).filter((g) => g.u === 'colosse').length;
    expect(bosses(4)).toBe(0);
    expect(bosses(5)).toBe(1);
    expect(bosses(10)).toBe(1);
    expect(bosses(LAST_WAVE)).toBe(2);
  });
});
