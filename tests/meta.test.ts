import { describe, expect, it } from 'vitest';
import { CARD_IDS, RELIC_IDS } from '../src/data/cards';
import { ASC_FX, MAX_ASCENSION, SHARDS, STARTER_CARDS, STARTER_RELICS, UNLOCKS } from '../src/data/meta';
import { FLOORS, GOLD, MAP, SHOP } from '../src/data/run';
import { UNITS } from '../src/data/units';
import { cardsAt, claimRun, newProfile, nextUnlock, readProfile, relicsAt, shardsFor } from '../src/run/meta';
import { cardPrice, relicPrice } from '../src/run/rooms';
import { draftCard, endFight, newRun, purgePrice, repairKeep, rollCards, rollRelics, rollShop, startFight } from '../src/run/run';
import { migrate } from '../src/run/save';
import type { Run } from '../src/run/types';
import { TICK, addEntity, step } from '../src/sim';
import { fight } from './helpers';

const finished = (run: Run, floor: number, won: boolean): Run => {
  run.floor = floor;
  run.screen = won ? 'victory' : 'over';
  return run;
};

describe('unlocks', () => {
  it('starts with a subset of cards and relics and unlocks the rest in order', () => {
    expect(cardsAt(0)).toEqual(CARD_IDS.filter((k) => STARTER_CARDS.includes(k)));
    expect(relicsAt(0)).toEqual(RELIC_IDS.filter((k) => STARTER_RELICS.includes(k)));
    expect(cardsAt(Infinity)).toEqual(CARD_IDS);
    expect(relicsAt(Infinity)).toEqual(RELIC_IDS);
    const ats = UNLOCKS.map((u) => u.at);
    expect([...ats].sort((a, b) => a - b)).toEqual(ats);
    const all = new Set([...STARTER_CARDS, ...STARTER_RELICS, ...UNLOCKS.map((u) => ('card' in u ? u.card : u.relic))]);
    expect(all.size).toBe(CARD_IDS.length + RELIC_IDS.length);
    expect(nextUnlock(0)).toEqual(UNLOCKS[0]);
    expect(nextUnlock(Infinity)).toBeNull();
  });

  it('never offers locked cards or relics during a run', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const run = newRun(seed, { unlock: 0 });
      while (run.screen === 'draft') {
        for (const k of run.draft ?? []) expect(STARTER_CARDS).toContain(k);
        draftCard(run, run.draft![0]!);
      }
      for (const k of rollCards(run, 0.5)) expect(STARTER_CARDS).toContain(k);
      for (const r of rollRelics(run)) expect(STARTER_RELICS).toContain(r);
      const shop = rollShop(run)!;
      for (const k of shop.cards) expect(STARTER_CARDS).toContain(k);
      for (const r of shop.relics) expect(STARTER_RELICS).toContain(r);
    }
  });

  it('opens unlocked cards to the run that started with enough shards', () => {
    const run = newRun(3, { unlock: UNLOCKS[0]!.at });
    const seen = new Set<string>();
    for (let i = 0; i < 200; i++) for (const k of rollCards(run, 0.5)) seen.add(k);
    expect(seen.has('sape')).toBe(true);
    expect(seen.has('necro')).toBe(false);
  });

  it('keeps every card and relic open for runs saved before unlocks existed', () => {
    const run = newRun(4);
    expect(run.unlock).toBeUndefined();
    const seen = new Set<string>();
    for (let i = 0; i < 300; i++) for (const k of rollCards(run, 0.5)) seen.add(k);
    expect(seen.size).toBe(CARD_IDS.length);
  });
});

describe('shards', () => {
  it('pays shards for floors cleared and a bonus for a victory', () => {
    expect(shardsFor(finished(newRun(1), 5, false))).toBe(4 * SHARDS.perFloor);
    expect(shardsFor(finished(newRun(1), FLOORS, true))).toBe(FLOORS * SHARDS.perFloor + SHARDS.win);
    expect(shardsFor(finished(newRun(1, { asc: 5 }), 5, false))).toBe(Math.round(4 * SHARDS.perFloor * (1 + 5 * SHARDS.perAscension)));
  });

  it('claims a run: adds shards, lists new unlocks and counts runs', () => {
    const p = { ...newProfile(), shards: UNLOCKS[0]!.at - 5 };
    const c = claimRun(p, finished(newRun(1), 3, false));
    expect(c.gained).toBe(2 * SHARDS.perFloor);
    expect(c.profile.shards).toBe(p.shards + c.gained);
    expect(c.unlocked).toEqual([UNLOCKS[0]]);
    expect(c.profile.runs).toBe(1);
    expect(c.profile.wins).toBe(0);
    expect(c.ascended).toBe(false);
  });

  it('opens the next ascension after a victory at the highest level, up to the cap', () => {
    const won = claimRun(newProfile(), finished(newRun(1), FLOORS, true));
    expect(won.ascended).toBe(true);
    expect(won.profile.ascension).toBe(1);
    expect(won.profile.wins).toBe(1);
    const lower = claimRun({ ...newProfile(), ascension: 4 }, finished(newRun(1, { asc: 1 }), FLOORS, true));
    expect(lower.ascended).toBe(false);
    expect(lower.profile.ascension).toBe(4);
    const cap = claimRun({ ...newProfile(), ascension: MAX_ASCENSION }, finished(newRun(1, { asc: MAX_ASCENSION }), FLOORS, true));
    expect(cap.profile.ascension).toBe(MAX_ASCENSION);
  });

  it('reads a damaged profile safely', () => {
    expect(readProfile(null)).toEqual(newProfile());
    expect(readProfile({ shards: 'x', ascension: 99, runs: -3, wins: 2.7 })).toEqual({ version: 1, shards: 0, ascension: MAX_ASCENSION, runs: 0, wins: 2 });
  });
});

describe('ascension', () => {
  it('toughens the shadows from level 1 and makes them hit harder from level 5', () => {
    const base = addEntity(fight(), 'rodeur', 'e', 5, 5);
    const a1 = addEntity(fight({ asc: 1 }), 'rodeur', 'e', 5, 5);
    const a5 = addEntity(fight({ asc: 5 }), 'rodeur', 'e', 5, 5);
    expect(a1.max).toBe(Math.round(base.max * ASC_FX.enemyHp));
    expect(a1.pow).toBe(base.pow);
    expect(a5.pow).toBeCloseTo(base.pow * ASC_FX.enemyDmg);
  });

  it('carries the level from the run into its fights', () => {
    const run = newRun(2, { asc: 7 });
    run.floor = 1;
    expect(startFight(run, 'combat').asc).toBe(7);
  });

  it('cuts gold from level 2', () => {
    const gold = (asc: number) => {
      const run = newRun(9, { asc });
      run.screen = 'fight';
      run.floor = 1;
      const f = startFight(run, 'combat');
      f.phase = 'won';
      const before = run.gold;
      endFight(run, f);
      return run.gold - before;
    };
    expect(gold(2)).toBe(Math.round(gold(0) * ASC_FX.gold));
    expect(gold(0)).toBeGreaterThanOrEqual(GOLD.combat[0]);
  });

  it('starts the keep damaged from level 3 and halves the campfire from level 7', () => {
    expect(newRun(1, { asc: 2 }).keep).toBe(UNITS.king.hp);
    expect(newRun(1, { asc: 3 }).keep).toBe(Math.round(UNITS.king.hp * ASC_FX.keepStart));
    const heal = (asc: number) => {
      const run = newRun(1, { asc });
      run.keep = 1000;
      run.screen = 'camp';
      repairKeep(run);
      return run.keep - 1000;
    };
    expect(heal(7)).toBeCloseTo(heal(6) * ASC_FX.camp, 0);
  });

  it('puts more elites on the map from level 4', () => {
    const count = (asc: number) => {
      let n = 0;
      for (let seed = 1; seed <= 40; seed++) n += newRun(seed, { asc }).map.flat().filter((m) => m.kind === 'elite').length;
      return n;
    };
    expect(count(4)).toBeGreaterThan(count(0) * 1.3);
    expect(MAP.eliteFrom).toBeGreaterThan(1);
  });

  it('raises shop prices from level 6', () => {
    const run = newRun(1, { asc: 6 });
    expect(cardPrice(run, 'lance')).toBe(Math.round(SHOP.common * ASC_FX.prices));
    expect(relicPrice(run)).toBe(Math.round(SHOP.relic * ASC_FX.prices));
    expect(purgePrice(run)).toBe(Math.round(SHOP.purge * ASC_FX.prices));
    expect(cardPrice(newRun(1, { asc: 5 }), 'lance')).toBe(SHOP.common);
  });

  it('fills the waves more from level 8 and slows mana from level 9', () => {
    const budget = (asc: number) => {
      let n = 0;
      for (let seed = 1; seed <= 10; seed++) n += fight({ seed, asc, floor: 6 }).waves.flat().reduce((a, g) => a + g.n, 0);
      return n;
    };
    expect(budget(8)).toBeGreaterThan(budget(7));
    const mana = (asc: number) => {
      const s = fight({ asc });
      s.phase = 'play';
      s.q = [];
      s.mana = 0;
      for (let i = 0; i < 60; i++) step(s, TICK);
      return s.mana;
    };
    expect(mana(9)).toBeCloseTo(mana(8) * ASC_FX.regen, 3);
  });

  it('sends two Colossi to the floor 5 Guardian at level 10', () => {
    const bosses = (asc: number) => fight({ asc, floor: 5, kind: 'boss' }).waves.flat().filter((g) => g.u === 'colosse').length;
    expect(bosses(9)).toBe(1);
    expect(bosses(10)).toBe(2);
  });

  it('migrates a version 11 save to version 12 without unlock limits', () => {
    const run = newRun(5) as unknown as Record<string, unknown>;
    run.version = 11;
    const save = migrate({ run, fight: null });
    expect(save?.run.version).toBe(12);
    expect(save?.run.unlock).toBeUndefined();
    expect(save?.run.asc).toBeUndefined();
  });
});
