import { describe, expect, it } from 'vitest';
import { CARDS, MAX_LEVEL, STARTER_DECK } from '../src/data/cards';
import { BOSS_FLOORS, FLOORS, MIN_DECK } from '../src/data/run';
import { UNITS } from '../src/data/units';
import {
  endFight,
  enterRoom,
  newRun,
  nextFloor,
  openForge,
  openPurge,
  pactCost,
  purgeCard,
  repairTowers,
  rollDoors,
  sealPact,
  takeCard,
  takeRelic,
  upgradeCard,
} from '../src/run/run';
import type { Run } from '../src/run/types';
import { type State, TICK, canAct, cardOf, playCard, rand, step } from '../src/sim';

function winFight(run: Run, fight: State | null): void {
  if (!fight) throw new Error('no fight');
  fight.phase = 'won';
  endFight(run, fight);
}

function enter(run: Run, room: Run['doors'][number]): State | null {
  run.screen = 'map';
  run.doors = [room];
  return enterRoom(run, 0);
}

describe('run', () => {
  it('starts with the four starter cards and a single fight', () => {
    const run = newRun(1);
    expect(run.deck.map((c) => c.key)).toEqual([...STARTER_DECK]);
    expect(run.floor).toBe(0);
    expect(run.doors).toEqual(['combat']);
  });

  it('grows the deck with the card picked after a fight', () => {
    const run = newRun(2);
    const fight = enterRoom(run, 0);
    expect(fight?.floor).toBe(1);
    winFight(run, fight);
    expect(run.screen).toBe('reward');
    expect(run.reward?.relics).toEqual([]);
    expect(run.reward?.cards).toHaveLength(3);
    const pick = run.reward?.cards[0];
    if (!pick) throw new Error('no card');
    takeCard(run, pick);
    expect(run.deck).toHaveLength(5);
    expect(run.deck.at(-1)?.key).toBe(pick);
    expect(run.screen).toBe('map');
    expect(run.doors).toContain('combat');
  });

  it('can skip a card reward', () => {
    const run = newRun(3);
    winFight(run, enterRoom(run, 0));
    takeCard(run, null);
    expect(run.deck).toHaveLength(4);
    expect(run.screen).toBe('map');
  });

  it('carries tower damage from one floor to the next', () => {
    const run = newRun(4);
    const fight = enterRoom(run, 0);
    if (!fight) throw new Error('no fight');
    const left = fight.ents.find((e) => e.u === 'tower');
    if (!left) throw new Error('no tower');
    left.hp = 0;
    step(fight, TICK);
    winFight(run, fight);
    expect(run.towers[0]).toBeNull();
    expect(run.towers[1]).toBe(UNITS.tower.hp);
    takeCard(run, null);
    const next = enter(run, 'combat');
    expect(next?.ents.filter((e) => e.u === 'tower')).toHaveLength(1);
  });

  it('gives a relic choice before the card after an elite', () => {
    const run = newRun(5);
    run.floor = 3;
    winFight(run, enter(run, 'elite'));
    expect(run.reward?.relics).toHaveLength(3);
    takeCard(run, run.reward?.cards[0] ?? null);
    expect(run.deck).toHaveLength(4);
    const relic = run.reward?.relics[0] ?? null;
    takeRelic(run, relic);
    expect(run.relics).toEqual([relic]);
    expect(run.screen).toBe('reward');
    takeCard(run, run.reward?.cards[0] ?? null);
    expect(run.deck).toHaveLength(5);
  });

  it('builds doors that always include a fight and follow the unlock floors', () => {
    const run = newRun(6);
    for (let floor = 1; floor <= FLOORS; floor++) {
      for (let i = 0; i < 20; i++) {
        const doors = rollDoors(run, floor);
        if (BOSS_FLOORS.includes(floor)) {
          expect(doors).toEqual(['boss']);
          continue;
        }
        expect(doors).toContain('combat');
        expect(new Set(doors).size).toBe(doors.length);
        if (floor < 3) expect(doors).not.toContain('elite');
        if (floor < 2) expect(doors).toEqual(['combat']);
      }
    }
  });

  it('repairs towers and rebuilds destroyed ones at the campfire', () => {
    const run = newRun(7);
    run.towers = [null, 1600, 1000];
    enter(run, 'camp');
    expect(run.screen).toBe('camp');
    repairTowers(run);
    expect(run.towers).toEqual([UNITS.tower.hp / 2, UNITS.tower.hp, 1000 + UNITS.king.hp / 2]);
    expect(run.screen).toBe('map');
  });

  it('upgrades a card at the forge up to the max level', () => {
    const run = newRun(8);
    const card = run.deck[0];
    if (!card) throw new Error('no card');
    for (let lvl = 1; lvl < MAX_LEVEL; lvl++) {
      enter(run, 'camp');
      openForge(run);
      expect(run.screen).toBe('forge');
      upgradeCard(run, card.uid);
    }
    expect(card.lvl).toBe(MAX_LEVEL);
    enter(run, 'camp');
    openForge(run);
    upgradeCard(run, card.uid);
    expect(card.lvl).toBe(MAX_LEVEL);
  });

  it('only removes cards above the minimum deck size', () => {
    const run = newRun(9);
    enter(run, 'altar');
    openPurge(run);
    expect(run.screen).toBe('altar');
    run.deck.push({ uid: 99, key: 'golem', lvl: 1 });
    openPurge(run);
    expect(run.screen).toBe('purge');
    purgeCard(run, 99);
    expect(run.deck).toHaveLength(MIN_DECK);
    expect(run.screen).toBe('map');
  });

  it('trades keep health for a relic with a pact', () => {
    const run = newRun(10);
    enter(run, 'altar');
    sealPact(run);
    expect(run.towers[2]).toBe(UNITS.king.hp - pactCost());
    expect(run.screen).toBe('reward');
    takeRelic(run, run.reward?.relics[0] ?? null);
    expect(run.relics).toHaveLength(1);
    expect(run.screen).toBe('map');
    run.towers = [run.towers[0], run.towers[1], pactCost()];
    enter(run, 'altar');
    sealPact(run);
    expect(run.screen).toBe('altar');
  });

  it('wins the run after the last boss and loses it with the keep', () => {
    const run = newRun(11);
    run.floor = FLOORS - 1;
    winFight(run, enter(run, 'boss'));
    expect(run.screen).toBe('victory');
    const lost = newRun(12);
    const fight = enterRoom(lost, 0);
    if (!fight) throw new Error('no fight');
    fight.phase = 'over';
    endFight(lost, fight);
    expect(lost.screen).toBe('over');
  });

  it('saves as plain JSON', () => {
    const run = newRun(13);
    const fight = enterRoom(run, 0);
    const data = { run, fight };
    expect(JSON.parse(JSON.stringify(data))).toEqual(data);
  });

  it('plays a whole run with a simple bot without getting stuck', () => {
    for (const seed of [21, 22, 23]) {
      const run = newRun(seed);
      for (let guard = 0; guard < 200 && run.screen !== 'over' && run.screen !== 'victory'; guard++) {
        if (run.screen === 'map') {
          const fight = enterRoom(run, 0);
          if (fight) {
            for (let i = 0; i < 300 / TICK && (fight.phase === 'play' || fight.phase === 'between'); i++) {
              step(fight, TICK);
              if (i % 30 || !canAct(fight)) continue;
              const slot = Math.floor(rand(fight) * fight.hand.length);
              const uid = fight.hand[slot];
              const card = uid === undefined ? undefined : cardOf(fight, uid);
              if (card && fight.mana >= CARDS[card.key].cost) playCard(fight, slot, 3 + rand(fight) * 12, 18 + rand(fight) * 6);
            }
            expect(['won', 'over']).toContain(fight.phase);
            endFight(run, fight);
          }
        } else if (run.screen === 'reward') {
          if (run.reward?.relics.length) takeRelic(run, run.reward.relics[0] ?? null);
          else takeCard(run, run.reward?.cards[0] ?? null);
        } else if (run.screen === 'camp') {
          repairTowers(run);
        } else {
          nextFloor(run);
        }
      }
      expect(['over', 'victory']).toContain(run.screen);
      expect(run.floor).toBeGreaterThanOrEqual(1);
    }
  });
});
