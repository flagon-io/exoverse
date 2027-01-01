/**
 * What stands west of the Colosseum: the temple of two goddesses, the holy road, and the Forum with what is left of it. Everything is in
 * the frame of the Colosseum (feet, x to the right and z to the front of its plan, which is turned by 20 degrees), from public
 * measurements. rise: how much higher the ground is than under the Colosseum, as the land is drawn here, which is what satellites saw: measured in the game, with nothing made level.
 */
import type { Point } from '../home/plan'

type Ground = { at: Point; turn: number; half: number; deep: number; rise: number }
/** Where each of them stands, and which way its front looks: 0 is to the front of the Colosseum's plan, and it goes on clockwise. */
export const FORUM = {
  /** The arch of Titus, on the top of the road. */
  titus: { at: [-987, 180] as Point, turn: 92 },
  church: { at: [-997, -10] as Point, turn: 94 },
  maxentius: { at: [-1192, -258] as Point, turn: 5.5 },
  romulus: { at: [-1487, -108] as Point, turn: 26 },
  faustina: { at: [-1644, -194] as Point, turn: 12.9 },
  aemilia: { at: [-1885, -236] as Point, turn: 13.6 },
  curia: { at: [-2095, -315] as Point, turn: 31.6 },
  severus: { at: [-2237, -204] as Point, turn: 107 },
  saturn: { at: [-2335, -5] as Point, turn: 193 },
  vespasian: { at: [-2423, -103] as Point, turn: 287 },
  rostra: { at: [-2172, -122] as Point, turn: 284 },
  phocas: { at: [-2108, -86] as Point, turn: 4 },
  julia: { at: [-2098, 104] as Point, turn: 4 },
  castor: { at: [-1862, 116] as Point, turn: 176 },
  caesar: { at: [-1800, -46] as Point, turn: 100 },
  vesta: { at: [-1722, 54] as Point, turn: 4 },
  vestals: { at: [-1540, 118] as Point, turn: 3 },
  /** The brick arches that carry the palace on the hill over it. */
  palace: { at: [-1590, 268] as Point, turn: 0 },
  /** Behind the temple of Castor. */
  hall: { at: [-1795, 340] as Point, turn: 4 },
  /** On the Capitol: the palace of the senators, on the arches of the old archive, and the church at the top of its long stairs. */
  senate: { at: [-2547, -128] as Point, turn: 287 },
  altar: { at: [-2780, -447] as Point, turn: 104 },
  /** The white monument to a king, behind the Capitol. Its front looks away from here, to the square on the other side. */
  king: { at: [-2850, -657] as Point, turn: 143 },
} satisfies Record<string, { at: Point; turn: number }>
/** Where the land is level. None of them touches another one. */
export const GROUNDS: Ground[] = [
  { at: [-1984, -70], turn: 0, half: 284, deep: 258, rise: -38 },
  { at: [-1538, 0], turn: 0, half: 78, deep: 196, rise: -30 },
  { at: [-1184, -202], turn: 0, half: 150, deep: 130, rise: -14 },
  { at: [-1010, 176], turn: 0, half: 34, deep: 44, rise: 4 },
]
/** In the open square, in nobody's way: kept free for a statue that only the player can see (quest `mess`). */
export const STATUE = { at: [-1935, -58] as Point, turn: -42 }
/** The road from the Colosseum over the top at the arch of Titus and down through the Forum, as wide as it is on both sides. */
export const HOLY_ROAD: [line: Point[], half: number][] = [
  [[[-404, 60], [-428, 148], [-468, 194], [-530, 204], [-600, 202], [-760, 199], [-900, 192], [-987, 180], [-1036, 150], [-1080, 84], [-1130, 18], [-1200, -28], [-1300, -42], [-1400, -42], [-1500, -40], [-1580, -60], [-1700, -86], [-1800, -108], [-1930, -140], [-2050, -166], [-2150, -186], [-2237, -204]], 9],
]
/** Nothing stands on the road either. */
const along = (line: Point[]) => line.slice(1).flatMap((b, i): [number, number, number][] => { const a = line[i]; const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 55); return Array.from({ length: n }, (_, j) => [Math.round(a[0] + ((b[0] - a[0]) * j) / n), Math.round(a[1] + ((b[1] - a[1]) * j) / n), 34]) })
/** Where the map's own buildings make way. */
export const FORUM_CLEAR: [x: number, z: number, r: number][] = [
  [-1000, 0, 115], [-985, 180, 40], [-1290, -250, 110], [-1190, -250, 130], [-1080, -250, 120], [-1190, -110, 120], [-1360, -160, 95],
  [-1480, -200, 135], [-1560, -210, 125], [-1645, -190, 80], [-1600, 90, 130], [-1480, 90, 125], [-1430, 150, 100], [-1560, 0, 100], [-1700, 20, 90],
  [-1860, 100, 110], [-1800, -40, 80], [-1880, -230, 150], [-1770, -190, 90], [-2000, -270, 80], [-1990, -110, 120], [-2095, -315, 100],
  [-2130, -120, 130], [-2230, -190, 90], [-2100, 90, 130], [-2220, 90, 110], [-1980, 100, 110], [-2330, -10, 90], [-2430, -100, 60],
  [-1795, 350, 95], [-2547, -128, 122], [-2780, -447, 75], [-2622, -494, 40], [-2850, -657, 225], [-2690, -540, 60], [-2720, -700, 90],
  [-1690, 270, 80], [-1590, 275, 85], [-1480, 270, 85],
  ...along(HOLY_ROAD[0][0]),
]
/** x, z, how high and how wide. */
export const PINES: [number, number, number, number][] = [
  [-520, 232, 58, 21], [-600, 246, 66, 24], [-700, 238, 60, 22], [-790, 252, 70, 25], [-880, 240, 62, 23], [-1085, 232, 64, 24], [-1150, 170, 58, 21], [-1210, 118, 66, 24], [-1275, 60, 60, 22],
  [-1330, 190, 68, 25], [-1300, 250, 62, 23], [-1090, -40, 56, 20], [-950, 246, 66, 24], [-1370, 30, 58, 21], [-470, -190, 60, 22], [-560, -206, 66, 24], [-660, -200, 58, 21], [-760, -212, 64, 23],
  [-1640, 372, 70, 26], [-1560, 384, 64, 24], [-1480, 372, 72, 26], [-1720, 384, 66, 24], [-1410, 350, 62, 23], [-2010, 238, 60, 22], [-1700, -290, 62, 22], [-2300, 150, 58, 21],
]
/** x, z and how high. */
export const CYPRESSES: [number, number, number][] = [
  [-436, 205, 46], [-450, 214, 52], [-464, 222, 44], [-1086, 110, 50], [-1096, 124, 56], [-1106, 138, 48], [-1236, -14, 48], [-1252, -16, 54], [-1268, -18, 46], [-1660, 8, 44], [-1672, 14, 50], [-1376, -110, 52], [-1380, -92, 46], [-1382, -74, 50],
  [-2020, 224, 50], [-1790, 216, 48], [-1804, 220, 54], [-2290, 40, 46], [-2294, 60, 52], [-920, 226, 50], [-906, 232, 44],
]
