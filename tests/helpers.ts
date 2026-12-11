import { STARTER_DECK } from '../src/data/cards';
import { UNITS } from '../src/data/units';
import { type CardId, type CardInst, type FightSetup, type State, TICK, createFight, step } from '../src/sim';

export const deckOf = (keys: readonly CardId[], lvl = 1): CardInst[] => keys.map((key, i) => ({ uid: i + 1, key, lvl }));

export function fight(over: Partial<FightSetup> = {}): State {
  return createFight({
    seed: 1,
    floor: 1,
    kind: 'combat',
    deck: deckOf(STARTER_DECK),
    relics: [],
    towers: [UNITS.tower.hp, UNITS.tower.hp, UNITS.king.hp],
    ...over,
  });
}

export function runUntilDone(s: State, maxSeconds = 240): void {
  for (let i = 0; i < maxSeconds / TICK && (s.phase === 'play' || s.phase === 'between'); i++) step(s, TICK);
}

export function inHand(s: State, key: CardId, lvl = 1): number {
  const uid = 900 + s.deck.length;
  s.deck.push({ uid, key, lvl });
  s.hand[0] = uid;
  return 0;
}

export function startPlay(s: State): State {
  s.phase = 'play';
  s.q = [];
  return s;
}
