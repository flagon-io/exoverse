/**
 * Places out there that a telescope made famous, as things to fly to and through. Where they are and how large is real; their shape
 * follows the pictures that Webb took. What one sees depends on the eyes one has: dust hides what is in it from ours, lets the near
 * infrared through, and glows by itself in the mid infrared. The stars in them are places like all the others: see systems.ts. Another one is an entry
 * here, with a line for each eye and the credit of its picture, and a shape in the shader of scene/space/sights.ts.
 */
import { toward } from './beyond'
import type { BodyId, V3 } from './planets'
import { dice } from '../base/rough'
import type { Part } from '../story/story'

export type Eye = 'plain' | 'near' | 'mid'
export const EYES: Record<Eye, { name: string; say: string; /** What has to be on the portal gun for it. */ needs?: Extract<Part, 'near' | 'mid'> }> = {
  plain: { name: 'Plain eyes', say: 'What you were born with' },
  near: { name: 'Near infrared', say: 'Dust gets thin, and what is behind it comes out', needs: 'near' },
  mid: { name: 'Mid infrared', say: 'Dust itself glows, and most stars go out', needs: 'mid' },
}
export const ALL_EYES = Object.keys(EYES) as Eye[]
/** Whether one can see like that yet. */
export const sees = (kit: readonly Part[], eye: Eye) => !EYES[eye].needs || kit.includes(EYES[eye].needs)
/** The eye after this one, of those that one has. */
export const nextEye = (kit: readonly Part[], eye: Eye): Eye => {
  const have = ALL_EYES.filter((e) => sees(kit, e))
  return have[(have.indexOf(eye) + 1) % have.length]
}

/** dust: thick stuff in its own shadow. lit: the same where stars shine on it. rim: its edge, where it boils off. haze: thin gas in front of and behind it. deep: what glows by itself further in. star: the many stars that are too far off for one's eyes. */
export type Paint = Record<'dust' | 'lit' | 'rim' | 'haze' | 'deep' | 'star', string>
export const PAINTS = ['dust', 'lit', 'rim', 'haze', 'deep', 'star'] as const
export type SightId = 'pillars' | 'cliffs' | 'ringnebula' | 'phantom' | 'cartwheel' | 'quintet'
export type Sight = {
  shape: 'pillars' | 'cliffs' | 'ring' | 'spiral' | 'wheel' | 'quintet'
  /** What there is to say about it, for each eye. */
  eyes: Record<Eye, string>
  paint: Record<Eye, Paint>
  /** Whose picture it was drawn after, as they want it said, and where the real one is to be seen. */
  credit: string
  source: string
}
export const SIGHTS: Record<SightId, Sight> = {
  pillars: {
    shape: 'pillars', source: 'https://esawebb.org/images/weic2216b/', credit: 'NASA, ESA, CSA, STScI; J. DePasquale, A. Koekemoer, A. Pagan (STScI)',
    eyes: { plain: 'Three dark towers. Whatever is in there keeps to itself', near: 'The towers are full of stars, and the red tips are new ones coming out', mid: 'The stars are gone. Only the dust is left, and it looks like a hand' },
    paint: {
      plain: { dust: '#2b1712', lit: '#8a5a34', rim: '#ffcf87', haze: '#2f8f94', deep: '#5c4a1c', star: '#ffe9c4' },
      near: { dust: '#5a1d10', lit: '#d9713a', rim: '#ffb35c', haze: '#2f5fd0', deep: '#8a3a4c', star: '#fff2dd' },
      mid: { dust: '#1c2a3c', lit: '#7f9ab5', rim: '#cfe2ee', haze: '#8a1f1c', deep: '#c9562a', star: '#ff9a6a' },
    },
  },
  cliffs: {
    shape: 'cliffs', source: 'https://esawebb.org/images/weic2205a/', credit: 'NASA, ESA, CSA, and STScI',
    eyes: { plain: 'The edge of a hollow that young stars have blown into a cloud', near: 'Hundreds of stars that nobody could see before, and steam coming off the ridge', mid: 'The ridge glows, and small stars show the dust they are still wrapped in' },
    paint: {
      plain: { dust: '#2a1418', lit: '#8a4a3c', rim: '#ffc48a', haze: '#3a74b8', deep: '#1c2f5c', star: '#e4ecff' },
      near: { dust: '#5c220e', lit: '#d9742c', rim: '#ffd08a', haze: '#2f78d8', deep: '#16305f', star: '#ffffff' },
      mid: { dust: '#3a1510', lit: '#b8482c', rim: '#ffb070', haze: '#3f5a86', deep: '#1a2236', star: '#ff8a62' },
    },
  },
  ringnebula: {
    shape: 'ring', source: 'https://esawebb.org/images/weic2320a/', credit: 'ESA/Webb, NASA, CSA, M. Barlow, N. Cox, R. Wesson',
    eyes: { plain: 'What a star like ours leaves behind. The small one in the middle did this', near: 'The ring is made of about twenty thousand little clumps, each as heavy as the earth', mid: 'Thin arcs around it, about ten of them. Something went around that star, again and again' },
    paint: {
      plain: { dust: '#b8281c', lit: '#e8803a', rim: '#b8e07a', haze: '#2fa0a8', deep: '#7a1c2c', star: '#ffffff' },
      near: { dust: '#c02a4a', lit: '#ff8a3a', rim: '#ffe08a', haze: '#2c6fe8', deep: '#6a1f6f', star: '#ffffff' },
      mid: { dust: '#4a3ab8', lit: '#e8b43a', rim: '#ff7a3a', haze: '#d8452c', deep: '#3f2a7a', star: '#ffd8b0' },
    },
  },
  phantom: {
    shape: 'spiral', source: 'https://esawebb.org/images/potm2208a/', credit: 'ESA/Webb, NASA & CSA, J. Lee and the PHANGS-JWST Team. Acknowledgement: J. Schmidt',
    eyes: { plain: 'A hundred billion suns, tidily arranged, and hard to find from home', near: 'The old stars come out between the arms', mid: 'The arms are strings of bubbles. Each hole was blown by stars that are gone' },
    paint: {
      plain: { dust: '#2a1a14', lit: '#ff6f9c', rim: '#ff8fb8', haze: '#6f9cff', deep: '#ffcf8a', star: '#ffffff' },
      near: { dust: '#5a2a18', lit: '#ffb27a', rim: '#ff7a4a', haze: '#d9a070', deep: '#fff0cc', star: '#ffffff' },
      mid: { dust: '#3a1010', lit: '#ff7a3a', rim: '#ffd070', haze: '#e8542c', deep: '#5fb8ff', star: '#a8dcff' },
    },
  },
  cartwheel: {
    shape: 'wheel', source: 'https://esawebb.org/images/weic2211a/', credit: 'NASA, ESA, CSA, STScI',
    eyes: { plain: 'A smaller one went straight through the middle, and the ring is still running outward', near: 'Every clump in the rim is a nest of new stars', mid: 'The spokes are dust, and they were there before the crash' },
    paint: {
      plain: { dust: '#2a1a1c', lit: '#7fa8ff', rim: '#cfe0ff', haze: '#5f8cff', deep: '#ffd79a', star: '#ffffff' },
      near: { dust: '#7a1f14', lit: '#ff7a3a', rim: '#ffd9a0', haze: '#4f7fff', deep: '#ffe6c0', star: '#ffffff' },
      mid: { dust: '#a82a14', lit: '#ff5a2c', rim: '#ffb060', haze: '#b0482c', deep: '#ff9a5c', star: '#a8dcff' },
    },
  },
  quintet: {
    shape: 'quintet', source: 'https://esawebb.org/images/weic2208a/', credit: 'NASA, ESA, CSA, and STScI',
    eyes: { plain: 'Called five, but it is four. The fifth only stands in front, seven times closer to home', near: 'They pull long tails of stars out of each other', mid: 'One comes in so fast that the gas between them has caught fire' },
    paint: {
      plain: { dust: '#2a1c16', lit: '#ffc48a', rim: '#ff8fa8', haze: '#b0a4c8', deep: '#ffe0a8', star: '#ffffff' },
      near: { dust: '#6a2814', lit: '#ffa060', rim: '#ff6a3a', haze: '#d9a070', deep: '#fff0cc', star: '#ffffff' },
      mid: { dust: '#5a1210', lit: '#ff6a3a', rim: '#ff3a2c', haze: '#c84a2c', deep: '#7fc0ff', star: '#a8dcff' },
    },
  },
}
export const isSight = (id: BodyId): id is SightId => id in SIGHTS

/** How a place lies in space: what is right, up and toward home there, as somebody at home sees it. */
export function lieOf(hours: number, up: number): [right: V3, up: V3, home: V3] {
  const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
  const unit = (a: V3) => a.map((v) => v / Math.hypot(...a)) as V3
  const away = toward(hours, up)
  const right = unit(cross(away, toward(0, 90)))
  return [right, cross(right, away), away.map((v) => -v) as V3]
}

const TURN = Math.PI * 2
/** One of the towers of the pillars: from its foot to its top, how wide it is at both, and how far it bends on the way. All in radii of the whole; x is to the right as seen from home, y is up, and z comes toward home. */
export const TOWERS: { foot: V3; top: V3; wide: number; tip: number; bend: number }[] = [
  { foot: [-0.48, -0.9, 0], top: [0.34, 0.86, 0.12], wide: 0.19, tip: 0.1, bend: -0.07 },
  { foot: [-0.08, -0.95, -0.12], top: [0.56, 0.4, -0.05], wide: 0.15, tip: 0.085, bend: 0.05 },
  { foot: [0.3, -1.05, 0.1], top: [0.72, -0.02, 0.2], wide: 0.12, tip: 0.07, bend: 0.04 },
]
/** A galaxy with two arms: where, how large, how often the arms go around, how far it is tipped away from whoever looks from home and which way, and how it turns. */
export type Whirl = { at: V3; r: number; winds: number; lean: number; way: number; spin: 1 | -1 }
export const WHIRLS: Partial<Record<SightId, Whirl[]>> = {
  phantom: [{ at: [0, 0, 0], r: 1, winds: 1.15, lean: 0.15, way: 0.4, spin: 1 }],
  cartwheel: [{ at: [-1.15, 0.42, 0.2], r: 0.25, winds: 0.8, lean: 0.5, way: 1, spin: 1 }, { at: [-1.2, -0.12, -0.1], r: 0.18, winds: 0.5, lean: 0.9, way: 2.2, spin: 1 }],
  quintet: [
    { at: [-0.14, 0.08, 0], r: 0.46, winds: 0.9, lean: 0.6, way: 0.5, spin: 1 }, { at: [0.17, 0.2, 0.12], r: 0.4, winds: 0.85, lean: 0.5, way: 2.1, spin: -1 },
    { at: [0.56, 0.64, -0.25], r: 0.38, winds: 0.95, lean: 0.45, way: 1.2, spin: 1 }, { at: [-0.64, -0.52, -0.1], r: 0.3, winds: 0.25, lean: 0.2, way: 0, spin: 1 },
  ],
}
/** The three ways of a whirl: along it, across it, and up from it. */
export const layOf = ({ lean, way }: Pick<Whirl, 'lean' | 'way'>): [V3, V3, V3] => {
  const [cl, sl, cw, sw] = [Math.cos(lean), Math.sin(lean), Math.cos(way), Math.sin(way)]
  return [[cw, sw, 0], [-sw * cl, cw * cl, sl], [sw * sl, -cw * sl, cl]]
}
/** Which way the wheel of the cartwheel lies. */
export const HUB: [V3, V3, V3] = [[0.84, 0, 0.5426], [0, 1, 0], [-0.5426, 0, 0.84]]
/** How high the ridge of the cliffs is at a spot. */
export const ridge = (x: number, z: number) => 0.02 + 0.2 * Math.sin(x * 3.1 + 0.7) + 0.13 * Math.sin(x * 7.3 + z * 2.2) - 0.32 * z

/** A star of such a place: young ones are blue. big says how bright it is, from 0 to 1. */
export type Nested = { at: V3; young: boolean; big: number }
/** How many stars one can go to there, at most. */
export const NEST = 3000
/** The stars in it, always the same ones, in radii of the whole. */
export function starsOf(id: SightId): Nested[] {
  const roll = dice([...id].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 1e9, 7))
  const bell = () => (roll() + roll() + roll() - 1.5) / 1.5
  const all: Nested[] = []
  const put = (x: number, y: number, z: number, young = roll() < 0.6, big = roll()) => void (all.length < NEST && all.push({ at: [x, y, z], young, big }))
  const field = (many: number) => { for (let i = 0; i < many; i++) put(bell() * 1.35, bell() * 1.35, bell() * 1.2) }
  const whirl = ({ at, r, winds, spin, ...lie }: Whirl, many: number) => {
    const [a, b, c] = layOf(lie)
    for (let i = 0; i < many; i++) {
      const loose = i % 3 === 0
      const k = loose ? 0.95 * roll() ** 1.4 : 0.1 + 0.9 * roll() ** 0.8
      const t = loose ? roll() * TURN : spin * (k * winds * TURN + (i % 2) * Math.PI) + bell() * 0.4
      const [x, y, z] = [Math.cos(t) * k * r, Math.sin(t) * k * r, bell() * 0.03 * r]
      put(...([0, 1, 2].map((j) => at[j] + a[j] * x + b[j] * y + c[j] * z) as V3), !loose)
    }
  }
  const { shape } = SIGHTS[id]
  if (shape === 'pillars') {
    // the ones that are being made, inside the towers
    for (const { foot, top, wide, bend } of TOWERS) for (let i = 0; i < 60; i++) {
      const k = 0.1 + 0.88 * roll()
      put(foot[0] + (top[0] - foot[0]) * k + bend * Math.sin(k * 5) + bell() * wide * 0.8, foot[1] + (top[1] - foot[1]) * k, foot[2] + (top[2] - foot[2]) * k + bell() * wide * 0.8, false)
    }
    field(900)
  } else if (shape === 'cliffs') {
    for (let i = 0; i < 160; i++) { const [x, z] = [bell() * 1.1, bell() * 0.5]; put(x, ridge(x, z) - 0.05 - 0.3 * roll(), z, false) }
    for (let i = 0; i < 700; i++) { const [x, z] = [bell() * 1.35, bell() * 1.1]; put(x, ridge(x, z) + 1.2 * roll(), z) }
    field(300)
  } else if (shape === 'ring') {
    // the one that did it, and the one next to it
    put(0, 0, 0, true, 1)
    put(0.02, 0.012, 0.01, false, 0.95)
    field(420)
  } else if (shape === 'wheel') {
    const [a, b] = HUB
    for (let i = 0; i < 1700; i++) { const [t, r] = [roll() * TURN, i % 6 ? 0.86 + bell() * 0.06 : 0.95 * roll()]; put(...([0, 1, 2].map((j) => a[j] * Math.cos(t) * r + b[j] * Math.sin(t) * r + bell() * 0.03) as V3), i % 6 > 0) }
    for (const w of WHIRLS[id]!) whirl(w, 350)
  } else for (const w of WHIRLS[id]!) whirl(w, shape === 'spiral' ? NEST : 720)
  return all
}
