import { GAME_SPEEDS, WON_PAUSE } from './data/arena';
import type { Pointer } from './render/draw';
import {
  backTo,
  draftCard,
  endFight,
  enterRoom,
  fightKind,
  leaveRoom,
  newRun,
  openForge,
  openPurge,
  purgeCard,
  repairKeep,
  sealPact,
  startFight,
  takeCard,
  tapDeckCard,
  takeRelic,
  upgradeCard,
} from './run/run';
import { buyCard, buyHeal, buyRelic, resolveEvent } from './run/rooms';
import { type Claim, claimRun } from './run/meta';
import { type Save, bestFloor, clearSave, loadFast, loadProfile, loadSave, recordFloor, writeFast, writeProfile, writeSave } from './run/save';
import type { Run } from './run/types';
import { type CardId, type RelicId, type State, step, titleScene } from './sim';

const AUTOSAVE_SECONDS = 3;

export type Action =
  | 'new'
  | 'continue'
  | 'title'
  | 'door'
  | 'relic'
  | 'card'
  | 'repair'
  | 'forge'
  | 'upgrade'
  | 'purge-open'
  | 'purge'
  | 'pact'
  | 'leave'
  | 'back'
  | 'deck'
  | 'close'
  | 'pause'
  | 'resume'
  | 'abandon'
  | 'toggle'
  | 'draft'
  | 'bestiary'
  | 'buy-card'
  | 'buy-relic'
  | 'buy-heal'
  | 'event'
  | 'asc';

export class App {
  run: Run | null = null;
  fight: State | null = null;
  scene: State = titleScene(Date.now());
  pointer: Pointer | null = null;
  deckOpen = false;
  bestiary: 'troops' | 'shadows' | 'relics' | null = null;
  version = 0;
  saved: Save | null = loadSave();
  pick: number | null = null;
  best = bestFloor();
  profile = loadProfile();
  fast = loadFast();
  asc = this.profile.ascension;
  claim: Claim | null = null;
  private claimed: Run | null = null;
  private sinceSave = 0;

  get speed(): number {
    return GAME_SPEEDS[this.fast ? 1 : 0]!;
  }

  toggleSpeed(): void {
    this.fast = !this.fast;
    writeFast(this.fast);
    this.touch();
  }

  get inFight(): boolean {
    return this.run?.screen === 'fight' && this.fight !== null;
  }

  get active(): State {
    return this.inFight && this.fight ? this.fight : this.scene;
  }

  touch(): void {
    this.version++;
  }

  persist(): void {
    this.sinceSave = 0;
    if (this.run) writeSave({ run: this.run, fight: this.inFight ? this.fight : null });
  }

  tick(dt: number): void {
    const run = this.run;
    const fight = this.fight;
    if (!run || !fight || run.screen !== 'fight') return;
    step(fight, dt);
    if (fight.phase === 'over' || (fight.phase === 'won' && fight.wonT >= WON_PAUSE)) {
      endFight(run, fight);
      this.fight = null;
      this.settle();
      return;
    }
    this.sinceSave += dt;
    if (this.sinceSave >= AUTOSAVE_SECONDS) this.persist();
  }

  pauseFight(): void {
    const f = this.fight;
    if (!this.inFight || !f || (f.phase !== 'play' && f.phase !== 'between')) return;
    f.paused = true;
    f.sel = null;
    this.persist();
    this.touch();
  }

  do(action: Action, arg = ''): void {
    const run = this.run;
    switch (action) {
      case 'new':
        this.run = newRun(Date.now(), { asc: this.asc, unlock: this.profile.shards });
        this.claim = null;
        this.fight = null;
        this.saved = null;
        this.deckOpen = false;
        break;
      case 'continue':
        this.resume();
        break;
      case 'asc':
        this.asc = Math.max(0, Math.min(this.profile.ascension, this.asc + Number(arg)));
        this.touch();
        return;
      case 'title':
        this.run = null;
        this.fight = null;
        this.deckOpen = false;
        this.saved = loadSave();
        this.touch();
        return;
      case 'deck':
        if (!run) return;
        this.pauseFight();
        this.deckOpen = true;
        this.pick = null;
        this.touch();
        return;
      case 'bestiary':
        this.pauseFight();
        this.bestiary = arg === 'shadows' || arg === 'relics' ? arg : 'troops';
        this.touch();
        return;
      case 'close':
        if (this.bestiary) {
          this.bestiary = null;
          this.touch();
          return;
        }
        this.deckOpen = false;
        this.touch();
        return;
      case 'pause':
        if (this.fight?.paused) this.do('resume');
        else this.pauseFight();
        return;
      case 'resume':
        if (this.fight) this.fight.paused = false;
        this.deckOpen = false;
        this.touch();
        return;
      case 'abandon':
        if (!run) return;
        if (this.fight) run.kills += this.fight.kills;
        run.screen = 'over';
        this.fight = null;
        this.deckOpen = false;
        break;
      default:
        if (run) this.runAction(run, action, arg);
    }
    this.settle();
  }

  private runAction(run: Run, action: Action, arg: string): void {
    switch (action) {
      case 'door':
        this.fight = enterRoom(run, Number(arg));
        break;
      case 'relic':
        takeRelic(run, (arg || null) as RelicId | null);
        break;
      case 'card':
        takeCard(run, (arg || null) as CardId | null);
        break;
      case 'repair':
        repairKeep(run);
        break;
      case 'forge':
        openForge(run);
        break;
      case 'upgrade':
        upgradeCard(run, Number(arg));
        break;
      case 'purge-open':
        openPurge(run);
        break;
      case 'purge':
        purgeCard(run, Number(arg));
        break;
      case 'pact':
        sealPact(run);
        break;
      case 'leave':
        leaveRoom(run);
        break;
      case 'back':
        backTo(run);
        break;
      case 'draft':
        draftCard(run, arg as CardId);
        break;
      case 'buy-card':
        buyCard(run, arg as CardId);
        break;
      case 'buy-relic':
        buyRelic(run, arg as RelicId);
        break;
      case 'buy-heal':
        buyHeal(run);
        break;
      case 'event': {
        const fight = resolveEvent(run, arg);
        if (fight) this.fight = fight;
        break;
      }
      case 'toggle':
        this.pick = tapDeckCard(run, this.pick, Number(arg));
        break;
      default:
        break;
    }
  }

  private resume(): void {
    const save = this.saved;
    if (!save) return;
    this.run = save.run;
    this.fight = save.run.screen === 'fight' ? save.fight : null;
    if (this.run.screen === 'fight' && !this.fight) {
      this.fight = startFight(this.run, fightKind(this.run.room ?? 'combat') ?? 'combat');
    }
    if (this.fight && (this.fight.phase === 'play' || this.fight.phase === 'between')) this.fight.paused = true;
    this.saved = null;
  }

  private settle(): void {
    const run = this.run;
    if (run && (run.screen === 'over' || run.screen === 'victory')) {
      this.best = recordFloor(run.floor);
      if (this.claimed !== run) {
        this.claimed = run;
        this.claim = claimRun(this.profile, run);
        this.profile = this.claim.profile;
        if (this.claim.ascended) this.asc = this.profile.ascension;
        writeProfile(this.profile);
      }
      clearSave();
    } else {
      this.persist();
    }
    this.touch();
  }
}
