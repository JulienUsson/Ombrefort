export interface Layout {
  name: string;
  bridges: number[];
  towers: number[];
  from: number;
}

export const LAYOUTS: readonly Layout[] = [
  { name: 'Deux ponts', bridges: [3.5, 14.5], towers: [3.5, 14.5], from: 1 },
  { name: 'Pont central', bridges: [9], towers: [3.5, 14.5], from: 2 },
  { name: 'Ponts décalés', bridges: [3.5, 11], towers: [3.5, 9, 14.5], from: 3 },
  { name: 'Trois ponts', bridges: [3, 9, 15], towers: [3, 9, 15], from: 3 },
  { name: 'Le goulet', bridges: [9], towers: [3, 9, 15], from: 4 },
  { name: 'Ponts larges', bridges: [5, 13], towers: [3, 9, 15], from: 5 },
  { name: 'Grand rempart', bridges: [3, 9, 15], towers: [2.5, 7, 11, 15.5], from: 7 },
];

export const FIRST_LAYOUT = 0;
export const SHARED_TOWER = 0.25;
