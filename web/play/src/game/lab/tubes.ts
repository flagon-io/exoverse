/**
 * The six tubes that feed the ring, and the desk with their taps. One looks at a tap and turns it on or off, and sees what runs: down the tube, into the one pipe in front of them, and through it into the ring. Until somebody has a color, nothing on
 * its tube or its handle says that there is one.
 * Several at once mix. What comes of it, and where everything stands, is in rules/lab/pipes.ts and rules/things/palette.ts; what the ring does with it is in labring.ts.
 */
import * as T from 'three'
import { BOWL, DESK, STILL, tapAt, TUBE, TUBES } from '@/rules/lab/machine'
import { runs } from '@/rules/lab/pipes'
import { hasDrop, mixes, SHADES } from '@/rules/things/palette'
import { turned } from '@/rules/home/house'
import type { Item } from '@/rules/home/layout'
import type { Point } from '@/rules/home/plan'
import { NICHE, polar } from '@/rules/lab/labplan'
import type { Corner } from '@/engine/paint/solid'
import { box } from '@/scene/kit/kit'
import { thing } from '@/scene/space/surface'
import { type Around, lit } from '@/game/places/towns'
import { fill, glass } from '@/state/palette'
import { letGo, setHud } from '@/state/game'
import { story } from '@/state/story'
import { pouring, startPour } from './gold'
import { along, ease, lamp, noise, paint, run, seat } from './labkit'

const [NAVY, DEEP, INK, BRASS, CREAM, STEEL, DRY] = ['#3a4478', '#262c52', '#1d1a2e', '#e0a549', '#f1e6cf', '#aeb9c9', '#4a5380'].map(paint)
/** Across the front of the row runs one pipe that all of them drain into, around the corner and into the side of the ring: what is in it is what they make together. */
const [LOW, OUT, RUN] = [6.5, 0.35, 5.3]
const HEAD = { y: 21, z: -5.7 }
/** How high what comes from the Still runs over them. */
const OVER = 13.1
/** Where a pipe goes along the side of the niche. */
const SIDE = NICHE.half - 1.5

type Hooks = Pick<Around, 'sound' | 'eyes'> & { root: T.Object3D; /** What the tarpaulin hides. */ hidden: T.Object3D; /** Where they stand. */ bank: Item; /** From the plan of the machine into the hall. */ ring: (p: Point) => Point; say: (text: string) => void; /** Whether the Still runs. */ alive: () => boolean }
export function buildTubes({ sound, eyes, root, hidden, bank, ring, say, alive }: Hooks) {
  const own = seat(new T.Group(), bank)
  root.add(own)
  const world = (u: number, y: number, z: number): Corner => { const [x, w] = turned(bank.x, bank.z, bank.turn, [u, z]); return [x, y, w] }
  const k = bank.x < 0 ? -1 : 1
  /** From their end of it to the corner in the niche. Next to it that is straight; from anywhere else it goes up, and along the wall under the gallery. */
  const over = (y: number, z: number): [out: Corner[], inside: Corner[]] => {
    const end = world(-k * (bank.w / 2 + 0.2), y, z)
    const deg = (Math.atan2(Math.abs(end[0]), end[2]) * 180) / Math.PI
    const near = deg > 145 && Math.hypot(end[0], end[2]) > 33
    const [r, up] = [37.9, y === LOW ? 13.6 : 14.6]
    const along_ = (e: number): Corner => { const [x, w] = polar(k * e, r); return [x, up, w] }
    const [, back] = ring([0, y === LOW ? -3.5 : HEAD.z])
    const h = near ? y : up
    const mouth: Corner = [k * SIDE, h, -37]
    return [near ? [end, mouth] : [end, [end[0], up, end[2]], ...[0, 0.25, 0.5, 0.75, 1].map((n) => along_(deg + (153 - deg) * n)), mouth], [mouth, [k * SIDE, h, back]]]
  }
  const [low, high] = [over(LOW, OUT), over(OVER, TUBE.z)]
  const inside: Corner[] = (() => { const h = low[1][0][1]; const [x, z] = ring([k * (Math.sqrt(9.6 ** 2 - (h - 11) ** 2) + 0.7), -3.5]); return [...low[1], [x, h, z]] })()
  const far = world(k * RUN, LOW, OUT)
  const WAY = TUBES.map(({ u }): Corner[] => [world(u, LOW, TUBE.z + 0.6), world(u, LOW, OUT), ...low[0], ...inside.slice(1)])
  own.add(thing((q) => {
    const [w, d] = [bank.w, bank.d]
    box(q, -w / 2, 0, -d / 2, w, 0.35, d, DEEP); box(q, -w / 2, 0.35, -d / 2, w, 12.2, 0.2, NAVY); box(q, -w / 2 - 0.1, 12.5, -d / 2, w + 0.2, 0.3, 0.5, BRASS)
    for (const { u } of TUBES) {
      q.add(new T.CylinderGeometry(0.8, 0.84, TUBE.from - 0.35, 20).translate(u, (TUBE.from + 0.35) / 2, TUBE.z), NAVY, 40)
      for (const y of [TUBE.from, 8.4, TUBE.to]) q.add(new T.CylinderGeometry(0.85, 0.85, 0.3, 24).translate(u, y, TUBE.z), BRASS, 40)
      q.add(new T.LatheGeometry([[0.82, 0], [0.76, 0.4], [0.42, 0.7], [0.38, 0.9]].map(([a, b]) => new T.Vector2(a, b)), 20).translate(u, TUBE.to + 0.1, TUBE.z), CREAM, 40)
      run(q, [[u, OVER, TUBE.z], [u, TUBE.to + 0.8, TUBE.z]], 0.24, STEEL, INK, false)
    }
    run(q, [[-w / 2 - 0.2, OVER, TUBE.z], [w / 2 - 0.4, OVER, TUBE.z]], 0.36, STEEL, INK)
    // the desk
    const { u, z, top } = DESK
    box(q, u - DESK.w / 2, 0.35, z - DESK.d / 2, DESK.w, top - 0.6, DESK.d, NAVY); box(q, u - DESK.w / 2 + 0.25, 0.4, z + DESK.d / 2, DESK.w - 0.5, 0.3, 0.06, DEEP)
    box(q, u - DESK.w / 2 - 0.15, top - 0.25, z - DESK.d / 2 - 0.15, DESK.w + 0.3, 0.25, DESK.d + 0.3, BRASS)
    for (let i = 0; i < 6; i++) { box(q, tapAt(i) - 0.5, 0.95, z + DESK.d / 2, 1, 1.75, 0.07, paint('#4a5590')); q.add(new T.CylinderGeometry(0.34, 0.4, 0.2, 18).translate(tapAt(i), top + 0.1, z + 0.1), INK, 40); q.add(new T.CylinderGeometry(0.2, 0.26, 0.5, 14).translate(tapAt(i), top + 0.4, z + 0.1), BRASS, 40) }
    q.add(new T.LatheGeometry([[0.5, 0], [0.42, 0.14], [0.14, 0.24], [0.14, 0.42], [0.34, 0.6]].map(([a, b]) => new T.Vector2(a, b)), 20).translate(BOWL.u, top, z + 0.1), BRASS, 40)
    // the glass stands in a brass hoop, like a globe
    q.add(new T.TorusGeometry(BOWL.r + 0.06, 0.05, 8, 36).translate(BOWL.u, top + 0.6 + BOWL.r, z + 0.1), BRASS, 60); q.add(new T.SphereGeometry(0.11, 12, 8).translate(BOWL.u, top + 0.72 + BOWL.r * 2, z + 0.1), BRASS, 80)
  }))
  // from the Still: along the back of the niche, and out around the corner over all of them
  const [headX, headZ] = ring([STILL.u, HEAD.z])
  root.add(thing((q) => run(q, high[0], 0.36, STEEL, INK)))
  hidden.add(thing((q) => { const [a, b] = high[1]; run(q, [a, b, [b[0], HEAD.y, headZ], [headX, HEAD.y, headZ]], 0.36, STEEL, INK) }))
  const clear = lamp('#d6efff', 0.16)
  const tubes = TUBES.map(({ of, u }, i) => {
    const { z } = TUBE
    const c = paint(SHADES[of].color)
    const wet = lit((q) => q.add(new T.CylinderGeometry(0.63, 0.63, 1, 24).translate(0, 0.5, 0), c, 60))
    wet.position.set(u, TUBE.from, z)
    const top = lit((q) => q.add(new T.CylinderGeometry(0.63, 0.63, 0.12, 24), c.clone().lerp(paint('#ffffff'), 0.55), 60))
    const wall = new T.Mesh(new T.CylinderGeometry(TUBE.r, TUBE.r, TUBE.to - TUBE.from, 24, 1, true).translate(u, (TUBE.from + TUBE.to) / 2, z), clear)
    wall.renderOrder = 2
    // one line of light down the glass, which says that it is glass
    const shine = lit((q) => box(q, u + 0.3, TUBE.from + 0.5, z + TUBE.r - 0.08, 0.09, TUBE.to - TUBE.from - 1, 0.03, paint('#eefaff'), false))
    const stub: Corner[] = [[u, LOW, z + 0.55], [u, LOW, OUT]]
    const [on, off] = [lit((q) => run(q, stub, 0.24, c, INK, false)), thing((q) => run(q, stub, 0.24, DRY, INK, false))]
    const beads = [0, 1].map(() => lit((q) => q.add(new T.SphereGeometry(0.44, 14, 10), c.clone().lerp(paint('#ffffff'), 0.45), 90)))
    const air = Array.from({ length: 4 }, (_, n) => lit((q) => q.add(new T.SphereGeometry(0.1 + noise(i * 7 + n) * 0.09, 8, 6), c.clone().lerp(paint('#ffffff'), 0.75), 90)))
    // its tap: a handle with a knob in its color, which leans to whoever has opened it
    const tap = new T.Group()
    tap.position.set(tapAt(i), DESK.top + 0.6, DESK.z + 0.1)
    const [plain, mine] = [true, false].map((blank) => thing((q) => { q.add(new T.CylinderGeometry(0.1, 0.13, 0.95, 10).translate(0, 0.48, 0), STEEL, 60); q.add(new T.CylinderGeometry(0.17, 0.17, 0.1, 12).translate(0, 0.92, 0), BRASS, 40); q.add(new T.SphereGeometry(0.29, 28, 20).scale(1, 1.15, 1).translate(0, 1.22, 0), blank ? STEEL : c, 90) }))
    tap.add(plain, mine)
    // shadows are too coarse for something so small
    tap.traverse((o) => { o.receiveShadow = false })
    // the lamp under it, in its color for as long as it is open, and a dark one for as long as nobody has any
    const light = lit((q) => box(q, tapAt(i) - 0.26, 1.35, DESK.z + DESK.d / 2, 0.52, 1.35, 0.13, c, false))
    const dark = thing((q) => box(q, tapAt(i) - 0.26, 1.35, DESK.z + DESK.d / 2, 0.52, 1.35, 0.12, INK, false))
    own.add(wet, top, wall, shine, on, off, ...air, tap, light, dark)
    root.add(...beads)
    return { of, u, wet, top, on, off, beads, air, plain, mine, tap, light, dark, high: -1 }
  })
  const mix = lamp('#ffffff')
  const all_: Corner[] = [far, ...low[0], ...inside.slice(1)]
  const [main, idle, rest] = [lit((q) => run(q, all_, 0.34, paint('#ffffff'), INK)), thing((q) => run(q, [far, ...low[0]], 0.34, DRY, INK)), thing((q) => run(q, inside, 0.34, DRY, INK))]
  root.add(main, idle)
  hidden.add(rest)
  const runny: T.MeshBasicMaterial[] = []
  main.traverse((o) => { if (o instanceof T.Mesh) runny.push(o.material as T.MeshBasicMaterial) })
  const drop = new T.Mesh(new T.SphereGeometry(BOWL.r * 0.84, 20, 14), mix)
  const bowl = new T.Mesh(new T.SphereGeometry(BOWL.r, 22, 16), clear)
  // and shines at one spot
  const glint = lit((q) => { for (const [a, w] of [[0, 0.17], [0.62, 0.06]]) q.add(new T.SphereGeometry(w, 12, 8).scale(0.55, 1, 0.3).rotateZ(-0.75 + a * 0.4).translate(-0.27 - a * 0.22, 0.29 - a * 0.42, 0.44 - a * 0.05), paint('#ffffff'), 90) })
  own.add(glint)
  glint.position.set(BOWL.u, DESK.top + 0.6 + BOWL.r, DESK.z + 0.1)
  for (const o of [drop, bowl]) { o.position.set(BOWL.u, DESK.top + 0.6 + BOWL.r, DESK.z + 0.1); own.add(o) }
  bowl.renderOrder = 2

  /** Which one is looked at: a tap, or 6 for the glass. Whoever looks past all of them means the closest. */
  function looked(): number {
    const me = eyes()
    const [u, v] = turned(0, 0, -bank.turn, [me.x - bank.x, me.z - bank.z])
    const [du, dv] = turned(0, 0, -bank.turn, [-Math.sin(me.yaw), -Math.cos(me.yaw)])
    const at = dv < -0.2 ? u + (du / dv) * (DESK.z - v) : u
    const all = [...TUBES.map((_, i) => tapAt(i)), BOWL.u]
    const off = all.map((o) => Math.abs(o - (at < all[0] - 1.6 || at > all[6] + 1.6 ? u : at)))
    return off.indexOf(Math.min(...off))
  }
  // while gold is on, the machine drinks from them: up out of the tubes, along the pipe over them, and into its top
  const UP = TUBES.map(({ u }): Corner[] => [world(u, TUBE.to, TUBE.z), world(u, OVER, TUBE.z), ...high[0], ...high[1], [high[1][1][0], HEAD.y, headZ], [headX, HEAD.y, headZ]])
  let cooks: ReturnType<typeof startPour> | null = null
  const name = (i: number) => SHADES[TUBES[i].of].name.toLowerCase()
  const have = (i: number) => alive() && hasDrop(story(), TUBES[i].of)
  /** The one that is looked at, and for how much longer that counts: whoever asks for the hint doesn't do so in every frame. */
  let [seen, still_] = [-1, 0]
  return {
    hint(): string {
      const i = (seen = looked())
      still_ = 0.4
      if (cooks) return i === 6 ? 'Empty. All six have somewhere else to be' : cooks.hint(TUBES[i].of)
      if (i === 6) return 'E: see what it is, and fill your gun with it'
      if (!alive()) return 'A row of taps, and nothing in the tubes. The machine isn’t running'
      if (!have(i)) return 'An empty tube'
      return glass().includes(TUBES[i].of) ? `E: turn off the ${name(i)}` : `E: turn on the ${name(i)}`
    },
    press() {
      const i = looked()
      if (cooks) return i === 6 ? sound.tock(0.3) : cooks.press(TUBES[i].of)
      if (i === 6) return sound.click(), letGo(), void setHud({ over: 'taps' })
      if (!have(i)) return sound.tock(0.3), say(alive() ? 'It turns, and nothing comes. There is nothing in its tube' : 'It turns, and nothing comes. The machine isn’t running')
      const { of } = TUBES[i]
      const on = !glass().includes(of)
      fill(on ? [...glass().filter((d) => hasDrop(story(), d)), of] : glass().filter((d) => d !== of))
      sound.click()
      if (on) sound.pour()
      if (on && !runs(story(), [of])) say('It runs as far as the gap in the ring, and stops there')
    },
    tick(dt: number, time: number) {
      if (pouring() !== !!cooks) { cooks = cooks ? null : startPour(sound); if (cooks) fill([]) }
      cooks?.tick(dt, time, seen >= 0 && seen < 6 ? TUBES[seen].of : null)
      const open = glass()
      tubes.forEach((o, i) => {
        const full = have(i)
        const own_ = cooks?.of(o.of)
        const flows = own_ ? own_.open : full && open.includes(o.of)
        // one that is there already is full when one comes in. One that was only just made fills up in front of one's eyes
        const want = full ? (flows ? 0.8 : 0.93) : 0
        o.high = own_ ? own_.high : o.high < 0 ? want : ease(o.high, want, want > o.high + 0.2 ? 0.7 : 1.6, dt)
        const high = o.high * (TUBE.to - TUBE.from)
        o.wet.visible = o.top.visible = high > 0.05
        o.wet.scale.y = Math.max(0.001, high)
        o.top.position.set(o.u, TUBE.from + high + Math.sin(time * 1.6 + i) * 0.04, TUBE.z)
        o.on.visible = flows && !own_
        o.off.visible = !o.on.visible
        o.beads.forEach((b, n) => { b.visible = flows; if (flows) along(own_ ? UP[i] : WAY[i], (time * 0.45 + n / 2) % 1, b.position) })
        o.air.forEach((b, n) => { const k = (time * (flows ? 0.34 : 0.07) + noise(i * 5 + n)) % 1; b.visible = o.high > 0.5; b.position.set(o.u + Math.sin(n * 2.4 + time * 0.7) * 0.3, TUBE.from + 0.3 + k * (high - 0.5), TUBE.z + 0.55) })
        o.tap.rotation.x = ease(o.tap.rotation.x, flows ? 0.95 : -0.18, 9, dt)
        o.tap.scale.setScalar(ease(o.tap.scale.x, seen === i ? 1.12 : 1, 12, dt))
        o.mine.visible = full
        o.plain.visible = !full
        // while it cooks the lamp says that there is enough of it, and not that it runs
        o.light.visible = own_ ? cooks!.good(o.of) : flows
        o.dark.visible = !o.light.visible
      })
      if ((still_ -= dt) < 0) seen = -1
      const all = alive() ? mixes(story(), open.filter((d) => hasDrop(story(), d))) : null
      main.visible = !!all
      idle.visible = rest.visible = !all
      if (all) for (const m of runny) m.color.set(SHADES[all].color)
      const id = runs(story(), open)
      drop.visible = !!id
      if (id) mix.color.set(SHADES[id].color)
      drop.scale.setScalar(1 + Math.sin(time * 2.4) * 0.02)
    },
  }
}
/** From the Still up to the head pipe, on the plan of the machine. */
export const riser = ([u, y, z]: Corner): Corner[] => [[u, y, z], [u, HEAD.y, z], [u, HEAD.y, HEAD.z]]
