import { LAST_WAVE, TIDE_WAVE } from '../data/arena';
import { BOONS, CARDS } from '../data/cards';
import { ENEMY_NAMES } from '../data/units';
import { towersStanding } from '../sim';
import type { CardId, EnemyId, State } from '../sim';
import { el, escapeHtml, setText } from './dom';

const OVERLAYS = ['title', 'boon', 'pause', 'over', 'win'];

const plural = (n: number, word: string): string => `${n} ${word}${n > 1 ? 's' : ''}`;

export class Hud {
  private handSig = '';
  private overlayKey = '';
  private sideKey = '';
  private readonly cards = el('#cards');
  private readonly manaFill = el('#mf');
  private readonly manaNum = el('#mn');
  private readonly tide = el('#tide');
  private readonly wave = el('#wv');
  private readonly kills = el('#kc');
  private readonly call = el('#callB');
  private readonly pause = el('#pauseB');
  private readonly next = el<HTMLImageElement>('#nx img');
  private readonly overlay = el('#ov');

  constructor(private readonly icons: Record<CardId, string>) {}

  update(s: State): void {
    this.manaFill.style.width = `${s.mana * 10}%`;
    setText(this.manaNum, String(Math.floor(s.mana)));
    this.tide.hidden = s.wave < TIDE_WAVE;
    setText(this.wave, `Vague ${s.wave} / ${LAST_WAVE}`);
    setText(this.kills, plural(s.kills, 'ombre'));
    this.call.hidden = !(s.phase === 'between' && !s.paused);
    setText(this.pause, s.paused ? 'Reprendre' : 'Pause');
    this.updateHand(s);
    this.updateOverlay(s);
    const sk = `${s.phase}|${s.wave}|${s.taken.length}`;
    if (sk !== this.sideKey) {
      this.sideKey = sk;
      this.updateSide(s);
    }
  }

  private updateHand(s: State): void {
    const sig = `${s.hand.join()}|${s.sel}|${s.cyc[0]}`;
    if (sig !== this.handSig) {
      this.handSig = sig;
      this.cards.innerHTML = s.hand
        .map((k, i) => {
          const c = CARDS[k];
          const label = escapeHtml(`${c.name}, ${c.cost} mana`);
          return `<button class="card${s.sel === i ? ' sel' : ''}" data-i="${i}" aria-label="${label}"><span class="cost">${c.cost}</span><img src="${this.icons[k]}" alt=""><b>${escapeHtml(c.name)}</b></button>`;
        })
        .join('');
      const nextKey = s.cyc[0];
      if (nextKey) this.next.src = this.icons[nextKey];
    }
    this.cards.querySelectorAll<HTMLElement>('.card').forEach((b) => {
      const key = s.hand[Number(b.dataset.i)];
      if (!key) return;
      const cost = CARDS[key].cost;
      b.classList.toggle('off', s.mana < cost);
      b.style.setProperty('--p', Math.min(1, s.mana / cost).toFixed(3));
    });
  }

  private updateOverlay(s: State): void {
    const k = s.paused && (s.phase === 'play' || s.phase === 'between') ? 'pause' : s.phase;
    if (k === this.overlayKey) return;
    this.overlayKey = k;
    this.overlay.hidden = !OVERLAYS.includes(k);
    for (const sec of Array.from(this.overlay.children) as HTMLElement[]) sec.hidden = sec.dataset.k !== k;
    if (k === 'boon') {
      el('#boons').innerHTML = s.offer
        .map((b) => `<button class="boon" data-b="${b}"><b>${escapeHtml(BOONS[b].name)}</b><span>${escapeHtml(BOONS[b].desc)}</span></button>`)
        .join('');
    }
    if (k === 'over') setText(el('#overT'), `Tombé à la vague ${s.wave}, après ${plural(s.kills, 'ombre')} vaincue${s.kills > 1 ? 's' : ''}.`);
    if (k === 'win') {
      const tw = towersStanding(s);
      setText(el('#winT'), `${plural(s.kills, 'ombre')} vaincue${s.kills > 1 ? 's' : ''}, ${plural(tw, 'tour')} encore debout.`);
    }
  }

  private updateSide(s: State): void {
    const src = s.phase === 'play' ? s.q : s.nextQ;
    const counts = new Map<EnemyId, number>();
    for (const g of src ?? []) counts.set(g.u, (counts.get(g.u) ?? 0) + g.n);
    el('#sq').innerHTML = counts.size
      ? [...counts].map(([u, n]) => `<li><span>${ENEMY_NAMES[u]}</span><span>× ${n}</span></li>`).join('')
      : `<li><span>${s.phase === 'play' ? 'Toutes les ombres sont sorties' : 'Pas encore connue'}</span></li>`;
    el('#sb').innerHTML = s.taken.length
      ? s.taken.map((b) => `<li><span>${escapeHtml(BOONS[b].name)}</span></li>`).join('')
      : "<li><span>Aucun pour l'instant</span></li>";
    el('#sd').innerHTML = Object.values(CARDS)
      .map((c) => `<li><span>${escapeHtml(c.name)}</span><span>${c.cost} mana</span></li>`)
      .join('');
  }
}
