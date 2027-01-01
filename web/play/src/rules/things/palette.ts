/**
 * What colors do when one mixes them. Six of them stand around a wheel, as on the old bridge. A color by itself does one thing to whatever it is spilled on;
 * two that stand next to each other do both of theirs at once; two of the first three make orange, green or purple, and green or purple again with some of the old
 * in it makes a true one, the kind that a door can be made of, as with sourdough. Orange stays what it is, and is no door; opposites, or a crowd, make mud. Red, yellow and blue can’t be mixed at all, and what tries to be one of them is a fake. All six are gold, and that is for later. The site has the same wheel in web/www/lib/doors.ts. Drawn by game/lab/splash.ts, mixed at the taps in game/lab/tubes.ts.
 */
import { past, type Story } from '../story/story'

/** Around the wheel. */
export const DROPS = ['red', 'orange', 'yellow', 'green', 'blue', 'purple'] as const
export type Drop = (typeof DROPS)[number]
export type ShadeId = Drop | 'true-green' | 'true-purple' | 'vermilion' | 'amber' | 'lime' | 'teal' | 'indigo' | 'magenta' | 'fake-red' | 'fake-yellow' | 'fake-blue' | 'nearly' | 'mud' | 'gold'
export type Shade = { name: string; color: string; /** What it means, in a word or two. */ verb: string; /** What it does to whatever it is spilled on. */ does: string }
export const SHADES: Record<ShadeId, Shade> = {
  red: { name: 'Red', color: '#ff4a3d', verb: 'Come here', does: 'Everything wants to be where it is, all at once' },
  orange: { name: 'Orange', color: '#ff8a2e', verb: 'Up', does: 'Everything hops, and can’t say why' },
  yellow: { name: 'Yellow', color: '#fff04a', verb: 'Stay', does: 'Whatever it touches stays where it is, and glows about it' },
  green: { name: 'Green', color: '#6dfa4a', verb: 'Have a look around', does: 'Everything gets curious, and wanders off' },
  blue: { name: 'Blue', color: '#35a5ff', verb: 'In line', does: 'Everything lines up by height and faces the front' },
  purple: { name: 'Purple', color: '#ab62ff', verb: 'Far away', does: 'Everything looks far away. It is still right there' },
  'true-green': { name: 'True green', color: '#8dfc5a', verb: 'Anywhere', does: 'Everything is somewhere else, and then somewhere else again' },
  'true-purple': { name: 'True purple', color: '#c07bff', verb: 'Closer', does: 'What is far away comes closer. One at a time, please' },
  vermilion: { name: 'Vermilion', color: '#ff6a35', verb: 'Come here, and up', does: 'They climb on top of each other, and argue about who is last' },
  amber: { name: 'Amber', color: '#ffbd3a', verb: 'Up, and stay', does: 'They hang in the air like something in a museum' },
  lime: { name: 'Lime', color: '#c6f83e', verb: 'Stay, and be curious', does: 'They would love to go somewhere, and can’t. So they dance' },
  teal: { name: 'Teal', color: '#2fd6b4', verb: 'Go, in line', does: 'A guided tour. Nobody asked for one' },
  indigo: { name: 'Indigo', color: '#5b6cff', verb: 'In line, and far away', does: 'They line up by how far away they feel' },
  magenta: { name: 'Magenta', color: '#ff4fb0', verb: 'Come here, from far away', does: 'They go around it like moons, and never get there' },
  'fake-red': { name: 'Fake red', color: '#e2604e', verb: 'Come here, please', does: 'They come closer, look at it, and leave' },
  'fake-yellow': { name: 'Fake yellow', color: '#dfcf5c', verb: 'Stay, honestly', does: 'Everything stays, until somebody looks. Then all of it falls over' },
  'fake-blue': { name: 'Fake blue', color: '#5c93c4', verb: 'In line, more or less', does: 'They line up, and nobody knows what for' },
  nearly: { name: 'Nearly green', color: '#a9d98a', verb: 'Three steps', does: 'It gets up, takes three steps, and forgets what it wanted. Something is missing' },
  mud: { name: 'Mud', color: '#7d5534', verb: 'Burp', does: 'It burps, and nobody is where they stood' },
  gold: { name: 'Nearly gold', color: '#ffb521', verb: 'One second', does: 'All six, and for a moment they get along. Then somebody sneezes. It wants exactly as much of each' },
}
const PAIRS: ShadeId[] = ['vermilion', 'amber', 'lime', 'teal', 'indigo', 'magenta']
const N = DROPS.length
const plain = (i: number) => (i % 2 ? DROPS[i] : (`fake-${DROPS[i]}` as ShadeId))
/** What comes out of these. Nothing comes of nothing. */
export function blend(of: readonly Drop[]): ShadeId | null {
  const on = DROPS.map((d) => of.includes(d))
  const many = on.filter(Boolean).length
  if (many < 2) return many ? DROPS[on.indexOf(true)] : null
  if (many === N) return 'gold'
  if (on.some((o, i) => o && on[(i + N / 2) % N])) return 'mud'
  // the one in the middle, if they are neighbors of the same one. Nothing makes a real red, yellow or blue
  const mid = DROPS.findIndex((_, i) => on[(i + N - 1) % N] && on[(i + 1) % N])
  if (many === 2) return mid >= 0 ? plain(mid) : PAIRS[on.findIndex((o, i) => o && on[(i + 1) % N])]
  if (many === 3 && !on[mid]) return 'mud'
  // some of the old in it makes it a true one. There is no true orange: it only gets more
  return mid === 3 || mid === 5 ? (`true-${DROPS[mid]}` as ShadeId) : plain(mid)
}
/** The same for somebody: until there is something alive in it, blue and yellow only make something that is nearly green. */
export const mixes = (s: Story, of: readonly Drop[]): ShadeId | null => { const it = blend(of); return it === 'green' && !past(s, 'awake') ? 'nearly' : it }
/** What of it is written down, once somebody has made it. Gold isn’t: that one was only nearly. */
export const KEPT = (Object.keys(SHADES) as ShadeId[]).filter((id) => id !== 'nearly' && id !== 'gold')
export const markOf = (id: ShadeId) => `mix:${id}`
/** Which bottles somebody has. The first three are found; of a color that they have mixed they keep some. */
const HAD: Record<Drop, (s: Story) => boolean> = {
  blue: () => true, yellow: (s) => past(s, 'mother'), red: (s) => past(s, 'red'), green: (s) => past(s, 'awake'),
  orange: (s) => s.been.includes(markOf('orange')), purple: (s) => s.been.includes(markOf('purple')),
}
export const hasDrop = (s: Story, d: Drop) => HAD[d](s)

// ---------- what it does ----------
/** What stands there to be spilled on, from left to right: how high each is, and how untidily it stands. */
export const TOYS = [{ id: 'duck', high: 1.5, x: -4, z: 0.5, turn: 0.7 }, { id: 'boot', high: 1.9, x: -2.1, z: -0.6, turn: -0.5 }, { id: 'gnome', high: 2.4, x: 0.1, z: 0.3, turn: 0.2 }, { id: 'pot', high: 1.3, x: 2.2, z: -0.4, turn: 1.2 }, { id: 'plant', high: 2.1, x: 4.1, z: 0.6, turn: -0.9 }] as const
/** How long it lasts, in seconds, and how far to either side there is room. */
export const [LASTS, WIDE, DEEP, HIGH] = [9, 5.4, 1.9, 8.2]
export type Pose = { x: number; y: number; z: number; turn: number; /** Over to one side. Half a turn is on its head. */ roll: number; size: number }
const RANK = TOYS.map((t) => TOYS.filter((o) => o.high < t.high).length)
const FIFTH = (Math.PI * 2) / TOYS.length
const { sin, cos, abs, floor, max, min, PI } = Math
const MOVES: Record<ShadeId, (i: number, t: number) => Partial<Pose>> = {
  blue: (i) => ({ x: RANK[i] * 2 - 4, z: 0, turn: 0 }),
  yellow: () => ({}),
  red: (i, t) => ({ x: cos(i * FIFTH) * 1.4, z: sin(i * FIFTH) * 1.1, turn: PI / 2 - i * FIFTH, roll: 0.09 * sin(t * 13 + i) }),
  orange: (i, t) => ({ y: 2.4 * abs(sin(t * 2.3 + i)) }),
  green: (i, t) => ({ x: 4.6 * sin(t * 0.55 + i * 2.1), z: 1.6 * sin(t * 0.9 + i * 1.3), turn: t * 0.8 + i, y: 0.16 * abs(sin(t * 9 + i)) }),
  purple: () => ({ size: 0.3 }),
  'true-green': (i, t) => { const o = t / 1.5 + i * 0.12; return { ...at((i + floor(o) * 2) % TOYS.length), size: max(0.02, min(1, 4 * sin(PI * (o % 1)))) } },
  'true-purple': (i, t) => ({ size: 1 + 0.85 * max(0, sin(t * 1.4 - i * FIFTH)) }),
  vermilion: (i, t) => ({ x: 0.12 * sin(t * 2.4) * RANK[i], z: 0, y: TOYS.reduce((sum, o, n) => sum + (RANK[n] > RANK[i] ? o.high : 0), 0), turn: 0, roll: 0.05 * sin(t * 2.4 + RANK[i]) }),
  amber: (i, t) => ({ y: 3 + 0.22 * sin(t * 1.3 + i), turn: t * 0.5 + i }),
  lime: (i, t) => ({ y: 0.35 * abs(sin(t * 6)), roll: 0.24 * sin(t * 6 + (i % 2) * PI), turn: 0.6 * sin(t * 3 + i) }),
  teal: (i, t) => { const a = t * 0.9 + i * FIFTH; return { x: 4.3 * cos(a), z: 1.6 * sin(a), turn: -a, y: 0.14 * abs(sin(t * 8)) } },
  indigo: (i) => ({ x: RANK[i] * 2 - 4, z: 0, turn: 0, size: 0.3 + RANK[i] * 0.22 }),
  magenta: (i, t) => { const a = t * 1.2 + i * FIFTH; return { x: 3.8 * cos(a), y: 3.4 + 1.5 * sin(a), z: 1.2 * sin(a), turn: a } },
  'fake-red': (i, t) => { const k = t < 2.6 ? min(1, t / 1.2) : max(0, 1 - (t - 2.6)); return { x: TOYS[i].x * (1 - 0.55 * k), z: TOYS[i].z, turn: t < 2.6 ? 0 : TOYS[i].turn + PI } },
  'fake-yellow': (_, t) => ({ roll: t < 2.8 ? 0 : (PI / 2) * min(1, (t - 2.8) * 4) }),
  'fake-blue': (i, t) => ({ x: RANK[i] * 2 - 4 + 0.7 * sin(t * 0.9 + i * 2), z: 0.5 * sin(t * 1.3 + i * 3), turn: i * 1.3 + sin(t + i) }),
  nearly: (i, t) => { const steps = min(3, t / 0.7); return { x: TOYS[i].x + (i > 2 ? -0.35 : 0.35) * steps, y: steps < 3 ? 0.3 * abs(sin(steps * PI)) : 0, turn: steps < 3 ? 0 : TOYS[i].turn + PI } },
  mud: (i, t) => { const up = max(0, sin(min(1, t / 1.3) * PI)); return { x: TOYS[(i * 2 + 1) % TOYS.length].x, y: up * (3 + i * 0.7), roll: t < 1.3 ? t * 7 : i % 2 ? PI / 2 : 0, turn: i * 2 } },
  gold: (i, t) => { const a = t + i * FIFTH; const k = min(1, max(0, (3.4 - t) * 3)); return k ? { x: 3.4 * cos(a), y: 2.6 * k, z: 1.3 * sin(a), turn: a } : { roll: PI / 2 } },
}
function at(i: number): Pose { const { x, z, turn } = TOYS[i]; return { x, y: 0, z, turn, roll: 0, size: 1 } }
/** Where one of them is, so long after something was spilled: out of its place, and back into it when that has dried. */
export function pose(id: ShadeId | null, i: number, t: number): Pose {
  const was = at(i)
  if (!id || t <= 0 || t >= LASTS) return was
  const to = { ...was, ...MOVES[id](i, t) }
  const line = min(1, t / 0.5, (LASTS - t) / 0.7)
  const k = line * line * (3 - 2 * line)
  return Object.fromEntries((Object.keys(was) as (keyof Pose)[]).map((p) => [p, was[p] + (to[p] - was[p]) * k])) as Pose
}
