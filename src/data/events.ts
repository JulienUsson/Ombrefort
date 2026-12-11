import type { EventId } from '../run/types';

export const EVENT_FX = {
  merchantKeep: 600,
  fountainHeal: 0.4,
  fountainGold: 35,
  betGold: 50,
  betWin: 120,
  championGold: 80,
  prayHeal: 0.15,
  armory: 3,
} as const;

export interface EventOption {
  id: string;
  label: string;
  desc: string;
}

export const EVENTS: Record<EventId, { name: string; text: string; options: EventOption[] }> = {
  marchand: {
    name: "Le marchand d'ombres",
    text: 'Un colporteur sans visage ouvre sa cape. Ses marchandises luisent faiblement.',
    options: [
      { id: 'trade', label: 'Échanger une carte', desc: 'Une carte au hasard de votre collection contre une carte rare au hasard.' },
      { id: 'relic', label: 'Acheter une relique', desc: `Une relique au hasard. Le donjon perd ${EVENT_FX.merchantKeep} PV.` },
    ],
  },
  prisonnier: {
    name: 'Le prisonnier',
    text: 'Un soldat enchaîné vous supplie. Ses geôliers ne doivent pas être loin.',
    options: [{ id: 'free', label: 'Le libérer', desc: 'Une troupe rare rejoint votre collection, mais votre prochain combat sera une élite.' }],
  },
  fontaine: {
    name: 'La fontaine trouble',
    text: "Une eau noire murmure votre nom. Elle soigne, dit-on, mais elle prend quelque chose en échange.",
    options: [
      { id: 'drink', label: 'Boire', desc: `Le donjon regagne ${EVENT_FX.fountainHeal * 100} % de ses PV, une carte au hasard perd un niveau.` },
      { id: 'fill', label: 'Remplir une fiole', desc: `La revendre plus loin : +${EVENT_FX.fountainGold} or.` },
    ],
  },
  pari: {
    name: 'Le joueur de dés',
    text: 'Un squelette secoue deux dés en os. « Une partie, voyageur ? »',
    options: [
      { id: 'card', label: 'Miser une carte', desc: 'Pile : chaque carte du deck gagne un exemplaire. Face : vous perdez une carte au hasard.' },
      { id: 'gold', label: `Miser ${EVENT_FX.betGold} or`, desc: `Pile : vous repartez avec ${EVENT_FX.betWin} or. Face : vous perdez la mise.` },
    ],
  },
  armurerie: {
    name: "L'armurerie abandonnée",
    text: "Trois salles intactes, mais le plafond menace. Vous n'avez le temps d'en fouiller qu'une.",
    options: [
      { id: 'spell', label: 'Le râtelier des sorts', desc: 'Choisir une carte parmi trois sorts.' },
      { id: 'air', label: 'Les arbalètes', desc: 'Choisir une carte parmi trois troupes qui touchent les volants.' },
      { id: 'ground', label: 'La caserne', desc: 'Choisir une carte parmi trois troupes au sol.' },
    ],
  },
  champion: {
    name: 'Le défi du champion',
    text: "Une ombre en armure barre le passage et lève son épée. Elle ne vous laissera pas passer sans combat… sauf si vous rebroussez chemin.",
    options: [{ id: 'fight', label: 'Relever le défi', desc: `Un combat d'élite. Une relique et ${EVENT_FX.championGold} or de plus si vous gagnez.` }],
  },
  sanctuaire: {
    name: 'Le sanctuaire oublié',
    text: 'Des offrandes poussiéreuses entourent une statue sans tête.',
    options: [
      { id: 'swap', label: 'Sacrifier une relique', desc: 'Une de vos reliques au hasard disparaît, deux autres la remplacent.' },
      { id: 'pray', label: 'Prier', desc: `Le donjon regagne ${EVENT_FX.prayHeal * 100} % de ses PV.` },
    ],
  },
};

export const EVENT_IDS = Object.keys(EVENTS) as EventId[];
