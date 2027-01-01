/**
 * What comes out of the back of a ship. It is always fire, and each fuel has one of its own, so that anybody can tell from the ground how far
 * somebody has got: sunlight is a bush of short gold flames; moon metal a long blue jet with a row of bright knots in it, paler with every stage;
 * frostfire is two flames that wind around each other, until the third stage makes one of them; and oddium burns dark, with a rim that goes through all the colors.
 * All of it is flat shapes one inside the other, and none of them holds still. The outer ones only show their far side, so the inner ones lie in front of them.
 */
import * as T from 'three'
import { still } from '@/scene/earth/land'

const INK = '#1d1a33'
const c = (s: string) => new T.Color(s)
/** For whoever would rather have it calm. */
const calm = typeof matchMedia === 'undefined' ? { matches: false } : matchMedia('(prefers-reduced-motion: reduce)')
const clamp = (v: number) => Math.max(0, Math.min(1, v))
/** The colors of moon metal, from the inside out, at each of the three stages. */
const METAL = [['#cfe4ff', '#4f8bff', '#2a4fd6'], ['#ecfaff', '#8fe0ff', '#4aa8f5'], ['#ffffff', '#f0fbff', '#bfe6ff']].map((all) => all.map(c))
/** And the lamp on the dashboard, for the ones that hold still. */
const [GOLD, EMBER, ICE, WHITE, ORANGE, HOT] = ['#ffc93f', '#ff8a2f', '#7fdcff', '#ffffff', '#ff9b2e', '#ffe27a'].map(c)
/** How far each of them reaches for as much of a push. */
const REACHES = [2.7, 5.2, 4.8, 5.2]
export type Fires = ReturnType<typeof buildFires>

/** at: where the hole is that it comes out of. It points along z. */
export function buildFires(at: [number, number, number]) {
  const root = new T.Group()
  root.position.set(...at)
  root.visible = false
  const made: { dispose: () => void }[] = []
  const paint = (color: string | T.Color, side: T.Side = T.BackSide) => { const m = still(new T.MeshBasicMaterial({ color, side })); made.push(m); return m }
  const mesh = (g: T.BufferGeometry, m: T.Material) => { made.push(g); return new T.Mesh(g, m) }
  /** All that licks, to be moved once a frame. */
  type Lick = { g: T.BufferGeometry; r: number; long: number; wild: number; seed: number; /** It winds around the middle: how far off, from which side, and how many times. */ wind?: [number, number, number] }
  const [AROUND, ALONG] = [16, 12]
  /** How wide a flame is, by how far along it: it leaves the can narrow, swells, and runs out in a point. */
  const belly = (k: number) => (0.62 + 0.38 * Math.sin(Math.min(1, k / 0.24) * Math.PI * 0.5)) * (1 - k ** 1.9)
  /** A tongue of fire, that waves more the farther it is from where it starts. wild: how much. seed: those that belong together have the same. */
  const lick = (into: Lick[], r: number, long: number, wild: number, seed = 0, wind?: Lick['wind']) => {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.BufferAttribute(new Float32Array((AROUND + 1) * (ALONG + 1) * 3), 3).setUsage(T.DynamicDrawUsage))
    const faces: number[] = []
    for (let i = 0; i < ALONG; i++) for (let j = 0; j < AROUND; j++) { const a = i * (AROUND + 1) + j; const b = a + AROUND + 1; faces.push(a, a + 1, b, a + 1, b + 1, b) }
    g.setIndex(faces)
    // wide enough for whatever it does, so that it needn't be measured again
    g.boundingSphere = new T.Sphere(new T.Vector3(0, 0, long / 2), long + r * 2)
    into.push({ g, r, long, wild, seed, wind })
    return g
  }
  const wave = ({ g, r, long, wild, seed, wind }: Lick, time: number) => {
    const p = g.getAttribute('position') as T.BufferAttribute
    const t = calm.matches ? 0 : time
    for (let i = 0, n = 0; i <= ALONG; i++) {
      const k = i / ALONG
      const [off, side] = wind ? [wind[0] * Math.sin(Math.PI * Math.min(1, 0.3 + k * 0.62)), wind[1] + k * long * wind[2] * Math.PI * 2] : [0, 0]
      const [x, y] = [Math.cos(side) * off + Math.sin(t * 9 - k * 6 + seed) * wild * k * k * 0.5, Math.sin(side) * off + Math.cos(t * 7.3 - k * 5 + seed * 2) * wild * k * k * 0.5]
      for (let j = 0; j <= AROUND; j++, n++) {
        const a = ((j % AROUND) / AROUND) * Math.PI * 2
        const w = r * belly(k) * (1 + wild * k * (0.75 * Math.sin(a * 3 + seed - t * 5 + k * 5) + 0.5 * Math.sin(a * 2 - seed + t * 13 - k * 11)))
        p.setXYZ(n, x + Math.cos(a) * w, y + Math.sin(a) * w, k * long * (1 + 0.1 * wild * Math.sin(t * 17 + seed * 3)))
      }
    }
    p.needsUpdate = true
  }
  /** stage: from 0 to 2, and anything in between. */
  type Fire = { root: T.Group; tick: (stage: number, power: number, time: number, sun: number) => T.Color }
  const kinds: (() => Fire)[] = [
    // sunlight: a bush of short flames, as on a stove. The less sun there is, the smaller and redder they get, and in the end they cough
    () => {
      const g = new T.Group()
      const all: Lick[] = []
      const [core, gold, glow, ink] = [paint('#fffbe0', T.FrontSide), paint(GOLD), paint('#ff9b2e'), paint(INK)]
      const bush = Array.from({ length: 7 }, (_, i) => {
        const [r, long, a] = i ? [0.62, 0.72 + 0.2 * Math.sin(i * 2.4), (i / 6) * Math.PI * 2] : [1.02, 1.2, 0]
        const o = new T.Group()
        const seed = i * 1.9
        o.add(mesh(lick(all, r + 0.13, long * 1.05, 0.42, seed), ink), mesh(lick(all, r, long, 0.42, seed), glow), mesh(lick(all, r * 0.74, long * 0.78, 0.42, seed), gold), mesh(lick(all, r * 0.42, long * 0.5, 0.42, seed), core))
        if (i) { o.position.set(Math.cos(a) * 0.86, Math.sin(a) * 0.86, 0); o.rotation.set(-Math.sin(a) * 0.05, Math.cos(a) * 0.05, 0) }
        g.add(o)
        return o
      })
      return { root: g, tick(_, __, time, sun) {
        for (const l of all) wave(l, time)
        const much = clamp(sun)
        gold.color.copy(EMBER).lerp(GOLD, much)
        glow.color.set('#d9482a').lerp(ORANGE, much)
        const cough = sun < 0.4 && !calm.matches ? 0.7 + 0.3 * Math.sign(Math.sin(time * 9) + Math.sin(time * 5.3)) : 1
        bush.forEach((o, i) => o.scale.setZ((0.4 + 0.6 * much + 0.25 * clamp(sun - 1)) * cough * (calm.matches ? 1 : 1 + 0.2 * Math.sin(time * (8 + i) + i * 2))))
        return gold.color
      } }
    },
    () => {
      const g = new T.Group()
      const all = [paint('#ffffff', T.FrontSide), paint('#4f8bff'), paint('#2a4fd6')]
      const licks: Lick[] = []
      g.add(mesh(lick(licks, 1.6, 1.03, 0.2), paint(INK)), mesh(lick(licks, 1.44, 1, 0.2), all[2]), mesh(lick(licks, 1.02, 0.84, 0.2), all[1]))
      // it is pressed so hard that it shines in knots, one behind the other
      const knots = [0, 1, 2, 3].map((i) => { const o = mesh(new T.LatheGeometry([[0, -1], [1, 0], [0, 1]].map(([x, y]) => new T.Vector2(x, y)), 18).rotateX(Math.PI / 2), all[0]); const r = 0.62 - i * 0.12; o.scale.set(r, r, 0.105 - i * 0.012); o.position.z = 0.12 + i * 0.165; g.add(o); return { o, r } })
      return { root: g, tick(stage, _, time) {
        for (const l of licks) wave(l, time)
        knots.forEach(({ o, r }, i) => { const k = calm.matches ? 1 : 1 + 0.14 * Math.sin(time * 21 - i * 1.7); o.scale.x = o.scale.y = r * k; o.visible = i < 2.5 + stage })
        const i = Math.min(1, Math.floor(stage))
        all.forEach((m, n) => m.color.copy(METAL[i][n]).lerp(METAL[i + 1][n], stage - i))
        return all[1].color
      } }
    },
    // frostfire: long flames and short ones, one warm and one cold by turns, wound around each other
    () => {
      const g = new T.Group()
      const [two, one] = [new T.Group(), new T.Group()]
      const [apart, whole]: Lick[][] = [[], []]
      const [warm, cold, hot, icy, ink, ice] = [paint(EMBER), paint(ICE), paint(HOT, T.FrontSide), paint(WHITE, T.FrontSide), paint(INK), paint(ICE)]
      for (let i = 0; i < 6; i++) {
        const [big, a, seed] = [i < 2, i < 2 ? i * Math.PI : 0.8 + ((i - 2) * Math.PI) / 2, i * 2.3]
        const [r, long, wind]: [number, number, Lick['wind']] = big ? [0.86, 1, [0.72, a, 0.85]] : [0.56, 0.66, [0.98, a, 0.85]]
        two.add(mesh(lick(apart, r + 0.13, long * 1.03, 0.3, seed, wind), ink), mesh(lick(apart, r, long, 0.3, seed, wind), i % 2 ? cold : warm), mesh(lick(apart, r * 0.5, long * 0.66, 0.3, seed, wind), i % 2 ? icy : hot))
      }
      one.add(mesh(lick(whole, 1.63, 1.03, 0.3), ink), mesh(lick(whole, 1.48, 1, 0.3), ice), mesh(lick(whole, 1.0, 0.82, 0.3), icy))
      g.add(two, one)
      let [turn, last] = [0, 0]
      return { root: g, tick(stage, _, time) {
        const past = Math.min(0.1, Math.max(0, time - last))
        last = time
        // they turn faster and faster, and then there is one
        turn -= calm.matches ? 0 : past * (2.2 + 3.4 * stage)
        two.rotation.z = turn
        const same = clamp((stage - 1.35) / 0.5)
        warm.color.copy(EMBER).lerp(ICE, same)
        hot.color.copy(HOT).lerp(WHITE, same)
        two.scale.set(1 - 0.5 * same, 1 - 0.5 * same, 1)
        two.visible = same < 0.98
        one.visible = same > 0.02
        one.scale.set(same, same, 0.4 + 0.6 * same)
        if (two.visible) for (const l of apart) wave(l, time)
        if (one.visible) for (const l of whole) wave(l, time)
        return stage > 1.6 ? WHITE : EMBER
      } }
    },
    // oddium: a dark fire. Each of its tongues has a rim of another color, and they all go around
    () => {
      const g = new T.Group()
      const licks: Lick[] = []
      const [ink, black] = [paint(INK), paint('#120e1c', T.FrontSide)]
      const rims = Array.from({ length: 7 }, (_, i) => {
        const [r, long, a, seed] = [i ? 0.8 : 1.3, i ? 0.66 + 0.16 * Math.sin(i * 2.4) : 1, (i / 6) * Math.PI * 2, i * 1.7]
        const rim = paint('#ff5fa8')
        const o = new T.Group().add(mesh(lick(licks, r + 0.26, long * 1.06, 0.36, seed), ink), mesh(lick(licks, r + 0.12, long * 1.03, 0.36, seed), rim), mesh(lick(licks, r * 0.8, long * 0.9, 0.36, seed), black))
        if (i) { o.position.set(Math.cos(a) * 0.95, Math.sin(a) * 0.95, 0); o.rotation.set(-Math.sin(a) * 0.05, Math.cos(a) * 0.05, 0) }
        g.add(o)
        return rim
      })
      return { root: g, tick(stage, _, time) {
        for (const l of licks) wave(l, time)
        // slowly enough to have a name for each
        rims.forEach((m, i) => m.color.setHSL((i / 7 + (calm.matches ? stage * 0.18 : time * 0.11)) % 1, 1, 0.62))
        return rims[0].color
      } }
    },
  ]
  const lit: (Fire | undefined)[] = []
  let [color, was] = [EMBER, NaN]
  return {
    root,
    dispose: () => made.forEach((m) => m.dispose()),
    /** power: how hard the ship pushes, from 0 to 3; from 1.4 on the afterburner opens. sun: how much there is of it, 1 at home. Returns the color of it, for the lamp inside. */
    tick(time: number, now: { power: number; fuel: number; sun: number; hidden: boolean }): T.Color {
      // most ships only stand around, and nobody needs the shape of a fire that isn't lit
      if (!(root.visible = now.power > 0.04 && !now.hidden) && was === now.fuel) return color
      was = now.fuel
      const fire = (lit[now.fuel] ??= kinds[now.fuel]())
      if (fire.root.parent !== root) root.clear(), root.add(fire.root)
      const stage = clamp((now.power - 1.4) / 1.5) * 2
      const breath = calm.matches ? 1 : 1 + 0.035 * Math.sin(time * 9)
      root.scale.set(0.6 + now.power * 0.28, 0.6 + now.power * 0.28, (1.2 + now.power * REACHES[now.fuel]) * breath)
      return (color = fire.tick(stage, now.power, time, now.sun))
    },
  }
}
