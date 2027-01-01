/** What one can do with the things in a house, and where on them it happens. In feet from the middle of a thing and up from its foot. */
import type { Point } from './plan'
import type { Around } from './settle'

export type Use = 'tap' | 'shower' | 'bath' | 'flush' | 'spa' | 'sit' | 'lie' | 'cook' | 'fire' | 'machine' | 'snack' | 'watch' | 'water' | 'desk' | 'book' | 'raise' | 'locked' | 'jump' | 'pop' | 'tell' | 'power'
const USES: Record<string, Use> = {
  sink: 'tap', laundrysink: 'tap', faucet: 'tap', vanity: 'tap', shower: 'shower', tub: 'bath', toilet: 'flush', hottub: 'spa',
  sofa: 'sit', armchair: 'sit', windowseat: 'sit', deckchair: 'sit', swing: 'sit', pouf: 'sit', chair: 'sit', bistro: 'sit', stool: 'sit', gamer: 'sit', bench: 'sit', ottoman: 'sit', greenchair: 'sit', redchair: 'sit', tufted: 'sit', bed: 'lie',
  range: 'cook', fireplace: 'fire', washer: 'machine', dryer: 'machine', dishwasher: 'machine', fridge: 'snack', screen: 'watch', television: 'watch', monitor: 'desk', computer: 'power', wallpc: 'power', standdesk: 'raise', shelves: 'book', bookcase: 'book', whitecase: 'book', plant: 'water', hatch: 'locked', fibervault: 'locked',
  firepit: 'fire', patioheater: 'fire', grill: 'snack', outdoorkitchen: 'snack', popcorn: 'snack', sauna: 'sit', swingset: 'sit', hammock: 'lie', trampoline: 'jump', projector: 'watch', arcade: 'desk', cannon: 'pop', telescope: 'tell', aquarium: 'tell',
}
export const useOf = (kind: string): Use | undefined => USES[kind]
export type Size = { kind: string; w: number; d: number; h: number; look?: number; as?: Around }

export type Flow = {
  /** Where water leaves the pipe, and what it falls on. */
  from: [x: number, y: number, z: number]
  to: number
  wide: number
  /** What it gathers in: its sides, its floor, how high it stands when it is full, and how many seconds that takes. */
  basin?: { x: [number, number]; z: [number, number]; floor: number; full: number; long: number }
}
/** The bowl in the top of a vanity. */
export const bowl = (w: number, h: number, d: number) => {
  const [half, deep] = [Math.min(1.5, w * 0.7) / 2, (d * 0.62) / 2]
  return { x: [-half, half] as [number, number], z: [0.08 - deep, 0.08 + deep] as [number, number], floor: h - 0.48 }
}
/** Where the tap of a vanity stands: behind the bowl, and close enough to it. */
export const vanityTap = (w: number, h: number, d: number) => Math.max(-d / 2 + 0.2, bowl(w, h, d).z[0] - 0.25)
type Room = { x: [number, number]; z: [number, number]; floor: number }
/** The basin of a sink. One that is hardly any higher than a worktop hangs in it; any other has a cupboard of its own. */
export function basinOf({ kind, w, d, h, look, as }: Size): Room {
  if (kind === 'vanity') return bowl(w, h, d)
  if (kind === 'laundrysink') return { x: [0.14 - w / 2, w / 2 - 0.14], z: [0.5 - d / 2, d / 2 - 0.14], floor: h - 1.15 }
  // behind it there is a ledge for the tap, unless that stands somewhere by itself
  if (h < 1.5) return { x: [0.11 - w / 2, w / 2 - 0.11], z: [(as?.tap === false ? 0.11 : 0.46) - d / 2, d / 2 - 0.11], floor: -0.68 }
  return { x: [0.22 - w / 2, w / 2 - 0.22], z: [0.55 - d / 2, d / 2 - (look ? 0.16 : 0.32)], floor: h - 0.75 }
}
/** Where the water comes out of a sink that has a tap of its own. */
export const tapOf = ({ kind, w, d, h }: Size): [x: number, y: number, z: number] => (kind === 'vanity' ? [0, h + 0.44, vanityTap(w, h, d) + 0.46] : [0, h + 0.63, 0.72 - d / 2])
/** The room inside a tub. */
export const hollow = (w: number, d: number) => {
  const long = d > w
  const [u, v] = long ? [w / 2 - 0.28, d / 2 - 0.4] : [w / 2 - 0.4, d / 2 - 0.28]
  return { x: [-u, u] as [number, number], z: [-v, v] as [number, number], long }
}
export function flow(i: Size): Flow | null {
  const { kind, w, d, h, as } = i
  switch (kind) {
    case 'sink':
    case 'laundrysink': {
      const b = basinOf(i)
      const deep = (h < 1.5 ? 0 : h) - b.floor
      return { from: tapOf(i), to: b.floor, wide: 0.07, basin: { ...b, full: b.floor + deep * 0.6, long: 12 } }
    }
    case 'faucet':
      return { from: [0, h - 0.4, d / 2 - 0.15], to: as?.into ?? -0.66, wide: 0.07 }
    case 'vanity': {
      const b = bowl(w, h, d)
      return { from: tapOf(i), to: b.floor, wide: 0.06, basin: { ...b, full: h - 0.33, long: 9 } }
    }
    case 'tub': {
      const { x, z, long } = hollow(w, d)
      return { from: long ? [0, h + 0.26, -d / 2 + 0.6] : [-w / 2 + 0.6, h + 0.26, 0], to: 0.35, wide: 0.1, basin: { x, z, floor: 0.35, full: h - 0.3, long: 14 } }
    }
    case 'shower':
      return { from: [0, h - 0.2, d / 2 - 0.35], to: -3.2, wide: w * 0.7 }
  }
  return null
}

/** Where one sits or lies, and which way that faces, clockwise from the front of the thing. at: where one stood, as the thing has it. */
export function seat({ kind, w, d, h }: Size, at: Point): { x: number; y: number; z: number; turn: number } {
  if (kind === 'hottub') {
    // on the bench along the side one came from, facing the others
    const [u, v] = [at[0] / w, at[1] / d]
    const side = Math.abs(u) > Math.abs(v)
    const [x, z] = side ? [Math.sign(u) * (w / 2 - 1.1), 0] : [0, Math.sign(v || 1) * (d / 2 - 1.1)]
    // a front looks along z, and turning clockwise from above takes it to -x
    return { x, y: h - 1.75, z, turn: (Math.atan2(x, -z) * 180) / Math.PI }
  }
  if (kind === 'hammock') return { x: w * 0.2, y: h * 0.4, z: 0, turn: 90 }
  if (kind === 'trampoline') return { x: 0, y: h - 0.1, z: 0, turn: 0 }
  // on the bench on the side one came from, facing the other
  if (kind === 'sauna') { const i = Math.sign(at[0] || 1); return { x: i * (w / 2 - 1.1), y: 2.12, z: -0.2, turn: i * 90 } }
  if (kind === 'swingset') return { x: Math.sign(at[0] || 1) * w * 0.19, y: 1.75, z: 0, turn: 0 }
  if (kind === 'bed') return { x: Math.sign(at[0] || 1) * Math.min(w * 0.24, 1.6), y: h * 0.52, z: -d / 2 + 1.1, turn: 0 }
  const y = { sofa: h * 0.52, armchair: h * 0.52, deckchair: 1.05, swing: 1.6, chair: h * 0.53, bistro: 1.67, stool: 2.45, gamer: 1.75, greenchair: 1.75, redchair: 1.55, bench: h > 2 ? 1.58 : h }[kind] ?? h
  // one cushion of several
  const arm = kind === 'sofa' ? 0.5 : 0
  const n = kind === 'sofa' ? Math.max(1, Math.round((w - 1) / 1.9)) : kind === 'bench' || kind === 'ottoman' || kind === 'tufted' ? Math.max(1, Math.round(w / 2)) : 1
  const each = (w - 2 * arm) / n
  const i = Math.max(0, Math.min(n - 1, Math.floor((at[0] + w / 2 - arm) / each)))
  return { x: n > 1 ? -w / 2 + arm + (i + 0.5) * each : 0, y, z: kind === 'sofa' ? 0.25 : 0, turn: 0 }
}

/** The screen one works at from a chair: the nearest in front of it that stands on a desk, not one that hangs above the others. */
export function screenOf<S extends Size & { x: number; y: number; z: number; turn: number }>(chair: S, all: S[]): S | null {
  const how = (s: S) => {
    const [a, u, v] = [(chair.turn * Math.PI) / 180, s.x - chair.x, s.z - chair.z]
    const [x, z] = [u * Math.cos(a) + v * Math.sin(a), v * Math.cos(a) - u * Math.sin(a)]
    const up = s.y - chair.y
    return z > 0.5 && z < 6 && Math.abs(x) < z * 0.8 && up > 1.8 && up < 4 ? Math.hypot(x, z) + Math.abs(x) : 1e9
  }
  const best = all.filter((s) => s.kind === 'monitor').sort((a, b) => how(a) - how(b))[0]
  return best && how(best) < 1e9 ? best : null
}

/** How long something runs by itself, in seconds. */
export const RUNS: Record<string, number> = { washer: 40, dryer: 40, dishwasher: 40 }
/** What is shut has to say, until there is a way to open it. */
export const LOCKED: Record<string, string[]> = { fibervault: ['Bolted shut. All the internet of the street runs through here', 'Bolted shut. Your house gets one thin strand of it. There are a hundred and forty-three', 'Bolted shut, with bolts that have five sides. Somebody expected you'] }
/** What comes off or out of something, where that isn't whatever was in the fridge. */
export const SERVED: Record<string, string[]> = {
  grill: ['Ribs. They took nine hours, or one press of a key', 'A burger with lines on it. That is how you know', 'Corn, a little black. On purpose', 'Smoked cheese. Nobody asked for it, and now it is gone'],
  outdoorkitchen: ['Skewers, one side done', 'Grilled pineapple. Fight about it later', 'A steak the size of the plate', 'Toast. All this, for toast'],
  popcorn: ['Popcorn, with butter', 'Popcorn. Most of it is on the floor', 'Popcorn, and the one that didn’t'],
}
/** What one sees in it. */
export const TELLS: Record<string, string[]> = {
  telescope: ['The moon. Somebody left a flag', 'A star. It may be gone by now', 'Your neighbor, looking back', 'Something blinks, and stops when you look', 'Dust on the lens. A whole galaxy of it'],
  aquarium: ['They think it is food time. It is always food time', 'The orange one is in charge', 'One of them lives in the castle. The others pay rent'],
}
export const SNACKS = ['Leftover pizza, cold. Perfect', 'A pickle', 'String cheese', 'Something in foil. Best left alone', 'Orange juice, from the carton', 'Half a burrito', 'The good yogurt. It was not yours']
