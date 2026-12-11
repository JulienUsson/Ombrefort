import { describe, expect, it } from 'vitest';
import { CARDS, MAX_LEVEL, STARTER_DECK } from '../src/data/cards';
import { BOSS_FLOORS, FLOORS, MIN_DECK } from '../src/data/run';
import { UNITS } from '../src/data/units';
import {
  addCard,
  mergeDuplicates,
  rollCards,
  deckCapacity,
  deckCards,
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
  takeItem,
  takeRelic,
  equipItem,
  unequipItem,
  tapDeckCard,
  toggleDeck,
  upgradeCard,
} from '../src/run/run';
import { migrate } from '../src/run/save';
import { STARTER_ITEMS } from '../src/data/items';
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
    expect(run.cards.map((c) => c.key)).toEqual([...STARTER_DECK]);
    expect(run.deck).toHaveLength(4);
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
    expect(run.cards).toHaveLength(5);
    expect(run.cards.at(-1)?.key).toBe(pick);
    expect(run.deck).toHaveLength(5);
    expect(run.screen).toBe('map');
    expect(run.doors).toContain('combat');
  });

  it('can skip a card reward', () => {
    const run = newRun(3);
    winFight(run, enterRoom(run, 0));
    takeCard(run, null);
    expect(run.cards).toHaveLength(4);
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

  it('gives a relic, then an item, then a card after an elite', () => {
    const run = newRun(5);
    run.floor = 3;
    winFight(run, enter(run, 'elite'));
    expect(run.reward?.relics).toHaveLength(3);
    expect(run.reward?.items).toHaveLength(3);
    takeCard(run, run.reward?.cards[0] ?? null);
    takeItem(run, run.reward?.items[0] ?? null);
    expect(run.cards).toHaveLength(4);
    expect(run.items).toEqual([...STARTER_ITEMS]);
    const relic = run.reward?.relics[0] ?? null;
    takeRelic(run, relic);
    expect(run.relics).toEqual([relic]);
    takeCard(run, run.reward?.cards[0] ?? null);
    expect(run.cards).toHaveLength(4);
    const item = run.reward?.items[0] ?? null;
    takeItem(run, item);
    expect(run.items).toEqual([...STARTER_ITEMS, item]);
    expect(run.screen).toBe('reward');
    const fresh = run.reward?.cards.find((k) => !run.cards.some((c) => c.key === k)) ?? null;
    expect(fresh).not.toBeNull();
    takeCard(run, fresh);
    expect(run.cards).toHaveLength(5);
  });

  it('gives no item after a plain fight', () => {
    const run = newRun(7);
    winFight(run, enter(run, 'combat'));
    expect(run.reward?.items).toEqual([]);
  });

  it('equips items on troops, swaps them and gives them back', () => {
    const run = newRun(8);
    const lance = run.cards.find((c) => c.key === 'lance');
    const meteor = run.cards.find((c) => c.key === 'meteor');
    if (!lance || !meteor) throw new Error('starter deck changed');
    expect(equipItem(run, meteor.uid, 'siege')).toBe(false);
    expect(equipItem(run, lance.uid, 'siege')).toBe(true);
    expect(lance.item).toBe('siege');
    expect(run.items).toEqual(['garde']);
    expect(equipItem(run, lance.uid, 'garde')).toBe(true);
    expect(lance.item).toBe('garde');
    expect(run.items).toEqual(['siege']);
    expect(equipItem(run, lance.uid, 'chasse')).toBe(false);
    expect(unequipItem(run, lance.uid)).toBe(true);
    expect(lance.item).toBeUndefined();
    expect(run.items.sort()).toEqual(['garde', 'siege']);
  });

  it('keeps movement items off static troops', () => {
    const run = newRun(9);
    const bal = addCard(run, 'bal');
    run.items.push('chasse');
    expect(equipItem(run, bal.uid, 'garde')).toBe(false);
    expect(equipItem(run, bal.uid, 'chasse')).toBe(true);
  });

  it('returns the item of a removed card and carries items into fights', () => {
    const run = newRun(10);
    const lance = run.cards.find((c) => c.key === 'lance');
    if (!lance) throw new Error('starter deck changed');
    equipItem(run, lance.uid, 'siege');
    const fight = enter(run, 'combat');
    expect(fight?.deck.find((c) => c.uid === lance.uid)?.item).toBe('siege');
    run.screen = 'altar';
    addCard(run, 'golem');
    openPurge(run);
    purgeCard(run, lance.uid);
    expect(run.items.sort()).toEqual(['garde', 'siege']);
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
    const card = run.cards[0];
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
    const extra = addCard(run, 'golem');
    openPurge(run);
    expect(run.screen).toBe('purge');
    purgeCard(run, run.cards[0]?.uid ?? 0);
    expect(run.cards).toHaveLength(MIN_DECK);
    expect(run.deck).toHaveLength(MIN_DECK);
    expect(run.deck).toContain(extra.uid);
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

  it('grows the deck capacity every two floors up to eight', () => {
    const run = newRun(30);
    const caps = [0, 1, 2, 3, 5, 7, 11].map((floor) => {
      run.floor = floor;
      return deckCapacity(run);
    });
    expect(caps).toEqual([4, 5, 5, 6, 7, 8, 8]);
    run.floor = 3;
    run.screen = 'reward';
    expect(deckCapacity(run)).toBe(5);
  });

  it('sends rewards to the reserve once the deck is full and fills new slots later', () => {
    const run = newRun(31);
    const spare = addCard(run, 'golem');
    expect(run.deck).not.toContain(spare.uid);
    run.floor = 1;
    nextFloor(run);
    expect(run.deck).toContain(spare.uid);
    expect(run.deck).toHaveLength(5);
  });

  it('lets the player swap cards between deck and reserve within the limits', () => {
    const run = newRun(32);
    const golem = addCard(run, 'golem');
    const first = run.deck[0] ?? 0;
    expect(toggleDeck(run, golem.uid)).toBe(false);
    expect(toggleDeck(run, first)).toBe(false);
    run.floor = 1;
    expect(toggleDeck(run, golem.uid)).toBe(true);
    expect(toggleDeck(run, first)).toBe(true);
    expect(run.deck).toHaveLength(4);
    expect(run.deck).toContain(golem.uid);
    const fight = enter(run, 'combat');
    expect(fight?.deck.map((c) => c.uid).sort()).toEqual([...run.deck].sort());
    expect(toggleDeck(run, first)).toBe(false);
  });

  it('swaps a reserve card into a full deck in two taps', () => {
    const run = newRun(35);
    const golem = addCard(run, 'golem');
    const out = run.deck[2] ?? 0;
    let pick = tapDeckCard(run, null, golem.uid);
    expect(pick).toBe(golem.uid);
    expect(tapDeckCard(run, pick, golem.uid)).toBeNull();
    pick = tapDeckCard(run, null, out);
    expect(pick).toBe(out);
    pick = tapDeckCard(run, pick, golem.uid);
    expect(pick).toBeNull();
    expect(run.deck).toHaveLength(4);
    expect(run.deck[2]).toBe(golem.uid);
    expect(run.deck).not.toContain(out);
  });

  it('moves cards directly when there is room or spare cards', () => {
    const run = newRun(36);
    run.floor = 4;
    const before = [...run.deck];
    expect(tapDeckCard(run, null, run.deck[0] ?? 0)).toBeNull();
    expect(run.deck).toEqual(before);
    run.floor = 2;
    const golem = addCard(run, 'golem');
    expect(run.deck).toContain(golem.uid);
    expect(tapDeckCard(run, null, golem.uid)).toBeNull();
    expect(run.deck).not.toContain(golem.uid);
  });

  it('only sends the deck into fights', () => {
    const run = newRun(33);
    addCard(run, 'golem');
    const fight = enter(run, 'combat');
    expect(fight?.deck).toEqual(deckCards(run));
    expect(fight?.deck.some((c) => c.key === 'golem')).toBe(false);
  });

  it('migrates version 1 saves', () => {
    const v1 = newRun(34) as unknown as Record<string, unknown>;
    const cards = [...(v1.cards as unknown[]), { uid: 9, key: 'golem', lvl: 2 }];
    const old: Record<string, unknown> = { ...v1, version: 1, deck: cards, floor: 1, screen: 'fight' };
    delete old.cards;
    const save = migrate({ run: old as never, fight: {} as never });
    expect(save?.run.version).toBe(4);
    expect(save?.run.items).toEqual([...STARTER_ITEMS]);
    expect(save?.run.cards).toHaveLength(5);
    expect(save?.run.deck).toHaveLength(4);
    expect(save?.fight).toBeNull();
  });

  it('fuses a card won twice into the copy already owned', () => {
    const run = newRun(40);
    run.floor = 1;
    const first = run.cards.find((c) => c.key === 'lance');
    const twin = addCard(run, 'lance');
    expect(twin).toBe(first);
    expect(twin.lvl).toBe(2);
    expect(run.cards.filter((c) => c.key === 'lance')).toHaveLength(1);
    expect(run.cards).toHaveLength(4);
    expect(addCard(run, 'lance', 3).lvl).toBe(4);
    expect(addCard(run, 'lance', 4).lvl).toBe(MAX_LEVEL);
    expect(addCard(run, 'lance').lvl).toBe(MAX_LEVEL);
  });

  it('never offers a card already at max level', () => {
    const run = newRun(42);
    addCard(run, 'golem', MAX_LEVEL);
    for (let i = 0; i < 60; i++) expect(rollCards(run, 0.6)).not.toContain('golem');
    for (const c of run.cards) c.lvl = MAX_LEVEL;
    for (let i = 0; i < 20; i++) {
      const roll = rollCards(run, 0.6);
      expect(new Set(roll).size).toBe(roll.length);
      expect(roll.some((k) => run.cards.some((c) => c.key === k))).toBe(false);
    }
  });

  it('merges duplicates of older saves, keeping the deck slot and the items', () => {
    const run = newRun(41);
    const inDeck = run.cards.find((c) => c.key === 'lance');
    if (!inDeck) throw new Error('no lancers');
    const reserve = { uid: run.nextUid++, key: 'lance' as const, lvl: 3, item: 'garde' as const };
    run.cards.push(reserve);
    inDeck.item = 'siege';
    run.items = [];
    const save = migrate({ run, fight: null });
    const left = save?.run.cards.filter((c) => c.key === 'lance') ?? [];
    expect(left.map((c) => c.uid)).toEqual([reserve.uid]);
    expect(left[0]?.lvl).toBe(4);
    expect(save?.run.deck).toContain(reserve.uid);
    expect(save?.run.deck).toHaveLength(4);
    expect(left[0]?.item).toBe('garde');
    expect(save?.run.items).toEqual(['siege']);
  });

  it('keeps the minimum collection size when merging', () => {
    const small = newRun(43);
    small.cards = small.cards.slice(0, 3);
    small.cards.push({ ...small.cards[0]!, uid: 99 });
    mergeDuplicates(small);
    expect(small.cards).toHaveLength(4);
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
            for (let i = 0; i < 900 / TICK && (fight.phase === 'play' || fight.phase === 'between'); i++) {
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
          else if (run.reward?.items.length) takeItem(run, run.reward.items[0] ?? null);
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
