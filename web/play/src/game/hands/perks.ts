/**
 * What was bought on Exo, at work: what one wears, what follows one, and which rules bend a little. The same on earth and off it, by
 * whoever draws the world one is in. None of it gets anybody anywhere they could not walk to.
 */
import * as T from 'three'
import { type Bought, BOUTIQUE } from '@/rules/things/boutiques'
import type { Looks } from '@/rules/people/looks'
import { note } from '@/state/game'
import { still } from '@/scene/earth/land'
import { play } from '@/engine/sound/noises'
import { buildPerson, type Person } from '@/scene/people/person'
import { PALETTE } from '@/engine/paint/solid'
import { story } from '@/state/story'
import { c, type Creature, creatureOf, ghostly, type Now, pebbles, SCARF, scrapped, shade, type Step, stepOf, stuff, type Thing, umbrella, wornOf } from '@/scene/things/wares'

let honest = false
/** While something has a winner, what could help with it waits outside: call it with true when it begins, and with false when it is over. */
export const fair = (on: boolean) => void (honest = on)
export const counting = () => honest
export const has = (id: Bought) => story().on.includes(id)
const helps = (id: Bought) => !honest && has(id)

/** One moment of whoever has it all. y: their feet. */
export type Self = {
  scene: T.Object3D; person: Person; looks: Looks | undefined; x: number; y: number; z: number; facing: number; yaw: number; vx: number; vy: number; vz: number; grounded: boolean
  /** On their own two feet, and not in a ship, a car or the air. */
  afoot: boolean; /** Seen from outside. */ seen: boolean; /** How large they are; 1 is usual. */ size: number
  /** Where the camera is, and which way it looks. */ eyes: T.Vector3; gaze: number
  floor: (x: number, z: number, y: number) => number; /** How high the top of the bowl over their head is, for whoever has one, and whether there is a pack on their back. */ bowl?: number; pack?: boolean
}
type Spot = { x: number; y: number; z: number; facing: number }
type Mark = { root: T.Group; grow: (k: number) => void; age: number }
const near = (a: number, b: number, fast: number, s: number) => a + (b - a) * (1 - Math.exp(-fast * s))
const turned = (a: number, b: number) => Math.atan2(Math.sin(b - a), Math.cos(b - a))
/** The same materials for a world with hills, where the graphics card lifts what stands on them. */
const twins = new Map<T.Material, T.Material>()
export function onLand(o: T.Object3D) {
  o.traverse((m) => {
    if (!(m instanceof T.Mesh || m instanceof T.LineSegments)) return
    const own = m.material as T.Material
    if (!own.userData.still) return
    if (!own.userData.kept) return void (own.userData.still = false)
    if (!twins.has(own)) { const t = own.clone(); t.userData = { ...own.userData, still: false }; twins.set(own, t) }
    m.material = twins.get(own)!
  })
  return o
}
const [BACK, AGO] = [3, 4] // seconds
/** Where each of them likes to be: how far behind, and how far to the side. */
const PLACE: Partial<Record<Bought, [back: number, side: number]>> = { corner: [2.4, 6.4], weather: [1.6, 2.6], hole: [2.4, -3.4], blob: [2.2, 3.4] }

/** hills: whether it is the earth, where the ground is only bent when it is drawn. */
export function startPerks(hills: boolean) {
  const fit = <O extends T.Object3D>(o: O): O => { if (hills) onLand(o); return o }
  let worn: { id: Bought; is: Thing; on: T.Object3D }[] = []
  let pets: { id: Bought; is: Creature; x: number; y: number; z: number; yaw: number; speed: number; still: number; away: number }[] = []
  let [brolly, open]: [ReturnType<typeof umbrella> | null, number] = [null, 0]
  let [stones, spin]: [T.Group[], number] = [[], 0]
  let dark: { is: ReturnType<typeof shade>; mean: number; what: number; left: number; stride: number } | null = null
  let echo: { of: Looks | undefined; is: Person } | null = null
  let cloth: { mesh: T.Mesh; at: T.Vector3[]; was: T.Vector3[] } | null = null
  let marks: Mark[] = []
  const spare: Record<string, Mark[]> = {}
  let [walked, foot, count] = [0, 1, 0]
  let trail: (Spot & { at: number; speed: number; grounded: boolean })[] = []
  let [time, stood, was, turn]: [number, number, number, number] = [0, 0, 0, 0]
  let [back, gliding]: [number | null, boolean] = [null, false]
  let scene: T.Object3D | null = null
  const into = (o: T.Object3D) => { if (scene && o.parent !== scene) scene.add(o) }

  function wear(s: Self, now: Now, seconds: number) {
    const ids = story().on.filter((id) => BOUTIQUE[id]?.slot === 'head' || BOUTIQUE[id]?.slot === 'back')
    worn = worn.filter((w) => (ids.includes(w.id) && w.on === (BOUTIQUE[w.id].slot === 'head' ? s.person.head : s.person.back)) || (w.is.dispose(), false))
    for (const id of ids) {
      if (worn.some((w) => w.id === id)) continue
      const is = wornOf(id)
      if (!is) continue
      const on = BOUTIQUE[id].slot === 'head' ? s.person.head : s.person.back
      on.add(fit(is.root))
      worn.push({ id, is, on })
    }
    for (const w of worn) {
      // under a bowl there is room for a head: what goes on it goes on top of that. And a cape falls over whatever is in the way
      const up = s.bowl && w.on === s.person.head ? s.bowl - 0.86 : 0
      const out = s.pack && w.on === s.person.back && w.id !== 'scarf' ? 0.52 : 0
      if (up !== w.is.root.position.y) w.is.root.position.y = up
      if (out !== w.is.root.position.z) w.is.root.position.z = out
      w.is.tick(seconds, now)
    }
  }
  /** Somewhere for one that has lost sight of whoever it follows. */
  const beside = (s: Self, id: Bought): [number, number] => { const [b, side] = PLACE[id] ?? [3, 3]; return [s.x + Math.sin(s.yaw) * b + Math.cos(s.yaw) * side, s.z + Math.cos(s.yaw) * b - Math.sin(s.yaw) * side] }
  function follow(s: Self, now: Now, seconds: number) {
    const ids = story().on.filter((id) => BOUTIQUE[id]?.slot === 'pet')
    pets = pets.filter((p) => ids.includes(p.id) || (p.is.dispose(), false))
    for (const id of ids) if (!pets.some((p) => p.id === id)) {
      const is = creatureOf(id)
      if (!is) continue
      fit(is.root)
      const [x, z] = beside(s, id)
      pets.push({ id, is, x, y: s.floor(x, z, s.y), z, yaw: s.yaw, speed: 0, still: 0, away: 0 })
    }
    const v = new T.Vector3()
    for (const p of pets) {
      const o = p.is.root
      o.visible = s.afoot
      into(o)
      if (!s.afoot) { p.away = 9; continue }
      const going = (speed: number) => { p.still = speed < 0.5 ? p.still + seconds : 0; v.set(s.x - p.x, 0, s.z - p.z).applyAxisAngle(new T.Vector3(0, 1, 0), -p.yaw); return { ...now, grounded: true, speed, still: p.still, to: v } }
      if (p.id === 'star') {
        p.yaw += seconds * 1.1
        p.x = near(p.x, s.x, 5, seconds); p.z = near(p.z, s.z, 5, seconds); p.y = near(p.y, s.y, 5, seconds)
        o.position.set(p.x + Math.cos(p.yaw) * 2.7, p.y + 4.4 * s.size + Math.sin(p.yaw * 1.7) * 0.7, p.z + Math.sin(p.yaw) * 2.7)
        p.is.tick(seconds, going(0))
        continue
      }
      if (p.id === 'queue') { line(p, s, going(Math.hypot(s.vx, s.vz)), seconds); continue }
      const far = Math.hypot(p.x - s.x, p.z - s.z)
      if (p.id === 'pebble') {
        // it only ever moves while nobody looks
        const [dx, dz] = [p.x - s.eyes.x, p.z - s.eyes.z]
        const seen = (-Math.sin(s.gaze) * dx - Math.cos(s.gaze) * dz) / (Math.hypot(dx, dz) || 1) > 0.15 && far < 90
        p.away = seen ? 0 : p.away + seconds
        if (p.away > 1.1 && (far > 11 || p.away > 6)) {
          const a = s.yaw + (Math.random() < 0.5 ? 1 : -1) * (2 + Math.random() * 0.9)
          const r = 4 + Math.random() * 4
          ;[p.x, p.z, p.away, p.yaw] = [s.x - Math.sin(a) * r, s.z - Math.cos(a) * r, 0, Math.random() * 6]
          p.y = s.floor(p.x, p.z, s.y)
        }
        o.position.set(p.x, p.y, p.z)
        o.rotation.y = p.yaw
        p.is.tick(seconds, going(0))
        continue
      }
      const [b, side] = PLACE[p.id] ?? [3, 3]
      if (far > 60 || p.away > 1 || Math.abs(p.y - s.y) > 25) { [p.x, p.z] = beside(s, p.id); p.y = s.floor(p.x, p.z, s.y); p.yaw = s.yaw; p.away = 0 }
      // a place by them, by which way they last went, and not by where they look
      const [tx, tz] = [s.x + Math.sin(s.facing) * b + Math.cos(s.facing) * side, s.z + Math.cos(s.facing) * b - Math.sin(s.facing) * side]
      const [dx, dz] = [tx - p.x, tz - p.z]
      const off = Math.hypot(dx, dz)
      const want = off < (p.speed > 1 ? 0.35 : 1.6) ? 0 : Math.min(26, 1.2 + off * 2.2)
      p.speed = near(p.speed, want, 7, seconds)
      const step = Math.min(off, p.speed * seconds)
      if (off > 0.01) { p.x += (dx / off) * step; p.z += (dz / off) * step }
      const look = p.id === 'corner' && p.speed < 1 ? s.facing : p.speed > 1 ? Math.atan2(-dx, -dz) : Math.atan2(-(s.x - p.x), -(s.z - p.z))
      p.yaw += turned(p.yaw, look) * (1 - Math.exp(-6 * seconds))
      const floor = s.floor(p.x, p.z, Math.max(p.y, s.y))
      p.y = near(p.y, Number.isFinite(floor) ? floor : s.y, 12, seconds)
      o.position.set(p.x, p.y, p.z)
      o.rotation.y = p.yaw
      p.is.tick(seconds, going(p.speed))
    }
  }
  /** They stand in line, along the way one came. */
  function line(p: (typeof pets)[number], s: Self, now: Parameters<Creature['tick']>[1], seconds: number) {
    const each = p.is.root.userData.each as T.Group[]
    p.is.root.position.set(0, 0, 0)
    ;[p.x, p.y, p.z] = [s.x, s.y, s.z]
    const path: Spot[] = [{ x: s.x, y: s.y, z: s.z, facing: s.facing }, ...trail.toReversed()]
    let [gone, n] = [0, 0]
    const spots: Spot[] = []
    for (let i = 1; i < path.length && n < each.length; i++) {
      gone += Math.hypot(path[i].x - path[i - 1].x, path[i].z - path[i - 1].z)
      while (n < each.length && gone >= 2.7 + n * 1.9) { spots.push(path[i]); n++ }
    }
    // where nobody has walked yet, straight on back
    for (; n < each.length; n++) { const end = path.at(-1)!; const l = 2.7 + n * 1.9 - gone; spots.push({ x: end.x + Math.sin(end.facing) * l, y: end.y, z: end.z + Math.cos(end.facing) * l, facing: end.facing }) }
    each.forEach((o, i) => {
      const t = spots[i]
      const lost = Math.hypot(o.position.x - t.x, o.position.z - t.z) > 40
      o.position.x = lost ? t.x : near(o.position.x, t.x, 9, seconds)
      o.position.z = lost ? t.z : near(o.position.z, t.z, 9, seconds)
      const floor = s.floor(o.position.x, o.position.z, t.y + 0.5)
      o.position.y = lost || !Number.isFinite(floor) ? t.y : near(o.position.y, floor, 12, seconds)
      const ahead = i ? each[i - 1].position : { x: s.x, z: s.z }
      o.rotation.y += turned(o.rotation.y, Math.atan2(-(ahead.x - o.position.x), -(ahead.z - o.position.z))) * (1 - Math.exp(-8 * seconds))
    })
    p.is.tick(seconds, now)
  }
  function step(s: Self, seconds: number) {
    const kind = story().on.find((id) => BOUTIQUE[id]?.slot === 'steps') as Step | undefined
    const speed = Math.hypot(s.vx, s.vz)
    if (kind && s.afoot && s.grounded) {
      walked += speed * seconds
      if (walked > (speed > 9 ? 3.4 : 2.1)) {
        walked = 0
        foot = -foot
        const [x, z] = [s.x + Math.cos(s.facing) * foot * 0.42, s.z - Math.sin(s.facing) * foot * 0.42]
        const m = (spare[kind] ??= []).pop() ?? { ...stepOf(kind, count++), age: 0 }
        if (!m.root.userData.kind) { fit(m.root); m.root.userData.kind = kind }
        m.age = 0
        m.root.position.set(x, s.floor(x, z, s.y + 0.4) + 0.04 + (count % 7) * 0.002, z)
        m.root.rotation.y = s.facing
        into(m.root)
        marks.push(m)
        if (marks.length > 60) marks[0].age = Math.max(marks[0].age, 24)
      }
    }
    marks = marks.filter((m) => {
      m.age += seconds
      m.grow(m.age < 23 ? Math.min(1, m.age * 0.9) : Math.max(0, (25 - m.age) / 2))
      if (m.age < 25) return true
      m.root.removeFromParent()
      ;(spare[m.root.userData.kind as string] ??= []).push(m)
      return false
    })
  }
  function scarf(s: Self, seconds: number) {
    const on = worn.find((w) => w.id === 'scarf')
    if (!on || !s.afoot || !s.seen) { if (cloth) cloth.mesh.visible = false; return }
    const [N, LONG, WIDE] = [30, 0.86, 0.34]
    // it leaves the neck at the back
    const root = on.on.localToWorld(new T.Vector3(0.12, 0.9, 0.1))
    if (!cloth) {
      const colors: number[] = []
      const index: number[] = []
      for (let i = 0; i < N * 2; i++) { const color = c(SCARF[Math.floor((i + 1) / 4) % SCARF.length]); for (let k = 0; k < 2; k++) colors.push(color.r, color.g, color.b) }
      for (let i = 0; i < N - 1; i++) { const a = i * 4 + 2; index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2) }
      const g = new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(new Float32Array(N * 12), 3)).setAttribute('color', new T.Float32BufferAttribute(colors, 3)).setIndex(index)
      const mesh = fit(new T.Mesh(g, stuff().faces))
      mesh.castShadow = true
      mesh.frustumCulled = false
      const at = Array.from({ length: N }, (_, i) => root.clone().add(new T.Vector3(Math.sin(s.facing) * i * 0.3, -i * 0.12, Math.cos(s.facing) * i * 0.3)))
      cloth = { mesh, at, was: at.map((p) => p.clone()) }
    }
    const { mesh, at, was: old } = cloth
    into(mesh)
    if (at[0].distanceTo(root) > 25) { const d = root.clone().sub(at[0]); for (const p of [...at, ...old]) p.add(d) }
    mesh.visible = true
    const dt = Math.min(0.033, seconds)
    for (let i = 1; i < N; i++) {
      const p = at[i]
      const v = p.clone().sub(old[i]).multiplyScalar(0.94)
      old[i].copy(p)
      p.add(v)
      p.y -= 26 * dt * dt
      p.x += Math.sin(time * 2 + i * 0.4) * 0.6 * dt * dt * 10
    }
    at[0].copy(root)
    for (let n = 0; n < 8; n++) for (let i = 1; i < N; i++) {
      const d = at[i].clone().sub(at[i - 1])
      const l = d.length() || 0.001
      if (l > LONG) { d.multiplyScalar((l - LONG) / l); if (i === 1) at[i].sub(d); else { at[i].addScaledVector(d, -0.7); at[i - 1].addScaledVector(d, 0.3) } }
      at[0].copy(root)
    }
    const under = s.floor(s.x, s.z, s.y)
    for (let i = 1; i < N; i++) { const p = at[i]; const f = i % 5 ? under : s.floor(p.x, p.z, s.y + 0.5); const low = Math.min(Number.isFinite(f) ? f : s.y, s.y) + 0.07; if (p.y < low) { p.y = low; old[i].lerp(p, 0.35) } }
    const pos = mesh.geometry.getAttribute('position') as T.BufferAttribute
    const [way, side, last] = [new T.Vector3(), new T.Vector3(), new T.Vector3(Math.cos(s.facing), 0, -Math.sin(s.facing))]
    for (let i = 0; i < N; i++) {
      way.copy(at[Math.min(N - 1, i + 1)]).sub(at[Math.max(0, i - 1)])
      side.set(way.z, 0, -way.x)
      if (side.lengthSq() < 0.02) side.copy(last); else side.normalize()
      if (side.dot(last) < 0) side.negate()
      last.lerp(side, 0.6).normalize()
      // each row twice, so that a color ends where the next one begins
      for (let k = 0; k < 2; k++) { pos.setXYZ(i * 4 + k * 2, at[i].x - last.x * WIDE, at[i].y + 0.02, at[i].z - last.z * WIDE); pos.setXYZ(i * 4 + k * 2 + 1, at[i].x + last.x * WIDE, at[i].y + 0.02, at[i].z + last.z * WIDE) }
    }
    pos.needsUpdate = true
    mesh.geometry.computeVertexNormals()
  }
  function gadgets(s: Self, now: Now, seconds: number) {
    // the umbrella, over one's head, also for whoever looks out from below it
    const up = gliding && s.afoot
    open = near(open, up ? 1 : 0, up ? 9 : 12, seconds)
    if (open > 0.03 || up) {
      if (!brolly) { brolly = umbrella(); fit(brolly.root) }
      into(brolly.root)
      brolly.root.visible = true
      brolly.spread(open)
      brolly.root.position.set(s.x + Math.cos(s.facing) * 0.95 * s.size, s.y + 6.3 * s.size, s.z - Math.sin(s.facing) * 0.95 * s.size)
      brolly.root.rotation.set(Math.sin(time * 2.1) * 0.06 - 0.05, s.facing, Math.sin(time * 1.6) * 0.09)
    } else if (brolly) brolly.root.visible = false
    // pebbles, and a button
    const own = has('orbit') && s.afoot
    if (own && !stones.length) stones = pebbles().map(fit)
    spin += seconds * (0.9 + now.speed * 0.16)
    stones.forEach((o, i) => {
      into(o)
      o.visible = own
      const a = spin * (1 - i * 0.09) + i * 1.57
      const r = 2 + (i % 2) * 0.45
      o.position.set(s.x + Math.cos(a) * r, s.y + (2.4 + i * 0.55 + Math.sin(a * 0.7 + i) * 0.4) * s.size, s.z + Math.sin(a) * r)
      o.rotation.set(time * 0.7 + i, time * 1.1, 0)
    })
    // a shadow that goes along, until one stands still for long enough
    const shady = has('shadow') && s.afoot && s.grounded
    if (shady && !dark) { dark = { is: shade(), mean: 0, what: 1, left: 0, stride: 0 }; fit(dark.is.root) }
    if (dark) {
      into(dark.is.root)
      dark.is.root.visible = shady
      dark.stride += seconds * now.speed * 0.9
      dark.mean = near(dark.mean, now.speed > 0.6 ? 0 : stood > 1.6 ? 1 : 0, 4, seconds)
      if (dark.mean < 0.1) dark.left = 0
      else if ((dark.left -= seconds) < 0) { dark.what = 1 + (count = count + 1) % 3; dark.left = 4 + Math.random() * 3 }
      dark.is.pose(seconds, dark.mean > 0.2 ? dark.what : 0, dark.stride, now.speed > 0.6 || dark.mean > 0.2 ? 1 : 0.4)
      dark.is.root.position.set(s.x, s.y + 0.06, s.z)
      // it falls in front of them, a little to one side, where one can see it
      dark.is.root.rotation.y += turned(dark.is.root.rotation.y, s.yaw - 0.5) * (1 - Math.exp(-2.5 * seconds))
      dark.is.root.scale.setScalar(s.size)
    }
    // oneself, a while ago
    const late = has('echo') && s.afoot ? trail.find((t) => t.at >= time - AGO) : null
    if (late && (!echo || echo.of !== s.looks)) {
      echo?.is.root.removeFromParent()
      echo?.is.dispose()
      echo = { of: s.looks, is: buildPerson(PALETTE.light.paper, s.looks) }
      ghostly(echo.is.root)
      if (!hills) echo.is.root.traverse((o) => { if (o instanceof T.Mesh || o instanceof T.LineSegments) for (const m of [o.material].flat() as T.Material[]) still(m) })
    }
    if (echo) {
      const o = echo.is.root
      into(o)
      const close = late ? Math.hypot(late.x - s.x, late.z - s.z) : 0
      // whoever has stood for so long has caught up with themselves
      o.visible = !!late && trail[0].at < time - AGO + 0.3 && close > 1.7 && Math.hypot(late.x - s.eyes.x, late.z - s.eyes.z) > 1.6
      if (late && o.visible) { o.position.set(late.x, late.y, late.z); o.rotation.y = late.facing; o.scale.setScalar(s.size); echo.is.stride(seconds, late.speed, late.grounded) }
    }
  }
  /** Takes everything out of a world that is about to go. */
  function clear() {
    for (const w of worn) w.is.dispose()
    for (const p of pets) p.is.dispose()
    for (const m of [...marks, ...Object.values(spare).flat()]) scrapped(m.root)
    for (const k of Object.keys(spare)) delete spare[k]
    for (const o of [brolly?.root, ...stones, dark?.is.root, cloth?.mesh]) if (o) scrapped(o)
    echo?.is.root.removeFromParent()
    echo?.is.dispose()
    ;[worn, pets, marks, brolly, stones, dark, echo, cloth, trail, back, gliding, scene, open] = [[], [], [], null, [], null, null, null, [], null, false, null, 0]
  }
  return {
    /** What bends on the way down, after a step of whoever walks: they glide, or bounce. was: how it was before that step. */
    bend(w: { vy: number; grounded: boolean }, was: { vy: number; grounded: boolean }, now: { jump: boolean; run: boolean; jet: boolean }) {
      gliding = false
      if (now.jet) return
      if (!w.grounded && w.vy < -1 && now.jump && helps('umbrella')) { gliding = true; if (w.vy < -4.6) w.vy = -4.6 }
      if (w.grounded && !was.grounded && was.vy < -7 && !now.run && helps('bounce')) {
        w.vy = Math.min(24, -was.vy * 0.74)
        w.grounded = false
        play('spring')
      }
    },
    /** Backspace. Whether it did anything. */
    key(code: string): boolean {
      if (code !== 'Backspace') return false
      if (!has('rewind')) return false
      if (honest) return note('Not while somebody is counting', 'perk'), true
      if (back !== null) return true
      if (trail.length < 12) return note('There is nothing to take back yet', 'perk'), true
      back = time - BACK
      play('back')
      return true
    },
    /** Where one is on the way back through the last three seconds, for whoever moves them; null at any other time. */
    rewind(seconds: number): (Spot & { over: boolean }) | null {
      if (back === null) return null
      for (let left = seconds * 2.4; trail.length > 1 && left > 0;) { const a = trail.at(-1)!; left -= Math.max(0.001, a.at - trail.at(-2)!.at); trail.pop() }
      const t = trail.at(-1)
      if (!t) return (back = null)
      const over = trail.length < 2 || t.at <= back
      if (over) { back = null; for (const o of trail) o.at += time - t.at }
      return { x: t.x, y: t.y, z: t.z, facing: t.facing, over }
    },
    tick(seconds: number, s: Self) {
      // whoever leaves in the middle of a race has left it
      if (scene && scene !== s.scene) { clear(); honest = false }
      scene = s.scene
      time += seconds
      const speed = s.afoot ? Math.hypot(s.vx, s.vz) : 0
      stood = speed < 0.5 && s.grounded ? stood + seconds : 0
      if (seconds > 0) turn = near(turn, turned(was, s.facing) / seconds, 8, seconds)
      was = s.facing
      const last = trail.at(-1)
      // whoever got somewhere without walking there has no way back
      if (!s.afoot || (last && Math.hypot(last.x - s.x, last.y - s.y, last.z - s.z) > 12)) trail = []
      if (s.afoot && back === null && seconds > 0) trail.push({ x: s.x, y: s.y, z: s.z, facing: s.facing, at: time, speed, grounded: s.grounded })
      while (trail.length && trail[0].at < time - AGO - 1) trail.shift()
      const now: Now = { speed, grounded: s.grounded || !s.afoot, vy: s.vy, turn }
      wear(s, now, seconds)
      s.person.root.updateWorldMatrix(true, true)
      follow(s, now, seconds)
      step(s, seconds)
      scarf(s, seconds)
      gadgets(s, now, seconds)
    },
    /** The middle of the world has moved. */
    shift([x, z]: readonly [number, number]) {
      for (const p of pets) { p.x -= x; p.z -= z; for (const o of (p.is.root.userData.each as T.Group[] | undefined) ?? []) { o.position.x -= x; o.position.z -= z } }
      for (const m of marks) { m.root.position.x -= x; m.root.position.z -= z }
      for (const t of trail) { t.x -= x; t.z -= z }
      for (const p of cloth ? [...cloth.at, ...cloth.was] : []) { p.x -= x; p.z -= z }
    },
    /** Whether they leave footprints of their own. */
    steps: () => story().on.some((id) => BOUTIQUE[id]?.slot === 'steps'),
    clear,
    state: () => ({ worn: worn.map((w) => w.id), pets: pets.map((p) => [p.id, p.x, p.y, p.z]), trail: trail.length, gliding, marks: marks.length }),
  }
}
export type Perks = ReturnType<typeof startPerks>
