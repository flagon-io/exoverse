/** The machines that were sent out there, each where it really is: they drive a little, stop, and look at a rock for a long time. */
import * as T from 'three'
import type { Point } from '@/rules/home/plan'
import type { Site } from '@/rules/space/planets'
import { rect } from '@/rules/home/house'
import { dice } from '@/rules/base/rough'
import { note } from '@/state/game'
import { did } from '@/state/story'
import type { startSound } from '@/engine/sound/sound'
import type { Solid } from '@/engine/paint/solid'
import { bar, type Land, scrap, thing } from '@/scene/space/surface'

type Sort = 'curiosity' | 'perseverance' | 'ingenuity' | 'opportunity' | 'yutu' | 'zhurong'
/** What there is to tell about each. */
const TOLD: Record<Sort, { name: string; facts: string[] }> = {
  curiosity: { name: 'Curiosity', facts: ['Curiosity came down here in August 2012, on ropes from a crane that flew', 'It runs on the warmth of plutonium, so that dust and night don’t bother it', 'It found that this crater once held a lake one could have drunk from'] },
  perseverance: { name: 'Perseverance', facts: ['Perseverance landed in February 2021, next to what was a river delta', 'It keeps bits of rock in tubes, for somebody to pick up one day', 'It has microphones. People have listened to the wind of Mars'] },
  ingenuity: { name: 'Ingenuity', facts: ['The first thing that ever flew on another planet, in April 2021', 'It was built for five flights, and made seventy-two', 'The air is so thin here that its blades turn forty times a second'] },
  opportunity: { name: 'Opportunity', facts: ['You wipe the dust off its panels. Nobody had done that since the storm of 2018', 'It was sent for ninety days, and worked for more than fourteen years', 'It drove 28 miles, farther than anything else on another world'] },
  yutu: { name: 'Yutu-2', facts: ['The first one to drive on the far side of the moon, since January 2019', 'From here the earth is never in the sky, so it calls home by way of a satellite', 'Its name means jade rabbit. It naps through the hottest part of the day'] },
  zhurong: { name: 'Zhurong', facts: ['China’s first rover on Mars, down since May 2021', 'It went to sleep for the winter in 2022, and hasn’t woken up', 'It left a camera on the ground once, to take a picture of itself with its lander'] },
}
const WHO: Record<string, Sort[]> = { gale: ['curiosity'], jezero: ['perseverance', 'ingenuity'], meridiani: ['opportunity'], vonkarman: ['yutu'], utopia: ['zhurong'] }
const paint = (c: string) => new T.Color(c)

/** Six wheels, a body, a neck with a head that turns, and an arm where there is one. */
function build(sort: Sort) {
  const large = sort === 'curiosity' || sort === 'perseverance'
  const dusty = sort === 'opportunity' || sort === 'zhurong'
  const [white, dark, gold, black, cell] = (dusty ? ['#d9b294', '#6d5148', '#c08a50', '#3a2b2b', '#a8705a'] : ['#f3f0e6', '#4a4d5b', '#caa24a', '#23202b', '#36508f']).map(paint)
  const root = new T.Group()
  root.rotation.order = 'YXZ'
  const k = large ? 1 : 0.62
  const wheel = (s: Solid) => {
    s.add(new T.CylinderGeometry(0.88, 0.88, 0.85, 16).rotateZ(Math.PI / 2), dark, 40)
    s.add(new T.CylinderGeometry(0.45, 0.45, 0.9, 8).rotateZ(Math.PI / 2), white, 30)
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; s.line([-0.43, Math.cos(a) * 0.9, Math.sin(a) * 0.9], [0.43, Math.cos(a) * 0.9, Math.sin(a) * 0.9]) }
  }
  const wheels = [-1, 1].flatMap((x) => [-3.8, 0, 3.8].map((z) => { const o = thing(wheel); o.position.set(x * 3.9, 0.9, z); root.add(o); return o }))
  root.add(thing((s) => {
    s.prism(rect(-2.3, -3.4, 4.6, 6.6), 2.9, 4.4, white)
    for (const x of [-1, 1]) {
      bar(s, [x * 3.3, 0.9, -3.8], [x * 2.9, 2.7, -1.6], 0.32, white); bar(s, [x * 2.9, 2.7, -1.6], [x * 3.1, 1.9, 1.9], 0.32, white)
      bar(s, [x * 3.1, 1.9, 1.9], [x * 3.3, 0.9, 0], 0.28, white); bar(s, [x * 3.1, 1.9, 1.9], [x * 3.3, 0.9, 3.8], 0.28, white)
      bar(s, [x * 2.3, 3.3, -1.2], [x * 2.9, 2.7, -1.6], 0.3, white)
    }
    if (large) {
      // what keeps it warm, slanted at the back, with fins
      s.add(new T.CylinderGeometry(0.75, 0.75, 2.2, 12).rotateX(1.05).translate(0, 4.1, 4.2), dark, 40)
      for (let i = 0; i < 8; i++) s.add(new T.BoxGeometry(0.06, 2.2, 0.55).translate(0, 0, 1).rotateY((i / 8) * Math.PI * 2).rotateX(1.05).translate(0, 4.1, 4.2), white, 30)
      s.add(new T.CylinderGeometry(0.8, 0.8, 0.16, 6).translate(-1.2, 4.6, 1.2), gold, 30)
    } else {
      // it lives off the sun: wings of dark cells
      const wing = (at: Point[], high: number) => { s.prism(at, high, high + 0.12, cell); for (const u of [0.33, 0.66]) { const m = (a: Point, b: Point): [number, number, number] => [a[0] + (b[0] - a[0]) * u, high + 0.14, a[1] + (b[1] - a[1]) * u]; s.line(m(at[0], at[1]), m(at[3], at[2])); s.line(m(at[1], at[2]), m(at[0], at[3])) } }
      wing(rect(-2.5, -3.2, 5, 6.4), 4.5)
      for (const x of [-1, 1]) wing([[x * 2.6, -2.4], [x * 6.2, -1], [x * 6.2, 2.6], [x * 2.6, 3]], 4.5)
    }
    bar(s, [-1.7, 4.4, 2.4], [-1.7, 6.8, 2.9], 0.1, dark)
  }))
  const neck = thing((s) => {
    bar(s, [0, 0, 0], [0, large ? 3.6 : 4.2, 0], 0.42, white)
    s.prism(rect(-1.25, -0.8, 2.5, 1.3), large ? 3.6 : 4.2, large ? 4.7 : 5, white)
    for (const x of [-0.62, 0.62]) s.add(new T.CylinderGeometry(0.32, 0.32, 0.2, 12).rotateX(Math.PI / 2).translate(x, large ? 4.15 : 4.6, -0.86), black, 40)
    if (large) s.add(new T.CylinderGeometry(0.4, 0.4, 0.22, 14).rotateX(Math.PI / 2).translate(0, 4.15, -0.87), gold, 40)
  })
  neck.position.set(1.4, 4.4, -2.7)
  const arm = large ? thing((s) => { bar(s, [0, 0, 0], [0, 0.9, -2.6], 0.36, gold); bar(s, [0, 0.9, -2.6], [0, -1.1, -4], 0.32, gold); s.prism(rect(-0.65, -4.7, 1.3, 1.2), -2.1, -1, paint('#d5402f')) }) : null
  if (arm) arm.position.set(-1.2, 3.6, -3.4), root.add(arm)
  root.add(neck)
  root.scale.setScalar(k)
  return { root, wheels, neck, arm }
}
function buildFlyer() {
  const root = new T.Group()
  root.add(thing((s) => {
    const [white, dark, gold] = ['#f3f0e6', '#3f4250', '#caa24a'].map(paint)
    s.prism(rect(-0.45, -0.45, 0.9, 0.9), 0.95, 1.8, gold)
    bar(s, [0, 1.8, 0], [0, 3.4, 0], 0.14, dark)
    for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) bar(s, [x * 0.4, 1.5, z * 0.4], [x * 1.3, 0, z * 1.3], 0.09, white)
    s.prism(rect(-0.75, -0.5, 1.5, 1), 3.4, 3.5, paint('#36508f'))
  }))
  const blades = [2.3, 2.9].map((y, i) => { const o = thing((s) => s.prism([[-3.9, -0.16], [0, -0.26], [3.9, -0.16], [3.9, 0.16], [0, 0.26], [-3.9, 0.16]], 0, 0.07, paint(i ? '#f3f0e6' : '#5a5d6b'))); o.position.y = y; root.add(o); return o })
  return { root, blades }
}

export function startMachines(scene: T.Object3D, site: Site, land: Land, sound: ReturnType<typeof startSound>) {
  const sorts = WHO[site.id]
  if (!sorts) return null
  const roll = dice(site.id.length * 131 + 9)
  const root = new T.Group()
  scene.add(root)
  const puffs = Array.from({ length: 10 }, () => { const m = new T.MeshBasicMaterial({ color: site.on === 'mars' ? '#e7a877' : '#d8d5cf', transparent: true, depthWrite: false }); const o = new T.Mesh(new T.IcosahedronGeometry(0.5, 1), m); o.visible = false; root.add(o); return { o, m, left: 0 } })
  const all = sorts.map((sort, i) => {
    const fly = sort === 'ingenuity' ? buildFlyer() : null
    const car = fly ? null : build(sort)
    const o = (fly ?? car)!.root
    o.traverse((c) => { if (c instanceof T.Mesh) c.castShadow = c.receiveShadow = true })
    const [x, z] = i ? [26, -52] : [-12, -38]
    root.add(o)
    const t = { o, kind: 'machine', x, z, r: fly ? 1.8 : sort === 'curiosity' || sort === 'perseverance' ? 5.4 : 4 }
    return { sort, fly, car, t, still: sort === 'opportunity' || sort === 'zhurong', yaw: 2.4 - i, to: [x, z] as Point, from: [x, z] as Point, wait: 3 + i * 6, high: 0, spin: 0, told: -1, look: 0, down: 0 }
  })
  type One = (typeof all)[number]
  let near: One | null = null
  const lay = (m: One) => {
    const { x, z, o } = m.t
    const at = (u: number, d: number) => land.height(x + Math.cos(m.yaw) * u + Math.sin(m.yaw) * d, z - Math.sin(m.yaw) * u + Math.cos(m.yaw) * d)
    o.position.set(x, land.height(x, z) + m.high, z)
    o.rotation.order = 'YXZ'
    o.rotation.y = m.yaw
    if (!m.fly) { const [f, b, l, r] = [at(0, -3), at(0, 3), at(-3, 0), at(3, 0)]; o.position.y = (f + b + l + r) / 4; o.rotation.x = Math.atan2(f - b, 6); o.rotation.z = Math.atan2(r - l, 6) }
  }
  all.forEach(lay)
  const elsewhere = (m: One): Point => {
    for (let i = 0; i < 30; i++) {
      const [a, r] = [roll() * Math.PI * 2, 24 + roll() * 52]
      const p: Point = [Math.sin(a) * r, -36 + Math.cos(a) * r]
      // never onto whoever just landed, nor onto each other
      if (Math.hypot(p[0], p[1] - 14) > 20 && Math.hypot(p[0] - 24, p[1] - 20) > 22 && all.every((n) => n === m || Math.hypot(n.t.x - p[0], n.t.z - p[1]) > 16)) return p
    }
    return [m.t.x, m.t.z]
  }
  return {
    things: all.map((m) => m.t),
    /** blocked: where else something stands, which they stop for. */
    tick(x: number, z: number, seconds: number, afoot: boolean, blocked: { x: number; z: number; r: number }[]) {
      near = null
      let best = 18
      for (const m of all) {
        const far = Math.hypot(m.t.x - x, m.t.z - z)
        if (afoot && far < best && m.high < 1) [best, near] = [far, m]
        if (m.still) continue
        const [dx, dz] = [m.to[0] - m.t.x, m.to[1] - m.t.z]
        const left = Math.hypot(dx, dz)
        const busy = (m.wait -= seconds) > 0
        if (m.fly) {
          const up = !busy && left > 0.6 ? 14 : 0
          m.spin += ((busy && m.wait > 2.5 && !m.high ? 0 : 1) - m.spin) * (1 - Math.exp(-1.6 * seconds))
          m.fly.blades.forEach((b, i) => (b.rotation.y += (i ? -1 : 1) * m.spin * 38 * seconds))
          if (up && m.high > 9) { const go = Math.min(left, 9 * seconds); m.t.x += (dx / left) * go; m.t.z += (dz / left) * go }
          m.high += Math.max(-4 * seconds, Math.min(5 * seconds, up - m.high))
          if (m.high < 0.02) m.high = 0
          if (!busy && left < 0.7 && !m.high) { m.wait = 14 + roll() * 16; m.to = elsewhere(m) }
        } else if (busy || left < 1) {
          if (!busy) { m.wait = 11 + roll() * 12; m.to = elsewhere(m) }
          // at work: the arm goes down, and dust comes up
          m.down += ((m.wait > 2 ? 1 : 0) - m.down) * (1 - Math.exp(-1.8 * seconds))
          if (m.car!.arm && m.down > 0.9 && Math.random() < seconds * 5) {
            const p = puffs.find((p) => p.left <= 0)
            if (p) { p.left = 1.3; p.o.position.set(-1.2 + (Math.random() - 0.5), 0.4, -7.7).applyEuler(m.t.o.rotation).add(m.t.o.position) }
          }
          m.look = far < 24 ? Math.atan2(-(x - m.t.x), -(z - m.t.z)) - m.yaw : Math.sin(m.wait * 0.5) * 1.1
        } else {
          m.down += -m.down * (1 - Math.exp(-3 * seconds))
          m.look = 0
          const way = Math.atan2(-dx, -dz)
          const off = Math.atan2(Math.sin(way - m.yaw), Math.cos(way - m.yaw))
          const turn = Math.max(-0.5 * seconds, Math.min(0.5 * seconds, off))
          m.yaw += turn
          const [u, v] = [m.t.x - Math.sin(m.yaw) * 2.6 * seconds, m.t.z - Math.cos(m.yaw) * 2.6 * seconds]
          // it waits for people, and thinks of somewhere else to go when a ship stands there
          if (far < m.t.r + 5 && Math.hypot(u - x, v - z) < far) { m.look = way - m.yaw; m.wait = 1.5 } else if (blocked.some((b) => Math.hypot(b.x - u, b.z - v) < b.r + m.t.r + 1)) m.to = elsewhere(m)
          else if (Math.abs(off) < 0.25) { m.t.x = u; m.t.z = v }
          const roll_ = Math.abs(off) < 0.25 ? 2.6 : 0
          m.car!.wheels.forEach((w, i) => (w.rotation.x -= ((roll_ + (roll_ ? 0 : (i < 3 ? -1 : 1) * Math.sign(turn) * 1.4)) / 0.9) * seconds))
        }
        if (m.car) {
          const n = m.car.neck
          n.rotation.y += Math.atan2(Math.sin(m.look - n.rotation.y), Math.cos(m.look - n.rotation.y)) * (1 - Math.exp(-3 * seconds))
          if (m.car.arm) m.car.arm.rotation.x = 0.55 * (1 - m.down)
        }
        if (far < 400) lay(m)
      }
      for (const p of puffs) {
        p.left -= seconds
        p.o.visible = p.left > 0
        if (!p.o.visible) continue
        p.o.position.y += 1.6 * seconds
        p.o.scale.setScalar(0.5 + (1.3 - p.left) * 1.5)
        p.m.opacity = Math.min(0.8, p.left)
      }
    },
    hint: () => (near ? (near.sort === 'opportunity' && near.told < 0 ? 'E: wipe the dust off its panels' : `E: look at ${TOLD[near.sort].name}`) : null),
    use() {
      if (!near) return false
      const { facts } = TOLD[near.sort]
      near.told = (near.told + 1) % facts.length
      sound.beep(near.told === facts.length - 1)
      note(facts[near.told], 'space')
      did(`look:${near.sort}`)
      return true
    },
    dispose: () => { for (const p of puffs) p.m.dispose(); scrap(root) },
  }
}
export type Machines = NonNullable<ReturnType<typeof startMachines>>
