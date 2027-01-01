/** Puts the light of a house's lamps on everything that stands in it, or in front of its windows: see rules/home/lamplight.ts for where it gets to. */
import * as T from 'three'
import type { House } from '@/rules/home/house'
import { add, FIELD, heightsOf, type Lamp, mean, REACH, shinesOf, type Shine } from '@/rules/home/lamplight'
import { daylight } from './daylight'
import { LAMPLIGHT } from '@/scene/earth/land'

export type Lit = Map<string, T.Color>
export type Lamplight = ReturnType<typeof lamplight>
const PAGE = FIELD.cells * FIELD.cells * 4
const nothing = (() => {
  const t = new T.DataArrayTexture(new Uint16Array(4), 1, 1, 1)
  t.type = T.HalfFloatType
  t.needsUpdate = true
  return t
})()
LAMPLIGHT.lampMap.value = nothing

/** For the lamps of one house. */
export function lamplight(house: House, lamps: Lamp[]) {
  const heights = heightsOf(house)
  const sum = new Float32Array(PAGE * 7)
  const half = new Uint16Array(PAGE * 7)
  heights.levels.forEach((v, i) => (half[PAGE * 6 + i] = T.DataUtils.toHalfFloat(v)))
  const map = new T.DataArrayTexture(half, FIELD.cells, FIELD.cells, 7)
  Object.assign(map, { type: T.HalfFloatType, format: T.RGBAFormat, magFilter: T.LinearFilter, minFilter: T.LinearFilter })
  map.needsUpdate = true
  const doors = [...house.DOORS.map((d) => ({ id: d.id, x: d.x, z: d.z })), ...house.DEVICES.filter((d) => d.span).map((d) => ({ id: d.id, x: d.at[0], z: d.at[1] }))]
  /** The doors that a lamp could shine through. */
  const within = new Map(lamps.map((l) => [l.id, doors.filter((d) => l.spots.some(([x, z]) => Math.hypot(d.x - x, d.z - z) < REACH + 8)).map((d) => d.id)]))
  /** What each lamp shines on, for as long as none of those moves. */
  const known = new Map<string, { doors: string; shines: Shine[] }>()
  let shown = ''
  let on = false
  let job: Generator<void, void, void> | null = null
  /** The whole of it, a small step at a time: all at once is a fifth of a second in which nothing moves. */
  function* light(lit: Lit, open: (id: string) => boolean) {
    const shines: { shine: Shine; color: readonly [number, number, number] }[] = []
    for (const l of lamps) {
      const c = lit.get(l.id)
      if (!c || c.r + c.g + c.b < 0.01) continue
      const doors = within.get(l.id)!.map((id) => +open(id)).join('')
      let k = known.get(l.id)
      if (k?.doors !== doors) known.set(l.id, (k = { doors, shines: shinesOf(house, heights, l, open) })), yield
      for (const shine of k.shines) shines.push({ shine, color: [c.r, c.g, c.b] })
    }
    sum.fill(0, 0, PAGE * 6)
    yield
    for (const s of shines) add(s, sum), yield
    for (let p = 0; p < 6; p++) {
      if (p > 2) mean(sum, p)
      for (let i = PAGE * p; i < PAGE * (p + 1); i++) half[i] = sum[i] ? T.DataUtils.toHalfFloat(sum[i]) : 0
      yield
    }
    on = shines.length > 0
    map.needsUpdate = true
  }
  return {
    map,
    /** Whether anything is lit. */
    on: () => on,
    /** open: which doors stand open, by name. */
    set(lit: Lit, open: (id: string) => boolean) {
      const now = [doors.map(({ id }) => +open(id)).join(''), ...[...lit].map(([id, c]) => `${id} ${c.getHexString()}${c.r.toFixed(2)}`)].join()
      if (now === shown) return
      shown = now
      job = light(lit, open)
    },
    /** Goes on with it for that many milliseconds. Says whether that was all of it. */
    work(ms: number) {
      const until = performance.now() + ms
      while (job && performance.now() < until) if (job.next().done) job = null
      return !job
    },
    dispose: () => map.dispose(),
  }
}
/** Which house has its lamps on around whoever plays; there is only ever one of them. */
export function shineIn(light: Lamplight | null, root?: T.Object3D) {
  LAMPLIGHT.lampOn.value = light?.on() ? 1 : 0
  LAMPLIGHT.lampOut.value = 1 - 0.95 * daylight().day
  if (!light || !root) return
  LAMPLIGHT.lampMap.value = light.map
  root.updateWorldMatrix(true, false)
  LAMPLIGHT.lampFrom.value.copy(root.matrixWorld).invert()
}
