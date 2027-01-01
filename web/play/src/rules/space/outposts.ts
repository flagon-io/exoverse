/** Land off the earth: what can stand on it, and whose a whole planet is. */
import { z } from '../base/zod'
import { turned } from '../home/house'
import { type BodyId, onGlobe } from './planets'
import { FLAG } from '../base/flags'
import type { Point } from '../home/plan'
import { dice } from '../base/rough'

type Shape =
  | { form: 'round'; r: number; high: number }
  | { form: 'box'; w: number; d: number; high: number }
  /** One walks into it, by a door to the front that is twice so wide. */
  | { form: 'ring'; r: number; door: number; floor: number; high: number; /** What stands in there, as circles. */ inside: [u: number, v: number, r: number][] }
  /** Open at both ends; thick: how far what stands along the walls comes in. */
  | { form: 'tunnel'; w: number; d: number; thick: number; floor: number; high: number }
  | { form: 'flat'; r: number; floor: number }
  | { form: 'car'; r: number }
export type Kind = 'dome' | 'greenhouse' | 'solar' | 'drill' | 'dish' | 'pad' | 'tank' | 'rover' | 'lamp' | 'chair' | 'gnome' | 'flag'
export const KINDS: Record<Kind, { name: string; say: string; cost: number; shape: Shape }> = {
  dome: { name: 'Dome', say: 'a room with a view', cost: 400, shape: { form: 'ring', r: 15, door: 3, floor: 0.4, high: 16, inside: [[-8.5, -6, 3], [0, -10.5, 2.6], [9.5, -5, 2], [8.5, 4.5, 1.6], [-10, 3.5, 1.4]] } },
  greenhouse: { name: 'Greenhouse', say: 'salad, far from home', cost: 300, shape: { form: 'tunnel', w: 14, d: 26, thick: 4, floor: 0.4, high: 11 } },
  solar: { name: 'Solar panel', say: 'one runs one drill', cost: 120, shape: { form: 'box', w: 12, d: 7, high: 8 } },
  drill: { name: 'Drill', say: 'digs up rocks that sell, while you are away as well', cost: 250, shape: { form: 'round', r: 5, high: 24 } },
  dish: { name: 'Dish', say: 'for calling home', cost: 180, shape: { form: 'round', r: 3, high: 14 } },
  pad: { name: 'Landing pad', say: 'your ship waits on it', cost: 150, shape: { form: 'flat', r: 15, floor: 0.6 } },
  tank: { name: 'Water tank', say: 'shaken, not spilled', cost: 90, shape: { form: 'round', r: 4, high: 13 } },
  rover: { name: 'Rover', say: 'two seats, no roof, no rules', cost: 350, shape: { form: 'car', r: 5 } },
  lamp: { name: 'Lamp', say: 'for the long nights', cost: 30, shape: { form: 'round', r: 0.7, high: 11 } },
  chair: { name: 'Deck chair', say: 'with a parasol, for no reason at all', cost: 40, shape: { form: 'round', r: 2.4, high: 7 } },
  gnome: { name: 'Garden gnome', say: 'he brought his own air', cost: 15, shape: { form: 'round', r: 0.8, high: 4 } },
  flag: { name: 'Flag', say: 'only if you feel like it, and any way you like it', cost: 10, shape: { form: 'round', r: 0.9, high: 14 } },
}
export const ORDER = Object.keys(KINDS) as Kind[]
/** What fits in one outpost. */
export const MOST = 80
/** How far from the middle of the site one can build, in feet. */
export const FARTHEST = 60_000

const span = z.number().min(-FARTHEST).max(FARTHEST)
export const SPOT = z.strictObject({ x: span, z: span })
export const MODULE = z.strictObject({
  id: z.string().min(1).max(40),
  kind: z.enum(ORDER as [Kind, ...Kind[]]),
  x: span,
  z: span,
  turn: z.number().min(-360).max(360),
  /** Of a drill: when it was last emptied. */
  at: z.number().optional(),
  /** Of a flag: what is on it. */
  flag: FLAG.optional(),
})
export type Module = z.infer<typeof MODULE>
export const MODULES = z.array(MODULE).max(MOST)
export type Outpost = { site: string; on: BodyId; lat: number; lon: number; name: string; who: string; owner: string; /** Where its first thing went up, which is where one lands. */ x: number; z: number; modules: Module[] }

/** How much room something needs around its middle. */
export const roomOf = (kind: Kind) => { const s = KINDS[kind].shape; return 'r' in s ? s.r : Math.hypot(s.w, s.d) / 2 }
/** Its corners, or points around it: where the ground under it matters. */
export function feetOf(m: Pick<Module, 'kind' | 'x' | 'z' | 'turn'>): Point[] {
  const s = KINDS[m.kind].shape
  const all: Point[] = 'r' in s
    ? Array.from({ length: 12 }, (_, i): Point => [Math.cos((i * Math.PI) / 6) * s.r, Math.sin((i * Math.PI) / 6) * s.r])
    : [-0.5, 0, 0.5].flatMap((u) => [-0.5, 0, 0.5].map((v): Point => [u * s.w, v * s.d]))
  return [[0, 0] as Point, ...all].map((p) => turned(m.x, m.z, m.turn, p))
}
const local = (m: Module, x: number, z: number) => turned(0, 0, -m.turn, [x - m.x, z - m.z])
/** The floor of something at a spot over where it stands, or nothing. */
export function floorOf(m: Module, x: number, z: number): number | null {
  const s = KINDS[m.kind].shape
  if (!('floor' in s)) return null
  const [u, v] = local(m, x, z)
  return ('r' in s ? Math.hypot(u, v) <= s.r : Math.abs(u) <= s.w / 2 && Math.abs(v) <= s.d / 2) ? s.floor : null
}
/** Where someone as wide as that ends up who walks into something. */
export function pushed(m: Module, x: number, z: number, wide: number): Point {
  const s = KINDS[m.kind].shape
  if (s.form === 'flat' || s.form === 'car') return [x, z]
  const [u, v] = local(m, x, z)
  const out = (p: Point) => turned(m.x, m.z, m.turn, p)
  if (s.form === 'round') {
    const d = Math.hypot(u, v)
    return d >= s.r + wide ? [x, z] : out(d ? [(u / d) * (s.r + wide), (v / d) * (s.r + wide)] : [0, s.r + wide])
  }
  if (s.form === 'ring') {
    const d = Math.hypot(u, v)
    if (Math.abs(d - s.r) >= wide || (v > 0 && Math.abs(u) <= s.door - wide)) {
      const [a, b, r] = s.inside.find(([a, b, r]) => Math.hypot(u - a, v - b) < r + wide) ?? [0, 0, 0]
      const off = Math.hypot(u - a, v - b)
      return r && off ? out([a + ((u - a) / off) * (r + wide), b + ((v - b) / off) * (r + wide)]) : [x, z]
    }
    const to = d > s.r ? s.r + wide : s.r - wide
    return out([(u / d) * to, (v / d) * to])
  }
  const [a, b] = [s.w / 2, s.d / 2]
  // what is wider than the way through it doesn't get in at all
  if (s.form === 'tunnel' && wide < a - s.thick) {
    const far = Math.abs(u)
    if (Math.abs(v) >= b || far >= a + wide || far <= a - s.thick - wide) return [x, z]
    return out([Math.sign(u) * (far > a - s.thick / 2 ? a + wide : a - s.thick - wide), v])
  }
  const [i, j] = [a + wide - Math.abs(u), b + wide - Math.abs(v)]
  if (i <= 0 || j <= 0) return [x, z]
  return out(i < j ? [(u < 0 ? -1 : 1) * (a + wide), v] : [u, (v < 0 ? -1 : 1) * (b + wide)])
}

/** How high something reaches over where it stands, for whatever comes down on it. */
export function topOf(m: Module, x: number, z: number, wide: number) {
  const s = KINDS[m.kind].shape
  return s.form !== 'car' && Math.hypot(x - m.x, z - m.z) < roomOf(m.kind) + wide ? ('high' in s ? s.high : s.floor) : 0
}
/** What a drill makes in an hour, and how much it holds. */
const [HOURLY, FULL] = [15, 360]
/** Whether a drill gets a solar panel to itself. Without one it works by hand, more or less. */
export function powered(m: Module, all: Module[]) {
  const panels = all.filter((o) => o.kind === 'solar').length
  return all.filter((o) => o.kind === 'drill').findIndex((o) => o.id === m.id) < panels
}
export const dug = (m: Module, all: Module[], now: number) => Math.floor(Math.min(FULL, Math.max(0, ((now - (m.at ?? now)) / 3_600_000) * HOURLY * (powered(m, all) ? 1 : 1 / 3))))


// ---------- a whole planet ----------
/** A planet is held with that many outposts, and more than anybody else has; they only count when they are far apart. */
export const HOLDS = 5
const APART = Math.cos((15 * Math.PI) / 180)
/** How many of someone's outposts on one body count. */
export function footing(posts: Pick<Outpost, 'lat' | 'lon'>[]) {
  const kept: [number, number, number][] = []
  for (const { lat, lon } of posts) {
    const p = onGlobe(lat, lon)
    if (kept.every((q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2] < APART)) kept.push(p)
  }
  return kept.length
}
export type Standing = { who: string; owner: string; count: number }
/** Everyone on a body, the strongest first. */
export function standings(on: BodyId, posts: Outpost[]): Standing[] {
  const by = Map.groupBy(posts.filter((p) => p.on === on), (p) => p.who)
  return [...by].map(([who, all]) => ({ who, owner: all[0].owner, count: footing(all) })).sort((a, b) => b.count - a.count)
}
export function heldBy(on: BodyId, posts: Outpost[]): Standing | null {
  const [first, second] = standings(on, posts)
  return first && first.count >= HOLDS && first.count > (second?.count ?? 0) ? first : null
}

const [FRONT, BACK] = [['Camp', 'Port', 'Fort', 'Mount', 'Little', 'New', 'Upper', 'Lake'], ['Breakfast', 'Regret', 'Wobble', 'Leftovers', 'Maybe', 'Pancake', 'Overtime', 'Elbow', 'Thursday', 'Gravy', 'Nonsense', 'Backpack', 'Mitten', 'Teacup', 'Detour', 'Hiccup']]
/** What a place is called when somebody settles there; always the same for the same place. */
export function nameFor(site: string) {
  const roll = dice([...site].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 99_991, 7))
  return `${FRONT[Math.floor(roll() * FRONT.length)]} ${BACK[Math.floor(roll() * BACK.length)]}`
}
