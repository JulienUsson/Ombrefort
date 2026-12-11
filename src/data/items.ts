import type { ItemId } from '../sim/types';

export interface ItemDef {
  name: string;
  short: string;
  desc: string;
  mobile: boolean;
}

export const ITEMS: Record<ItemId, ItemDef> = {
  siege: {
    name: 'Bannière de siège',
    short: 'Siège',
    desc: 'Ignore les ombres et fonce sur les tours ennemies.',
    mobile: true,
  },
  garde: {
    name: 'Cor de garde',
    short: 'Garde',
    desc: 'Reste de votre côté de la rivière et défend. Revient à son poste quand tout est calme.',
    mobile: true,
  },
  chasse: {
    name: 'Œil du chasseur',
    short: 'Chasse',
    desc: 'Vise les ennemis volants en priorité.',
    mobile: false,
  },
  bourreau: {
    name: 'Lame du bourreau',
    short: 'Achève',
    desc: 'Vise l’ennemi le plus affaibli à sa portée.',
    mobile: false,
  },
  colosse: {
    name: 'Brise-géant',
    short: 'Géants',
    desc: 'Vise l’ennemi le plus robuste à sa portée.',
    mobile: false,
  },
};

export const ITEM_IDS = Object.keys(ITEMS) as ItemId[];
export const STARTER_ITEMS: readonly ItemId[] = ['siege', 'garde'];
export const ITEM_CHOICES = 3;
export const GUARD_RANGE = 6;
