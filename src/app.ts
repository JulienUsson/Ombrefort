import { WON_PAUSE } from './data/arena';
import type { Pointer } from './render/draw';
import {
  backTo,
  endFight,
  enterRoom,
  fightKind,
  leaveRoom,
  newRun,
  openForge,
  openPurge,
  purgeCard,
  repairTowers,
  sealPact,
  startFight,
  equipItem,
  fuseCards,
  takeCard,
  takeItem,
  tapDeckCard,
  unequipItem,
  takeRelic,
  upgradeCard,
} from './run/run';
import { type Save, bestFloor, clearSave, loadSave, recordFloor, writeSave } from './run/save';
import type { Run } from './run/types';
import { type CardId, type ItemId, type RelicId, type State, step, titleScene } from './sim';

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
  | 'equip'
  | 'item-pick'
  | 'equip-card'
  | 'item'
  | 'fuse'
  | 'call';

export class App {
  run: Run | null = null;
  fight: State | null = null;
  scene: State = titleScene(Date.now());
  pointer: Pointer | null = null;
  deckOpen = false;
  version = 0;
  saved: Save | null = loadSave();
  pick: number | null = null;
  equipOpen = false;
  itemPick: ItemId | null = null;
  best = bestFloor();
  private sinceSave = 0;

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
        this.run = newRun(Date.now());
        this.fight = null;
        this.saved = null;
        this.deckOpen = false;
        this.equipOpen = false;
        break;
      case 'continue':
        this.resume();
        break;
      case 'title':
        this.run = null;
        this.fight = null;
        this.deckOpen = false;
        this.equipOpen = false;
        this.saved = loadSave();
        this.touch();
        return;
      case 'deck':
        if (!run) return;
        this.pauseFight();
        this.deckOpen = true;
        this.equipOpen = false;
        this.pick = null;
        this.touch();
        return;
      case 'equip':
        if (!run) return;
        this.pauseFight();
        this.equipOpen = true;
        this.deckOpen = false;
        this.itemPick = null;
        this.touch();
        return;
      case 'close':
        this.deckOpen = false;
        this.equipOpen = false;
        this.touch();
        return;
      case 'pause':
        if (this.fight?.paused) this.do('resume');
        else this.pauseFight();
        return;
      case 'resume':
        if (this.fight) this.fight.paused = false;
        this.deckOpen = false;
        this.equipOpen = false;
        this.touch();
        return;
      case 'call':
        if (this.fight?.phase === 'between') this.fight.bt = 0;
        return;
      case 'abandon':
        if (!run) return;
        if (this.fight) run.kills += this.fight.kills;
        run.screen = 'over';
        this.fight = null;
        this.deckOpen = false;
        this.equipOpen = false;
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
        repairTowers(run);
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
      case 'toggle':
        this.pick = tapDeckCard(run, this.pick, Number(arg));
        break;
      case 'item':
        takeItem(run, (arg || null) as ItemId | null);
        break;
      case 'fuse':
        if (fuseCards(run, arg as CardId)) this.pick = null;
        break;
      case 'item-pick':
        this.itemPick = this.itemPick === arg ? null : (arg as ItemId);
        break;
      case 'equip-card':
        if (this.itemPick) {
          if (equipItem(run, Number(arg), this.itemPick)) this.itemPick = null;
        } else {
          unequipItem(run, Number(arg));
        }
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
      clearSave();
    } else {
      this.persist();
    }
    this.touch();
  }
}
