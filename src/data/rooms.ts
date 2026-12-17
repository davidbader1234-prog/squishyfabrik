import { LocalizedStringMap, RoomId } from '../types';

export interface RoomConfig {
  id: RoomId;
  imagePath: string;
  name: LocalizedStringMap;
  subtitle: LocalizedStringMap;
  firebox: {
    centerX: number;
    baseY: number;
    width: number;
    height: number;
  };
  windows: { left: number; top: number; right: number; bottom: number }[];
  candles: { nx: number; ny: number }[];
  treeRegions: { minX: number; maxX: number; minY: number; maxY: number }[];
}

export const ROOMS: RoomConfig[] = [
  {
    id: 'classic',
    imagePath: 'https://raw.githubusercontent.com/davidbader1234-prog/squishyfabrik/main/src/assets/images/cozy_christmas_fireplace_room_1797509977609.jpg',
    name: {
      de: 'Klassisches Wohnzimmer',
      en: 'Classic Living Room',
      fr: 'Salon Classique',
      es: 'Salón Clásico',
    },
    subtitle: {
      de: 'Backsteinkamin & Tannenbaum',
      en: 'Brick hearth & Christmas tree',
      fr: 'Cheminée en brique & sapin',
      es: 'Chimenea y árbol de Navidad',
    },
    firebox: { centerX: 0.5, baseY: 0.815, width: 0.142, height: 0.22 },
    windows: [{ left: 0.128, top: 0.088, right: 0.252, bottom: 0.535 }],
    candles: [
      { nx: 0.291, ny: 0.134 },
      { nx: 0.333, ny: 0.072 },
      { nx: 0.354, ny: 0.098 },
      { nx: 0.661, ny: 0.078 },
      { nx: 0.697, ny: 0.106 },
      { nx: 0.731, ny: 0.134 },
    ],
    treeRegions: [{ minX: 0.01, maxX: 0.22, minY: 0.05, maxY: 0.85 }],
  },
  {
    id: 'alpine',
    imagePath: 'https://raw.githubusercontent.com/davidbader1234-prog/squishyfabrik/main/src/assets/images/alpine_chalet_trees_room_1797510997876.jpg',
    name: {
      de: 'Alpenhütte · 2 Tannenbäume',
      en: 'Alpine Chalet · 2 Trees',
      fr: 'Chalet Alpin · 2 Sapins',
      es: 'Cabaña Alpina · 2 Árboles',
    },
    subtitle: {
      de: 'Steinkamin zwischen zwei Tannen',
      en: 'Stone hearth with twin trees',
      fr: 'Cheminée entre deux sapins',
      es: 'Hogar entre dos pinos',
    },
    firebox: { centerX: 0.498, baseY: 0.692, width: 0.14, height: 0.18 },
    windows: [{ left: 0.76, top: 0.18, right: 0.96, bottom: 0.49 }],
    candles: [
      { nx: 0.535, ny: 0.74 },
      { nx: 0.556, ny: 0.72 },
      { nx: 0.605, ny: 0.69 },
    ],
    treeRegions: [
      { minX: 0.19, maxX: 0.36, minY: 0.16, maxY: 0.72 },
      { minX: 0.63, maxX: 0.81, minY: 0.17, maxY: 0.73 },
    ],
  },
  {
    id: 'wintergarten',
    imagePath: 'https://raw.githubusercontent.com/davidbader1234-prog/squishyfabrik/main/src/assets/images/wintergarten_trees_stove_room_1797510997422.jpg',
    name: {
      de: 'Wintergarten · Tannenwald',
      en: 'Winter Garden · Pine Grove',
      fr: 'Véranda · Forêt de Sapins',
      es: 'Jardín Invernal · Pinos',
    },
    subtitle: {
      de: 'Kaminofen & viele Tannenbäume',
      en: 'Cast-iron stove & snowy pines',
      fr: 'Poêle & sapins enneigés',
      es: 'Estufa y pinos nevados',
    },
    firebox: { centerX: 0.498, baseY: 0.688, width: 0.095, height: 0.135 },
    windows: [
      { left: 0.11, top: 0.13, right: 0.39, bottom: 0.56 },
      { left: 0.605, top: 0.13, right: 0.945, bottom: 0.56 },
    ],
    candles: [
      { nx: 0.017, ny: 0.47 },
      { nx: 0.036, ny: 0.48 },
      { nx: 0.615, ny: 0.71 },
    ],
    treeRegions: [
      { minX: 0.21, maxX: 0.41, minY: 0.22, maxY: 0.72 },
      { minX: 0.60, maxX: 0.77, minY: 0.2, maxY: 0.71 },
      { minX: 0.79, maxX: 0.94, minY: 0.25, maxY: 0.68 },
    ],
  },
  {
    id: 'salon',
    imagePath: 'https://raw.githubusercontent.com/davidbader1234-prog/squishyfabrik/main/src/assets/images/festive_salon_tree_hearth_1797510997468.jpg',
    name: {
      de: 'Festlicher Weihnachtssalon',
      en: 'Grand Holiday Salon',
      fr: 'Grand Salon de Noël',
      es: 'Salón Festivo',
    },
    subtitle: {
      de: 'Prachtbaum, Kerzen & Geschenke',
      en: 'Grand tree, ribbons & gifts',
      fr: 'Grand sapin, rubans & cadeaux',
      es: 'Gran árbol y regalos',
    },
    firebox: { centerX: 0.492, baseY: 0.78, width: 0.135, height: 0.19 },
    windows: [{ left: 0.68, top: 0.23, right: 0.77, bottom: 0.46 }],
    candles: [
      { nx: 0.422, ny: 0.315 },
      { nx: 0.585, ny: 0.315 },
      { nx: 0.985, ny: 0.52 },
    ],
    treeRegions: [{ minX: 0.71, maxX: 0.96, minY: 0.04, maxY: 0.85 }],
  },
];

export function getRoomById(id: RoomId): RoomConfig {
  return ROOMS.find((r) => r.id === id) ?? ROOMS[0];
}
