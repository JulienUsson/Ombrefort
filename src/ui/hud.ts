import type { App } from '../app';
import { TIDE_FLOOR } from '../data/arena';
import { CARDS, RELICS } from '../data/cards';
import { FLOORS } from '../data/run';
import { ENEMY_NAMES } from '../data/units';
import { currentFloor, deckCapacity, deckCards, reserveCards } from '../run/run';
import { type CardId, type EnemyId, type State, cardOf } from '../sim';
import { el, escapeHtml, setText } from './dom';
import type { Install } from './pwa';
import { overlayKey, renderOverlay, stars } from './screens';

const plural = (n: number, word: string): string => `${n} ${word}${n > 1 ? 's' : ''}`;

export class Hud {
  private handSig = '';
  private overlaySig = '';
  private sideSig = '';
  private readonly col = el('#col');
  private readonly cards = el('#cards');
  private readonly manaFill = el('#mf');
  private readonly manaNum = el('#mn');
  private readonly tide = el('#tide');
  private readonly floor = el('#wv');
  private readonly kills = el('#kc');
  private readonly deckB = el('#deckB');
  private readonly call = el('#callB');
  private readonly pause = el('#pauseB');
  private readonly next = el<HTMLImageElement>('#nx img');
  private readonly overlay = el('#ov');
  private readonly panel = el('#ovs');

  constructor(
    private readonly icons: Record<CardId, string>,
    private readonly install: Install,
  ) {}

  update(app: App): void {
    const run = app.run;
    const fight = app.inFight ? app.fight : null;
    this.col.classList.toggle('calm', !fight);
    setText(this.floor, run ? `Étage ${currentFloor(run)} / ${FLOORS}` : '');
    setText(this.kills, run ? plural(run.kills + (fight?.kills ?? 0), 'ombre') : '');
    this.deckB.hidden = !run;
    setText(this.deckB, run ? `Deck ${run.deck.length}/${deckCapacity(run)}` : 'Deck');
    this.pause.hidden = !fight || (fight.phase !== 'play' && fight.phase !== 'between');
    setText(this.pause, fight?.paused ? 'Reprendre' : 'Pause');
    this.call.hidden = !(fight && fight.phase === 'between' && !fight.paused);
    if (fight) setText(this.call, fight.wave > 1 ? 'Vague suivante' : "Lancer l'assaut");
    if (fight) this.updateFight(fight);
    this.updateOverlay(app);
    this.updateSide(app);
  }

  private updateFight(s: State): void {
    this.manaFill.style.width = `${s.mana * 10}%`;
    setText(this.manaNum, String(Math.floor(s.mana)));
    this.tide.hidden = s.floor < TIDE_FLOOR;
    const sig = `${s.hand.join()}|${s.sel}|${s.cyc[0]}|${s.deck.length}`;
    if (sig !== this.handSig) {
      this.handSig = sig;
      const slots: string[] = [];
      for (let i = 0; i < 4; i++) {
        const uid = s.hand[i];
        const inst = uid === undefined ? undefined : cardOf(s, uid);
        if (!inst) {
          slots.push('<div class="slot" aria-hidden="true"></div>');
          continue;
        }
        const c = CARDS[inst.key];
        const label = escapeHtml(`${c.name}, ${c.cost} mana${inst.lvl > 1 ? `, niveau ${inst.lvl}` : ''}`);
        slots.push(
          `<button class="card${s.sel === i ? ' sel' : ''}" data-i="${i}" aria-label="${label}"><span class="cost">${c.cost}</span><span class="stars">${stars(inst.lvl)}</span><img src="${this.icons[inst.key]}" alt=""><b>${escapeHtml(c.name)}</b></button>`,
        );
      }
      this.cards.innerHTML = slots.join('');
      const nextUid = s.cyc[0];
      const next = nextUid === undefined ? undefined : cardOf(s, nextUid);
      if (next) this.next.src = this.icons[next.key];
    }
    this.cards.querySelectorAll<HTMLElement>('.card').forEach((b) => {
      const uid = s.hand[Number(b.dataset.i)];
      const inst = uid === undefined ? undefined : cardOf(s, uid);
      if (!inst) return;
      const cost = CARDS[inst.key].cost;
      b.classList.toggle('off', s.mana < cost);
      b.style.setProperty('--p', Math.min(1, s.mana / cost).toFixed(3));
    });
  }

  private updateOverlay(app: App): void {
    const key = overlayKey(app);
    const sig = `${key}|${app.version}|${this.install.version}`;
    if (sig === this.overlaySig) return;
    this.overlaySig = sig;
    this.overlay.hidden = key === null;
    if (key === null) return;
    this.panel.innerHTML = renderOverlay(app, key, this.icons, this.install);
    this.panel.scrollTop = 0;
  }

  private updateSide(app: App): void {
    const run = app.run;
    const fight = app.inFight ? app.fight : null;
    const sig = `${app.version}|${fight?.q.length ?? -1}|${fight?.waves.length ?? -1}`;
    if (sig === this.sideSig) return;
    this.sideSig = sig;
    const counts = new Map<EnemyId, number>();
    for (const g of [...(fight?.q ?? []), ...(fight?.waves.flat() ?? [])]) counts.set(g.u, (counts.get(g.u) ?? 0) + g.n);
    el('#sq').innerHTML = counts.size
      ? [...counts].map(([u, n]) => `<li><span>${ENEMY_NAMES[u]}</span><span>× ${n}</span></li>`).join('')
      : `<li><span>${fight ? 'Toutes les ombres sont sorties' : 'Aucun combat en cours'}</span></li>`;
    el('#sr').innerHTML = run?.relics.length
      ? run.relics.map((r) => `<li><span>${escapeHtml(RELICS[r].name)}</span></li>`).join('')
      : '<li><span>Aucune pour l\'instant</span></li>';
    const row = (c: { key: CardId; lvl: number }, extra = '') =>
      `<li><span>${escapeHtml(CARDS[c.key].name)} ${stars(c.lvl)}${extra}</span><span>${CARDS[c.key].cost} mana</span></li>`;
    el('#sd').innerHTML = run
      ? [...deckCards(run).map((c) => row(c)), ...reserveCards(run).map((c) => row(c, ' (réserve)'))].join('')
      : '';
  }
}
