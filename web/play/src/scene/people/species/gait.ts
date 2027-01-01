/**
 * How everybody gets about on legs. A foot that is on the ground stays where it is while the body goes on over it, and the rest of the leg follows from
 * the two ends of it: nothing slides, and nobody hobbles. How long a step is follows from how long the legs are and how fast it goes, as with any animal.
 *
 *   step(legs, m)                        legs in one piece, left first. Each turns in its hip until its foot is where it has to be
 *   step(legs, m, { mids })              with knees. bend -1: they bend backward, like those of a heron
 *   step(legs, m, { late: TRIPOD })      more than two: when each of them has its turn, in parts of a whole cycle
 *
 * Shoes and toes are a part of their own as soon as they are on a leg (`sole` in kit.ts), and stay level on the ground. Of a leg without them the lowest point stays where it is.
 * Afterward m.ride says how much lower the hips are than in standing, and m.shift how far they are to the side of it.
 */
import * as T from 'three'

/** Every other one, for whoever has two rows of three (three of them always stand) or a few next to each other. */
export const TRIPOD = [0, 0.5, 0, 0.5, 0, 0.5]
/** Four, around the body from the left one in front: hind, front, and then the other side, like a horse that isn't in a hurry. */
export const AROUND = [0.75, 0.25, 0.5, 0]
/** Four, by the corners across: a trot, for furniture. */
export const CROSS = [0, 0, 0.5, 0.5]
/** Four, two on the left and then two on the right. */
export const PAIRS = [0, 0.5, 0.5, 0]
export const THIRDS = [0, 1 / 3, 2 / 3]

export type Gait = { /** Of the time, how much a foot stands. */ duty: number; /** Seconds for a step of each leg. */ period: number; /** Feet over the ground in that time. */ cycle: number; /** And while one foot stands. */ tread: number }
/** What an animal with legs that long does at that speed (Alexander, 1976): longer steps when faster, and slower ones when larger. */
export function gait(speed: number, long: number, /** Whether it may leave the ground with both feet. People do. */ runs = false): Gait {
  const quick = speed / Math.sqrt(32 * long)
  const k = smooth(clamp((quick - 0.5) / 0.9, 0, 1))
  const duty = 0.62 - (runs ? 0.25 : 0.1) * k
  const cycle = Math.min(2.3 * long * Math.max(0.02, quick) ** 0.6, (long * (runs ? 1 - 0.14 * k : 1)) / duty)
  return { duty, cycle, period: cycle / Math.max(0.01, speed), tread: cycle * duty }
}

type Place = { x: number; f: number; yaw: number }
type Limb = {
  hip: T.Object3D; mid?: T.Object3D; foot?: T.Object3D
  /** Where the hip is: to the side, up and to the front. */ at: [number, number, number]
  /** Both bones: how long, and which way they point at rest, from straight down to the front. */ one: [number, number]; two?: [number, number]; side: number
  home: Place; now: Place; from: Place; swings: boolean; late: number
  /** From the ankle down to the sole, to the front and to the back. */ sole: number; toe: number; heel: number; turned: number
  floor: number; pitch: number; up: number
}
/** What it has to know about how somebody moves, and what it says about it afterward: see Motion in kit.ts. */
export type Stride = { phase: number; seconds: number; going: number; pace: number; turn: number; gait: Gait; ride: number; shift: number }
export type Steps = { /** How far a leg in one piece turns in its hip at most. What it lacks, the hip goes along. */ most?: number; /** How long the legs count for the length of a step, if not as long as they are. */ long?: number; late?: readonly number[]; mids?: T.Object3D[]; bend?: 1 | -1; /** How high a foot comes, to how long the leg is. */ lift?: number; /** Where each foot stands while nothing happens: further to the side, and to the front. */ rest?: [x: number, f: number][]; /** How much closer to the middle they are set in walking. */ narrow?: number; /** How far the hips go over the leg that stands. */ sway?: number; /** Which leg one leans on in standing, and by how much. */ ease?: number }
export type Walker = { limbs: Limb[]; long: number; restless: boolean; /** Forgets where the feet were: they left the ground. */ lose: () => void; move: (m: Stride, how: Steps) => void }

const clamp = (n: number, low: number, high: number) => Math.max(low, Math.min(high, n))
const smooth = (k: number) => k * k * (3 - 2 * k)
const [v, box, inv] = [new T.Vector3(), new T.Box3(), new T.Matrix4()]
/** Everything in it but the children that move by themselves. */
const points = (o: T.Object3D, at: T.Object3D, each: (p: T.Vector3) => void) => {
  at.updateWorldMatrix(true, true)
  inv.copy(at.matrixWorld).invert()
  o.traverse((m) => { if (!(m instanceof T.Mesh)) return; const p = m.geometry.getAttribute('position'); const turn = inv.clone().multiply(m.matrixWorld); for (let i = 0; i < p.count; i++) each(v.fromBufferAttribute(p, i).applyMatrix4(turn)) })
}
/** From one place to another, and as fast at both ends as the ground is. */
const glide = (a: number, b: number, speed: number, s: number) => { const [s2, s3] = [s * s, s * s * s]; return (2 * s3 - 3 * s2 + 1) * a + (s3 - 2 * s2 + s) * speed + (3 * s2 - 2 * s3) * b + (s3 - s2) * speed }

function limbOf(hip: T.Object3D, mid: T.Object3D | undefined, late: number): Limb {
  const foot = (mid ?? hip).userData.foot as T.Object3D | undefined
  const [hx, hy, hz] = hip.position.toArray()
  const end = new T.Vector3()
  let [sole, toe, heel] = [0, 0, 0]
  if (foot) {
    box.makeEmpty()
    points(foot, foot, (p) => box.expandByPoint(p))
    sole = -box.min.y; toe = -box.min.z * 0.94; heel = box.max.z * 0.94
    end.copy(foot.position)
    if (mid) end.add(mid.position)
  } else {
    // no foot to speak of: whatever is lowest
    let low = Infinity
    points(hip, hip, (p) => { low = Math.min(low, p.y) })
    let many = 0
    const near = Math.abs(low) * 0.012 + 0.004
    points(hip, hip, (p) => { if (p.y < low + near) { end.add(p); many++ } })
    end.divideScalar(many || 1)
    end.y = low
  }
  const bone = (y: number, z: number): [number, number] => [Math.hypot(y, z), Math.atan2(-z, -y)]
  const home = { x: hx + end.x, f: -(hz + end.z), yaw: 0 }
  return {
    hip, mid, foot, at: [hx, hy, -hz], side: end.x, late, swings: false, home, now: { ...home }, from: { ...home },
    one: mid ? bone(mid.position.y, mid.position.z) : bone(end.y, end.z), two: mid && bone(end.y - mid.position.y, end.z - mid.position.z),
    sole, toe, heel, turned: foot?.rotation.y ?? 0, floor: 0, pitch: 0, up: 0,
  }
}

export function walker(hips: T.Object3D[], { late, mids, long: count }: Steps, high: number): Walker {
  const limbs = hips.map((o, i) => limbOf(o, mids?.[i], late?.[i] ?? i / hips.length))
  // who all but slides on their shoes takes steps like somebody with a bit of leg
  const long = count ?? Math.max(high * 0.2, limbs.reduce((n, l) => n + l.at[1] - l.floor, 0) / limbs.length)
  let [last, begun, sunk] = [0, false, 0]
  const w: Walker = { limbs, long, restless: false, lose() { begun = false }, move(m, { bend = 1, lift = 0.11, rest, most = 0.6, narrow = 0, sway = 0, ease = 0 }) {
    const { duty, period } = m.gait
    const [stands, flies] = [duty * period, (1 - duty) * period]
    const goes = m.going
    const run = clamp((0.5 - duty) / 0.12, 0, 1)
    // how one stands is forgotten with the first step
    const idle = Math.max(0, 1 - goes * 2.5)
    const homes = limbs.map((l, i): Place => ({ x: l.home.x * (1 - narrow * goes) + (rest?.[i][0] ?? 0) * idle, f: l.home.f + (rest?.[i][1] ?? 0) * idle, yaw: 0 }))
    if (!begun) { begun = true; last = m.phase; limbs.forEach((l, i) => { l.now = { ...homes[i] }; l.from = { ...homes[i] } }) }
    const many = clamp(Math.ceil(m.seconds / 0.02), 1, 12)
    const [dt, from] = [m.seconds / many, last]
    for (let k = 1; k <= many; k++) {
      const phase = from + ((m.phase - from) * k) / many
      limbs.forEach((l, i) => {
        const [h, p] = [homes[i], l.now]
        const t = phase / (2 * Math.PI) - 0.5 + duty / 2 + l.late
        const u = t - Math.floor(t)
        const ahead = (after: number): Place => ({ x: h.x - h.f * m.turn * after, f: h.f + (m.pace + h.x * m.turn) * after, yaw: m.turn * after })
        if (u < duty) {
          if (l.swings) { l.swings = false; Object.assign(p, ahead(stands / 2 - Math.min(u * period, stands))) }
          else {
            const x = p.x
            p.x += p.f * m.turn * dt
            p.f = clamp(p.f - (m.pace + x * m.turn) * dt, h.f - long * 0.75, h.f + long * 0.75)
            p.yaw -= m.turn * dt
          }
          const q = u / duty
          l.up = 0
          l.pitch = q < 0.13 ? -0.24 * (1 - q / 0.13) : q > 0.66 ? 0.5 * ((q - 0.66) / 0.34) ** 1.5 : 0
        } else {
          if (!l.swings) { l.swings = true; l.from = { ...p } }
          const s = (u - duty) / (1 - duty)
          const to = ahead(stands / 2)
          p.f = glide(l.from.f, to.f, -(m.pace + h.x * m.turn) * flies, s)
          p.x = l.from.x + (to.x - l.from.x) * smooth(s)
          p.yaw = l.from.yaw + (to.yaw - l.from.yaw) * smooth(s)
          l.up = Math.sin(Math.PI * s)
          l.pitch = 0.5 + (-0.24 - 0.5) * smooth(s)
        }
      })
    }
    last = m.phase
    // whoever stops brings the other foot along before standing still
    w.restless = limbs.some((l, i) => l.swings || Math.hypot(l.now.x - homes[i].x, l.now.f - homes[i].f) > long * 0.03 || Math.abs(l.now.yaw) > 0.08)
    const busy = Math.max(goes, Math.min(1, Math.abs(m.turn) * 0.7), w.restless ? 0.55 : 0)
    const size = goes * Math.min(1, (m.pace * stands) / (long * 0.55))
    const ends = limbs.map((l) => {
      const p = l.foot ? l.pitch * size : 0
      const [s, c] = [Math.sin(p), Math.cos(p)]
      // rolls over its toes at the end, and comes down on its heel
      const f = p > 0 ? l.now.f + l.toe - l.toe * c + l.sole * s : l.now.f - l.heel + l.heel * c + l.sole * s
      return { p, x: l.now.x, f, y: l.floor + l.up * lift * (1 + run * 1.8) * long * busy + (p > 0 ? l.sole * c + l.toe * 1.07 * s : l.sole * c - l.heel * 1.07 * s) }
    })
    // as low as both legs need it while they are furthest apart, and up over the one that stands
    const reach = (l: Limb) => l.two ? l.one[0] + l.two[0] : l.one[0]
    const half = (m.pace * stands) / 2
    const l0 = limbs[0]
    const full = reach(l0)
    const tall = l0.at[1] - l0.floor - l0.sole
    const need = l0.two ? Math.max(0, tall - Math.sqrt(Math.max(0.2 * full * full, (0.98 * full) ** 2 - half * half))) : full * (1 - Math.cos(Math.min(0.55, Math.asin(Math.min(1, half / full))))) * (limbs.length > 2 ? 0.4 : 1)
    sunk += (need - sunk) * Math.min(1, m.seconds * 8)
    const still = l0.two ? Math.max(0, tall - 0.985 * full) : 0
    m.shift = Math.cos(m.phase) * sway * goes + ease * idle
    let ride = -still - Math.max(0, sunk - still) * (1 - (goes > 0 ? 0.5 + 0.5 * Math.cos(m.phase * (limbs.length > 2 ? limbs.length : 2)) : 1))
    // a run is the other way around: down over the foot that stands, and up in the air
    if (run) ride += (-sunk * 0.55 - 0.05 * long * Math.cos(m.phase * 2) - ride) * run
    if (l0.two) limbs.forEach((l, i) => { if (l.swings) return; const e = ends[i]; const flat = Math.hypot(e.f - l.at[2], e.x - l.at[0] - m.shift); ride = Math.min(ride, e.y + Math.sqrt(Math.max(0.05 * full * full, (0.997 * reach(l)) ** 2 - flat * flat)) - l.at[1]) })
    m.ride = ride
    limbs.forEach((l, i) => {
      const e = ends[i]
      const out = l.turned + l.now.yaw
      if (l.mid && l.two) {
        const [x, y, f] = [l.at[0] + m.shift, l.at[1] + ride, l.at[2]]
        const [dx, dy, df] = [e.x - x, y - e.y, e.f - f]
        const tilt = Math.atan2(dx, dy)
        const down = Math.hypot(dx, dy)
        const [a, b] = [l.one[0], l.two[0]]
        const far = clamp(Math.hypot(down, df), Math.abs(a - b) + 0.01, (a + b) * 0.9995)
        const way = Math.atan2(df, down)
        const high = way + bend * Math.acos(clamp((a * a + far * far - b * b) / (2 * a * far), -1, 1))
        const low = Math.atan2(far * Math.sin(way) - a * Math.sin(high), far * Math.cos(way) - a * Math.cos(high))
        l.hip.position.set(x, y, -f)
        l.hip.rotation.set(high - l.one[1], 0, tilt, 'ZXY')
        l.mid.rotation.set(low - l.two[1] - (high - l.one[1]), 0, 0)
        l.foot?.rotation.set(-e.p - (low - l.two[1]), out, -tilt, 'XZY')
        return
      }
      const [long, was] = l.one
      const a = clamp(Math.asin(clamp((e.f - l.at[2]) / long, -1, 1)), was - most, was + most)
      l.hip.position.set(e.x - l.side, e.y + long * Math.cos(a), -(e.f - long * Math.sin(a)))
      l.hip.rotation.set(a - was, 0, 0)
      l.foot?.rotation.set(-e.p - (a - was), out, 0, 'XZY')
    })
  } }
  return w
}
