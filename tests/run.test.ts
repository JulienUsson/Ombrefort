import { describe, expect, it } from 'vitest';
import { CARDS, MAX_LEVEL, STARTER_DECK } from '../src/data/cards';
import { BOSS_FLOORS, CAMP_FLOORS, DRAFT_ROUNDS, FLOORS, GOLD, MAP, MIN_DECK } from '../src/data/run';
import { LAYOUTS } from '../src/data/layouts';
import { UNITS } from '../src/data/units';
import {
  canEditDeck,
  draftCard,
  newRun,
  addCard,
  copiesFor,
  levelOf,
  mergeDuplicates,
  rollCards,
  deckCapacity,
  deckCards,
  endFight,
  enterRoom,
  isFight,
  nextFloor,
  openForge,
  openPurge,
  pactCost,
  purgeCard,
  layoutFor,
  repairKeep,
  reachable,
  sealPact,
  takeCard,
  takeRelic,
  tapDeckCard,
  toggleDeck,
  upgradeCard,
} from '../src/run/run';
import { migrate } from '../src/run/save';
import type { RoomKind, Run } from '../src/run/types';
import { type State, TICK, canAct, cardOf, isTower, playCard, rand, step } from '../src/sim';
import { startRun } from './helpers';

function winFight(run: Run, fight: State | null): void {
  if (!fight) throw new Error('no fight');
  fight.phase = 'won';
  endFight(run, fight);
}

function enter(run: Run, room: RoomKind): State | null {
  run.screen = 'map';
  run.map[run.floor] = [{ kind: room, x: 0.5, next: [0] }];
  run.pos = -1;
  return enterRoom(run, 0);
}

describe('run', () => {
  it('opens a run with a draft of four picks between two cards', () => {
    const run = newRun(1);
    expect(run.screen).toBe('draft');
    expect(run.cards).toHaveLength(0);
    expect(canEditDeck(run)).toBe(false);
    const kinds: string[][] = [];
    for (let i = 0; i < DRAFT_ROUNDS.length; i++) {
      const offer = run.draft ?? [];
      expect(offer).toHaveLength(2);
      expect(new Set(offer).size).toBe(2);
      expect(offer.some((k) => CARDS[k].rarity === 'common')).toBe(true);
      kinds.push(offer.map((k) => CARDS[k].kind));
      expect(draftCard(run, offer.includes('eclair') ? 'meteor' : 'eclair')).toBe(false);
      expect(draftCard(run, offer[1]!)).toBe(true);
    }
    expect(kinds.slice(0, 3).flat().every((k) => k === 'troop')).toBe(true);
    expect(kinds[3]).toEqual(['spell', 'spell']);
    expect(run.screen).toBe('map');
    expect(run.draft).toBeUndefined();
    expect(run.deck).toHaveLength(4);
    expect(new Set(run.cards.map((c) => c.key)).size).toBe(4);
  });

  it('always offers an air-hitting troop first and never a card already drafted', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const run = newRun(seed);
      for (const k of run.draft ?? []) {
        const c = CARDS[k];
        expect(c.kind === 'troop' && UNITS[c.unit].hitsAir).toBe(true);
      }
      while (run.screen === 'draft') {
        const offer = run.draft ?? [];
        for (const k of offer) expect(run.cards.some((c) => c.key === k)).toBe(false);
        draftCard(run, offer[seed % 2]!);
      }
      const air = deckCards(run).filter((c) => {
        const d = CARDS[c.key];
        return d.kind === 'troop' && UNITS[d.unit].hitsAir;
      });
      expect(air.length).toBeGreaterThan(0);
    }
    expect(JSON.stringify(newRun(7))).toBe(JSON.stringify(newRun(7)));
  });

  it('starts with the four starter cards and a single fight', () => {
    const run = startRun(1);
    expect(run.cards.map((c) => c.key)).toEqual([...STARTER_DECK]);
    expect(run.deck).toHaveLength(4);
    expect(run.floor).toBe(0);
    expect(reachable(run)).toEqual([0, 1, 2]);
    expect(run.map[0]?.every((n) => n.kind === 'combat')).toBe(true);
    expect(run.gold).toBe(GOLD.start);
  });

  it('grows the deck with the card picked after a fight', () => {
    const run = startRun(2);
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
    expect(run.gold).toBeGreaterThanOrEqual(GOLD.start + GOLD.combat[0]);
    expect(reachable(run).length).toBeGreaterThan(0);
  });

  it('can skip a card reward', () => {
    const run = startRun(3);
    winFight(run, enterRoom(run, 0));
    takeCard(run, null);
    expect(run.cards).toHaveLength(4);
    expect(run.screen).toBe('map');
  });

  it('carries keep damage from one floor to the next', () => {
    const run = startRun(4);
    const fight = enterRoom(run, 0);
    if (!fight) throw new Error('no fight');
    const king = fight.ents.find((e) => e.u === 'king');
    if (!king) throw new Error('no keep');
    king.hp = 1234;
    winFight(run, fight);
    expect(run.keep).toBe(1234);
    takeCard(run, null);
    const next = enter(run, 'combat');
    expect(next?.ents.find((e) => e.u === 'king')?.hp).toBe(1234);
    expect(next?.ents.filter((e) => e.side === 'p' && isTower(e.u))).toHaveLength(1);
  });

  it('picks a layout unlocked for the floor, the same one on every retry', () => {
    for (let floor = 1; floor <= FLOORS; floor++) {
      for (let seed = 1; seed <= 20; seed++) {
        const i = layoutFor(seed, floor);
        expect(LAYOUTS[i]?.from).toBeLessThanOrEqual(floor);
        expect(layoutFor(seed, floor)).toBe(i);
      }
    }
    const seen = new Set(Array.from({ length: 60 }, (_, seed) => layoutFor(seed, FLOORS)));
    expect(seen.size).toBeGreaterThan(3);
  });

  it('gives a relic, then a card after an elite', () => {
    const run = startRun(5);
    run.floor = 3;
    winFight(run, enter(run, 'elite'));
    expect(run.reward?.relics).toHaveLength(3);
    takeCard(run, run.reward?.cards[0] ?? null);
    expect(run.cards).toHaveLength(4);
    const relic = run.reward?.relics[0] ?? null;
    takeRelic(run, relic);
    expect(run.relics).toEqual([relic]);
    expect(run.screen).toBe('reward');
    const fresh = run.reward?.cards.find((k) => !run.cards.some((c) => c.key === k)) ?? null;
    expect(fresh).not.toBeNull();
    takeCard(run, fresh);
    expect(run.cards).toHaveLength(5);
  });

  it('never chains two rooms without a fight, so every path holds at least six fights', () => {
    for (let seed = 1; seed <= 200; seed++) {
      const m = newRun(seed).map;
      m.slice(0, -1).forEach((row, f) =>
        row.forEach((n) => {
          for (const j of n.next) expect(isFight(n.kind) || isFight(m[f + 1]![j]!.kind)).toBe(true);
        }),
      );
      let fewest: number[] = m[0]!.map((n) => (isFight(n.kind) ? 1 : 0));
      for (let f = 1; f < m.length; f++) {
        const next = m[f]!.map(() => Infinity);
        m[f - 1]!.forEach((p, i) => p.next.forEach((j) => (next[j] = Math.min(next[j]!, fewest[i]! + (isFight(m[f]![j]!.kind) ? 1 : 0)))));
        fewest = next;
      }
      expect(Math.min(...fewest)).toBeGreaterThanOrEqual(6);
    }
  });

  it('builds a map where every room is reachable, bosses close each act and paths never cross', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const map = startRun(seed).map;
      expect(map).toHaveLength(FLOORS);
      map.forEach((row, f) => {
        const floor = f + 1;
        if (BOSS_FLOORS.includes(floor)) expect(row.map((n) => n.kind)).toEqual(['boss']);
        if (floor === 1) expect(row.every((n) => n.kind === 'combat')).toBe(true);
        if (CAMP_FLOORS.includes(floor)) expect(row.every((n) => n.kind === 'camp' || n.kind === 'shop')).toBe(true);
        if (floor < MAP.eliteFrom) expect(row.some((n) => n.kind === 'elite')).toBe(false);
        if (f < map.length - 1) for (const n of row) expect(n.next.length).toBeGreaterThan(0);
        if (f > 0) {
          const into = new Set(map[f - 1]!.flatMap((n) => n.next));
          expect(into.size).toBe(row.length);
          map[f - 1]!.forEach((n, i) => {
            if (i > 0) expect(Math.min(...n.next)).toBeGreaterThanOrEqual(Math.max(...map[f - 1]![i - 1]!.next));
          });
        }
      });
    }
  });

  it('only lets the player move along the paths of the map', () => {
    const run = startRun(66);
    enterRoom(run, 1);
    run.screen = 'map';
    const open = reachable(run);
    expect(open).toEqual(run.map[0]![1]!.next);
    const closed = run.map[1]!.findIndex((_, i) => !open.includes(i));
    if (closed >= 0) expect(enterRoom(run, closed)).toBeNull();
    expect(run.trail).toEqual([1]);
  });

  it('repairs the keep at the campfire', () => {
    const run = startRun(7);
    run.keep = 1000;
    enter(run, 'camp');
    expect(run.screen).toBe('camp');
    repairKeep(run);
    expect(run.keep).toBe(1000 + UNITS.king.hp / 2);
    expect(run.screen).toBe('map');
    run.keep = UNITS.king.hp - 10;
    run.screen = 'camp';
    repairKeep(run);
    expect(run.keep).toBe(UNITS.king.hp);
  });

  it('gives two copies at the forge, up to the max level', () => {
    const run = startRun(8);
    const card = run.cards[0];
    if (!card) throw new Error('no card');
    const levels: number[] = [];
    for (let i = 0; i < 5; i++) {
      enter(run, 'camp');
      openForge(run);
      expect(run.screen).toBe('forge');
      upgradeCard(run, card.uid);
      levels.push(card.lvl);
    }
    expect(levels).toEqual([2, 3, 4, 4, MAX_LEVEL]);
    expect(card.n).toBe(copiesFor(MAX_LEVEL));
    enter(run, 'camp');
    openForge(run);
    upgradeCard(run, card.uid);
    expect(card.lvl).toBe(MAX_LEVEL);
  });

  it('only removes cards above the minimum deck size', () => {
    const run = startRun(9);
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
    const run = startRun(10);
    enter(run, 'altar');
    sealPact(run);
    expect(run.keep).toBe(UNITS.king.hp - pactCost());
    expect(run.screen).toBe('reward');
    takeRelic(run, run.reward?.relics[0] ?? null);
    expect(run.relics).toHaveLength(1);
    expect(run.screen).toBe('map');
    run.keep = pactCost();
    enter(run, 'altar');
    sealPact(run);
    expect(run.screen).toBe('altar');
  });

  it('wins the run after the last boss and loses it with the keep', () => {
    const run = startRun(11);
    run.floor = FLOORS - 1;
    winFight(run, enter(run, 'boss'));
    expect(run.screen).toBe('victory');
    const lost = startRun(12);
    const fight = enterRoom(lost, 0);
    if (!fight) throw new Error('no fight');
    fight.phase = 'over';
    endFight(lost, fight);
    expect(lost.screen).toBe('over');
  });

  it('grows the deck capacity every two floors up to eight', () => {
    const run = startRun(30);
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
    const run = startRun(31);
    const spare = addCard(run, 'golem');
    expect(run.deck).not.toContain(spare.uid);
    run.floor = 1;
    nextFloor(run);
    expect(run.deck).toContain(spare.uid);
    expect(run.deck).toHaveLength(5);
  });

  it('lets the player swap cards between deck and reserve within the limits', () => {
    const run = startRun(32);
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
    const run = startRun(35);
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
    const run = startRun(36);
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
    const run = startRun(33);
    addCard(run, 'golem');
    const fight = enter(run, 'combat');
    expect(fight?.deck).toEqual(deckCards(run));
    expect(fight?.deck.some((c) => c.key === 'golem')).toBe(false);
  });

  it('migrates version 1 saves', () => {
    const v1 = startRun(34) as unknown as Record<string, unknown>;
    const cards = [...(v1.cards as unknown[]), { uid: 9, key: 'golem', lvl: 2 }];
    const old: Record<string, unknown> = { ...v1, version: 1, deck: cards, floor: 1, screen: 'fight' };
    delete old.cards;
    const save = migrate({ run: old as never, fight: {} as never });
    expect(save?.run.version).toBe(12);
    expect(save?.run.cards).toHaveLength(5);
    expect(save?.run.deck).toHaveLength(4);
    expect(save?.fight).toBeNull();
  });

  it('turns older saves into one keep, without items, and restarts their fight', () => {
    const run = startRun(35) as unknown as Record<string, unknown>;
    const cards = (run.cards as Record<string, unknown>[]).map((c, i) => (i === 0 ? { ...c, item: 'siege' } : c));
    const fight = { phase: 'play' } as never;
    const save = migrate({ run: { ...run, version: 4, towers: [null, 800, 1500], cards, items: ['garde'], reward: { relics: [], items: ['chasse'], cards: ['golem'] } }, fight });
    expect(save?.run.version).toBe(12);
    expect(save?.run).not.toHaveProperty('items');
    expect(save?.run.cards.some((c) => 'item' in c)).toBe(false);
    expect(save?.run.reward).toEqual({ relics: [], cards: ['golem'] });
    expect(save?.fight).toBeNull();
    expect(save?.run.keep).toBe(1500);
    expect(save?.run).not.toHaveProperty('towers');
  });

  it('fuses a card won twice into the copy already owned', () => {
    const run = startRun(40);
    run.floor = 1;
    const first = run.cards.find((c) => c.key === 'lance');
    const twin = addCard(run, 'lance');
    expect(twin).toBe(first);
    expect(twin.lvl).toBe(2);
    expect(run.cards.filter((c) => c.key === 'lance')).toHaveLength(1);
    expect(run.cards).toHaveLength(4);
    const levels = [twin.lvl];
    for (let n = 3; n <= 12; n++) levels.push(addCard(run, 'lance').lvl);
    expect(levels).toEqual([2, 2, 3, 3, 3, 4, 4, 4, 4, 5, 5]);
    expect(twin.n).toBe(copiesFor(MAX_LEVEL));
  });

  it('needs 2, 4, 7 and 11 copies for levels 2 to 5', () => {
    expect([1, 2, 3, 4, 5].map(copiesFor)).toEqual([1, 2, 4, 7, 11]);
    expect([1, 2, 3, 4, 6, 7, 10, 11, 20].map(levelOf)).toEqual([1, 2, 2, 3, 3, 4, 4, 5, 5]);
  });

  it('never offers a card already at max level', () => {
    const run = startRun(42);
    addCard(run, 'golem', MAX_LEVEL);
    for (let i = 0; i < 60; i++) expect(rollCards(run, 0.6)).not.toContain('golem');
    for (const c of run.cards) c.lvl = MAX_LEVEL;
    for (let i = 0; i < 20; i++) {
      const roll = rollCards(run, 0.6);
      expect(new Set(roll).size).toBe(roll.length);
      expect(roll.some((k) => run.cards.some((c) => c.key === k))).toBe(false);
    }
  });

  it('merges duplicates of older saves, keeping the deck slot', () => {
    const run = startRun(41);
    const reserve = { uid: run.nextUid++, key: 'lance' as const, lvl: 3 };
    run.cards.push(reserve);
    const save = migrate({ run, fight: null });
    const left = save?.run.cards.filter((c) => c.key === 'lance') ?? [];
    expect(left.map((c) => c.uid)).toEqual([reserve.uid]);
    expect(left[0]?.lvl).toBe(3);
    expect(left[0]?.n).toBe(5);
    expect(save?.run.deck).toContain(reserve.uid);
    expect(save?.run.deck).toHaveLength(4);
  });

  it('keeps the minimum collection size when merging', () => {
    const small = startRun(43);
    small.cards = small.cards.slice(0, 3);
    small.cards.push({ ...small.cards[0]!, uid: 99 });
    mergeDuplicates(small);
    expect(small.cards).toHaveLength(4);
  });

  it('saves as plain JSON', () => {
    const run = startRun(13);
    const fight = enterRoom(run, 0);
    const data = { run, fight };
    expect(JSON.parse(JSON.stringify(data))).toEqual(data);
  });

  it('plays a whole run with a simple bot without getting stuck', () => {
    for (const seed of [21, 22, 23]) {
      const run = startRun(seed);
      for (let guard = 0; guard < 200 && run.screen !== 'over' && run.screen !== 'victory'; guard++) {
        if (run.screen === 'map') {
          const fight = enterRoom(run, reachable(run)[0] ?? 0);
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
          else takeCard(run, run.reward?.cards[0] ?? null);
        } else if (run.screen === 'camp') {
          repairKeep(run);
        } else {
          nextFloor(run);
        }
      }
      expect(['over', 'victory']).toContain(run.screen);
      expect(run.floor).toBeGreaterThanOrEqual(1);
    }
  });
});
