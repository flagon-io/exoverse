/**
 * How the cars of Earth, on Foot walk down their street, without anything to look at, so that a test can walk them for a while. All that move are on
 * one lap: down the street on the right, around at its end, and back. None ever leaves it, and none goes where another one is.
 */

/** From the middle of each to its bumper, in feet, without what is said below. */
export const LONGS = { car: 7.6, van: 8.4, truck: 9 }
export type Kind = keyof typeof LONGS
/** What one takes up: with its mirrors, and with its bumpers, or its feet out in front once it sits. */
export type Outline = { x: number; z: number; yaw: number; wide: number; long: number }
const outline = (kind: Kind, x: number, z: number, yaw: number, sits: boolean): Outline => ({ x, z, yaw, wide: 3.8, long: LONGS[kind] + (sits ? 1.5 : 0.5) })

/** Those that stay where they are, each in a driveway of its own: the road is for whoever walks. */
export const PARKED = ([['#e8b04a', 'van', 'sit', -28, -92, Math.PI / 2], ['#8f7be0', 'car', 'sit', -28, -66, Math.PI / 2], ['#f4f6fa', 'truck', 'stand', 27, -42, -Math.PI / 2]] as const).map(([paint, kind, gait, x, z, yaw]) => ({ paint, kind, gait, ...outline(kind, x, z, yaw, gait === 'sit') }))

export const LAP = { x: 4.6, near: -30, far: -176 }
const [DOWN, HALF] = [LAP.near - LAP.far, Math.PI * LAP.x]
export const LONG = (DOWN + HALF) * 2
const around = (d: number) => ((d % LONG) + LONG) % LONG
export function onLap(at: number): { x: number; z: number; yaw: number } {
  let d = around(at)
  if (d < DOWN) return { x: LAP.x, z: LAP.near - d, yaw: Math.PI }
  if ((d -= DOWN) < HALF) { const t = d / LAP.x; return { x: Math.cos(t) * LAP.x, z: LAP.far - Math.sin(t) * LAP.x, yaw: Math.PI + t } }
  if ((d -= HALF) < DOWN) return { x: -LAP.x, z: LAP.far + d, yaw: 0 }
  const t = (d - DOWN) / LAP.x
  return { x: -Math.cos(t) * LAP.x, z: LAP.near + Math.sin(t) * LAP.x, yaw: t }
}
/** How much air there is between one and the next, which is enough for the turns as well, where they swing out (see the test), and around whoever is in the way. */
const [AIR, SPACE] = [4, 2.2]
const [WALK, HURRY, STAYS] = [5, 8, 16]

/** How far a spot is into an outline, or 0. Gives the short way out of it as well. */
export function into(o: Outline, x: number, z: number, room: number): { deep: number; way: [number, number] } {
  const [sin, cos] = [Math.sin(o.yaw), Math.cos(o.yaw)]
  const [dx, dz] = [x - o.x, z - o.z]
  const [along, aside] = [dx * sin + dz * cos, dx * cos - dz * sin]
  const [a, b] = [o.long + room - Math.abs(along), o.wide + room - Math.abs(aside)]
  if (a <= 0 || b <= 0) return { deep: 0, way: [0, 0] }
  const [k, l] = [Math.sign(along) || 1, Math.sign(aside) || 1]
  return a < b ? { deep: a, way: [sin * k, cos * k] } : { deep: b, way: [cos * l, -sin * l] }
}

export type Walker = { kind: Kind; /** How far around it is. */ at: number; going: number; step: number; /** 0 sits, 1 stands. */ rise: number }
export function stroll(kinds: Kind[]) {
  const cars: Walker[] = kinds.map((kind, i) => ({ kind, at: 40 + i * (LONG / kinds.length), going: 1, step: i * 2, rise: 1 }))
  const shape = (c: Walker): Outline => { const p = onLap(c.at); return outline(c.kind, p.x, p.z, p.yaw, c.rise < 1) }
  /** Which one was called, and where to. there: for how long it has been there. */
  let called: { car: Walker; to: number; there: number } | null = null
  return {
    cars, shape,
    /** Has the next one that comes by stop next to somebody. false if one is on its way already. */
    call(x: number, z: number) {
      if (called) return false
      const along = Math.max(0, Math.min(DOWN, LAP.near - z))
      const to = x < 0 ? DOWN * 2 + HALF - along : along
      const [car] = [...cars].sort((p, q) => around(to - p.at) - around(to - q.at))
      called = { car, to, there: 0 }
      return true
    },
    /** Lets some time go by. x, z: where somebody is on foot. Says whether the one that was called has just arrived. */
    tick(seconds: number, x: number, z: number) {
      let came = false
      const dt = Math.min(0.1, seconds)
      for (const c of cars) {
        const mine = called?.car === c ? called : null
        const others = cars.filter((o) => o !== c)
        const person = [0, 2, 5, 8].some((d) => into({ ...outline(c.kind, 0, 0, 0, true), ...onLap(c.at + d) }, x, z, SPACE).deep > 0)
        const close = others.some((o) => around(o.at - c.at) < LONGS[c.kind] + LONGS[o.kind] + 3 + AIR)
        const left = mine ? around(mine.to - c.at) : Infinity
        // it may have gone a little past, and whoever stands in its way has been reached as well
        const here = !!mine && (mine.there > 0 || left < 1 || left > LONG - 3 || (person && left < 32))
        if (mine && here) {
          if (!mine.there) came = true
          if ((mine.there += dt) > STAYS) called = null
        }
        c.rise = Math.max(0, Math.min(1, c.rise + (here && c.going < 0.05 ? -dt : dt) * 0.9))
        const stop = person || close || here || c.rise < 1
        c.going = stop ? Math.max(0, c.going - dt * 4) : Math.min(1, c.going + dt * 2)
        const on = (mine ? HURRY : WALK) * c.going * dt
        c.at = around(c.at + on)
        c.step += on * 0.96
      }
      return came
    },
    /** Keeps somebody on foot out of all of them. */
    push(x: number, z: number, y: number, wide: number): [number, number] {
      if (y < 8) for (const c of cars) { const { deep, way } = into(shape(c), x, z, wide); if (deep) [x, z] = [x + way[0] * deep, z + way[1] * deep] }
      return [x, z]
    },
  }
}
