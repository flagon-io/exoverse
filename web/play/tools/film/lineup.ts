/** Everybody next to each other, to judge them by. In the page of the film studio: `const l = await import('/lineup.ts'); await l.people()`. Nothing of it is ever saved. */
import * as T from 'three'
import { type Alien, buildAlien, type Shape, SPECIES, stranger } from '@/scene/people/aliens'
import { giant, type Giant, type GiantKind, GIANTS } from '@/scene/people/giants'
import { buildPerson, type Mood, type Person } from '@/scene/people/person'
import { type Role, TILDA } from '@/scene/people/cast'
import { type Does, type Habit } from '@/scene/people/habits'
import { NAMED } from '@/scene/people/species/named'
import { NATURAL } from '@/rules/people/peoples'
import { type Feeling, FEELINGS } from '@/rules/people/faces'
import { BEARDS, CUTS, EYEWEAR, HATS, type Looks, PLAIN, someone, TOPS } from '@/rules/people/looks'
import { caught, stranger as one, troupe } from '@/scene/kit/kit'
import { kin } from './kin'
import { type Shot, studio } from './studio'

type One = { name: string; root: T.Object3D; /** Half a circle is its back. */ turn?: number; dispose?: () => void }
const sheet = () => document.getElementById('sheet')!
const lights = () => {
  const sun = new T.DirectionalLight('#fff3dc', Math.PI * 0.95)
  sun.position.set(-40, 62, 70)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 16, bottom: -14, near: 1, far: 220 })
  sun.shadow.normalBias = 0.05
  return [sun, new T.HemisphereLight('#dfe2ff', '#a08fb0', Math.PI * 0.55)]
}
/** One picture each. high: how many feet the picture shows. */
export async function row(all: One[], { size = [260, 360], columns = 8, high = 0, mid = 0, clear = true, color = '#b9c4ee' } = {}) {
  const cam = studio(size[0] * 1.5, size[1] * 1.5)
  if (clear) sheet().replaceChildren()
  sheet().style.gridTemplateColumns = `repeat(${columns}, 1fr)`
  for (const o of all) {
    const scene = new T.Scene()
    scene.background = new T.Color(color)
    scene.add(...lights(), o.root)
    o.root.rotation.y = Math.PI + (o.turn ?? 0.35)
    o.root.updateMatrixWorld(true)
    const box = new T.Box3().setFromObject(o.root)
    const tall = high || Math.max((box.max.y - box.min.y) * 1.14, ((box.max.x - box.min.x) * 1.14 * size[1]) / size[0])
    const y = mid || (box.max.y + box.min.y) / 2
    const camera = new T.PerspectiveCamera(22, 1, 0.5, 400)
    camera.position.set(0, y + tall * 0.12, tall / 2 / Math.tan((11 * Math.PI) / 180))
    camera.lookAt(0, y, 0)
    const floor = new T.Mesh(new T.CircleGeometry(40, 32).rotateX(-Math.PI / 2), new T.MeshLambertMaterial({ color }))
    floor.receiveShadow = true
    scene.add(floor)
    cam.draw({ scene, camera, dark: 0, reach: 200, tick: () => {} } as Shot, 0, 0)
    const c = Object.assign(document.createElement('canvas'), { width: size[0] * 1.5, height: size[1] * 1.5, title: o.name })
    const p = c.getContext('2d')!
    p.drawImage(cam.canvas, 0, 0)
    p.font = '20px sans-serif'
    p.fillStyle = '#1d1526'
    p.fillText(o.name, 10, 26)
    sheet().append(c)
    o.root.removeFromParent()
    o.dispose?.()
  }
  cam.renderer.dispose()
  cam.renderer.forceContextLoss()
  return all.length
}
const POSES = {
  stand: (p: Person) => { for (let i = 0; i < 6; i++) p.stride(0.1, 0, true) },
  walk: (p: Person) => { for (let i = 0; i < 13; i++) p.stride(0.05, 5, true) },
  run: (p: Person) => { for (let i = 0; i < 16; i++) p.stride(0.05, 16, true) },
  jump: (p: Person) => { for (let i = 0; i < 12; i++) p.stride(0.05, 5, false) },
  talk: (p: Person) => { for (let i = 0; i < 9; i++) p.stride(0.1, 0, true), p.talk(true) },
  wave: (p: Person) => { for (let i = 0; i < 7; i++) p.wave(0.05) },
  hold: (p: Person) => { p.stride(0.4, 0, true); p.hold(0) },
  sit: (p: Person) => p.sit(),
}
export type Pose = keyof typeof POSES
export const person = (name: string, looks: Looks | Role | number, turn = 0.35, pose: Pose = 'stand', mood?: Mood, habit?: Habit, wait = 0, light = false): One => { const p = buildPerson('#fffdf5', looks, mood, habit, { light }); POSES[pose](p); for (let i = 0; i < wait * 20; i++) p.stride(0.05, 0, true); return { name, root: p.root, turn, dispose: p.dispose } }
/** Everything there is to pick, once each, then strangers, then one of them doing things. */
export async function people(what: 'cuts' | 'hats' | 'tops' | 'faces' | 'strangers' | 'poses' = 'strangers', more: Partial<Looks> = {}, view = {}) {
  const me = { ...PLAIN, ...more }
  const each = <K extends keyof Looks>(key: K, of: object, also: Partial<Looks> = {}) => Object.keys(of).map((v) => person(v, { ...me, ...also, [key]: v }))
  if (what === 'cuts') return row([...each('cut', CUTS), ...Object.keys(CUTS).map((cut) => person(`${cut} behind`, { ...me, cut } as Looks, 2.5))], { columns: 9, high: 3.4, mid: 4.8, ...view })
  if (what === 'hats') return row([...each('hat', HATS), ...each('hat', HATS, { cut: 'long' }), ...Object.keys(HATS).map((hat) => person(`${hat} behind`, { ...me, hat, cut: 'curls' } as Looks, 2.5))], { columns: 5, high: 4, mid: 4.9, ...view })
  if (what === 'faces') return row([...each('beard', BEARDS), ...each('eyewear', EYEWEAR), ...FEELINGS.map((m) => person(m, me, 0.2, 'stand', m))], { columns: 8, high: 3, mid: 4.7, ...view })
  if (what === 'tops') return row([...each('top', TOPS), ...each('top', TOPS, { bottom: 'shorts', build: 'broad' }), ...Object.keys(TOPS).map((top) => person(`${top} behind`, { ...me, top, build: 'slim' } as Looks, 2.6))], { columns: 6, ...view })
  if (what === 'poses') return row(Object.keys(POSES).flatMap((p) => [person(p, me, 0.5, p as Pose), person(p, me, Math.PI / 2, p as Pose)]), { columns: 8, high: 7.6, mid: 3.4, ...view })
  return row(Array.from({ length: 24 }, (_, i) => person(`${i}`, someone(i * 37 + 5), 0.35 - (i % 3) * 0.3)), { columns: 8, high: 7, mid: 3.1, ...view })
}
const alive = (a: Alien, name: string, how: 'stand' | 'walk' | 'talk', turn = 0.35): One => { for (let i = 0; i < 17; i++) a.tick(0.06, how === 'walk' ? 5 : 0, how === 'talk'); return { name, root: a.root, turn, dispose: a.dispose } }
/** Every species, as itself. With `beside` the best person there is stands among them: whoever looks poor next to that one goes back. */
export async function species(how: 'stand' | 'walk' | 'talk' = 'stand', turn = 0.35, only?: Shape[], view = {}) {
  const all = (only ?? (Object.keys(SPECIES) as Shape[])).map((n) => alive(buildAlien(n, SPECIES[n].skins[0], SPECIES[n].cloths?.[0]), n, how, turn))
  return row([person('person', someone(42), turn, how === 'walk' ? 'walk' : how === 'talk' ? 'talk' : 'stand'), ...all], { columns: 9, ...view })
}
/** All of them filled in black, equally tall: whoever could be taken for somebody else here is not done. */
export function shadows(only: Shape[] = Object.keys(SPECIES) as Shape[], turn = 0.45, view = {}) {
  const black = new T.MeshBasicMaterial({ color: '#0d0a1c' })
  return row(only.map((n) => { const o = alive(buildAlien(n, SPECIES[n].skins[0], undefined, 'nobody with a hat'), n, 'stand', turn); o.root.traverse((m) => { if (m instanceof T.Mesh) m.material = black }); return o }), { columns: 12, size: [170, 170], color: '#f4efe2', ...view })
}
/** What a crowd is made of: everybody taken apart and drawn as one of hundreds, as a street does it. */
export function stills(only: Shape[] = Object.keys(SPECIES) as Shape[], { tall = 6, seed = 4, turn = 0.35, going = false } = {}, view = {}) {
  const many: string[] = []
  return row(only.map((n) => {
    const root = new T.Group()
    const { alien, scale } = one(seed, tall, { species: n })
    const pose = caught(alien, scale, going)
    many.push(`${n} ${pose.q.points.length / 9}`)
    const t = troupe(root, 1)
    t.set(t.add(pose), 0, 0, 0)
    t.build()
    t.moved()
    return { name: many.at(-1)!, root, turn }
  }), { columns: 9, size: [240, 300], ...view })
}
/** Walking past from the side, over a floor with a line at every foot: one row each, a picture every so often. Whatever stands has to stay on its line. */
export function past(who: (Shape | 'person')[], { speed = 3.5, many = 8, every = 0.11, before = 2.4, size = [180, 180], high = 0, turns = 0 } = {}) {
  sheet().replaceChildren()
  sheet().style.gridTemplateColumns = `repeat(${many}, 1fr)`
  const cam = studio(size[0] * 1.5, size[1] * 1.5)
  for (const n of who) {
    const p = n === 'person' ? buildPerson('#fffdf5', someone(42)) : null
    const a = p ? { root: p.root, tick: (s: number, v: number) => p.stride(s, v, true), high: 6.2, dispose: p.dispose } : stranger(12, { species: n as Shape })
    const scene = new T.Scene()
    scene.background = new T.Color('#b9c4ee')
    const floor = new T.Mesh(new T.PlaneGeometry(200, 200).rotateX(-Math.PI / 2), new T.MeshLambertMaterial({ color: '#d9d2ee' }))
    floor.receiveShadow = true
    const marks: number[] = []
    for (let i = -100; i < 100; i++) marks.push(-3, 0.02, i, 9, 0.02, i)
    scene.add(...lights(), a.root, floor, new T.LineSegments(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(marks, 3)), new T.LineBasicMaterial({ color: '#4a3f6a' })))
    const on = (s: number) => { for (let i = 0; i < Math.round(s * 60); i++) { a.root.rotation.y += turns / 60; a.root.position.z -= speed / 60; a.tick(1 / 60, speed, false) } }
    on(before)
    const mid = a.root.position.z - (speed * every * many) / 2
    const tall = high || a.high * 1.25
    const camera = new T.PerspectiveCamera(16, 1, 0.5, 900)
    for (let i = 0; i < many; i++) {
      const z = speed ? a.root.position.z : mid
      camera.position.set(tall / 2 / Math.tan((8 * Math.PI) / 180), tall * 0.55, z)
      camera.lookAt(0, tall * 0.42, z)
      cam.draw({ scene, camera, dark: 0, reach: 200, tick: () => {} } as Shot, 0, 0)
      const c = Object.assign(document.createElement('canvas'), { width: size[0] * 1.5, height: size[1] * 1.5 })
      const g = c.getContext('2d')!
      g.drawImage(cam.canvas, 0, 0)
      if (!i) { g.font = '20px sans-serif'; g.fillStyle = '#1d1526'; g.fillText(n, 8, 24) }
      sheet().append(c)
      on(every)
    }
    a.dispose()
  }
  cam.renderer.dispose()
  cam.renderer.forceContextLoss()
}
/** One people: some of each kind, and then whoever comes. Without a name one of every people. */
export const folk = (who?: Shape, how: 'stand' | 'walk' | 'talk' = 'stand', many = 16, view = {}) => row(who
  ? Array.from({ length: many }, (_, i) => { const a = stranger(i * 3 + 2, { species: who }); return alive(a, `${i * 3 + 2} ${a.kind}`, how, 0.4 - (i % 4) * 0.25) })
  : NATURAL.map((p, i) => alive(stranger(i * 5 + 1, { species: p.id, kind: p.kinds[0].id }), p.id, how)), { columns: who ? 8 : 7, ...view })
/** Those groups of one people that film.kin() takes for the site, before it does. */
export async function kins(ids: string[], columns = 3) {
  const [w, h] = [900, 550]
  const cam = studio(w, h)
  sheet().replaceChildren()
  sheet().style.gridTemplateColumns = `repeat(${columns}, 1fr)`
  for (const id of ids) {
    const s = kin(id, w, h)
    s.scene.background = new T.Color('#c9b8e0')
    cam.draw(s, 0, 0)
    const c = Object.assign(document.createElement('canvas'), { width: w, height: h, title: id })
    const p = c.getContext('2d')!
    p.drawImage(cam.canvas, 0, 0)
    p.font = '26px sans-serif'
    p.fillText(id, 12, 32)
    sheet().append(c)
    s.scene.traverse((o) => { if (o instanceof T.Mesh) o.geometry.dispose() })
  }
  cam.renderer.dispose()
  cam.renderer.forceContextLoss()
}
/** Forty seeds, one by one. */
export const seeds = (from = 0, many = 40, view = {}) => row(Array.from({ length: many }, (_, i) => { const a = stranger(from + i); return alive(a, `${from + i} ${a.shape}`, 'stand', 0.35 - (i % 3) * 0.3) }), { columns: 10, ...view })
/** What a person costs, in milliseconds: the first of their cut, everybody after that, and those far away. */
export function cost(many = 60) {
  const time = (light: boolean) => { const t: number[] = []; for (let i = 0; i < many; i++) { const t0 = performance.now(); const p = buildPerson('#fffdf5', someone(i * 37 + 5), undefined, undefined, { light }); t.push(performance.now() - t0); p.dispose() } t.sort((a, b) => a - b); return { all: +(t.reduce((a, b) => a + b) / many).toFixed(2), mid: +t[many >> 1].toFixed(2), worst: +t.at(-1)!.toFixed(2) } }
  return { first: time(false), again: time(false), light: time(true), lightAgain: time(true) }
}
/** All of them in one picture, as one meets them. Says what that costs. people: one in so many is one. */
export function crowd(many = 40, { light = false, eye = 5.4, away = 9, size = [1500, 800], people = 0 } = {}) {
  const cam = studio(size[0], size[1])
  const scene = new T.Scene()
  scene.background = new T.Color('#b9c4ee')
  const [sun, sky] = lights()
  Object.assign((sun as T.DirectionalLight).shadow.camera, { left: -50, right: 50, top: 50, bottom: -50 })
  const floor = new T.Mesh(new T.CircleGeometry(200, 32).rotateX(-Math.PI / 2), new T.MeshLambertMaterial({ color: '#c9b8e0' }))
  floor.receiveShadow = true
  scene.add(sun, sky, floor)
  const t0 = performance.now()
  const all = Array.from({ length: many }, (_, i) => { if (!people || i % people) return stranger(i, { light }); const p = buildPerson('#fffdf5', someone(i * 53 + 7), undefined, undefined, { light }); return { root: p.root, dispose: p.dispose, tick(s: number, speed: number, says: boolean) { p.stride(s, speed, true); if (says) p.talk(true) } } })
  const made = performance.now() - t0
  const wide = Math.ceil(Math.sqrt(many * 1.6))
  all.forEach((a, i) => { a.root.position.set(((i % wide) - (wide - 1) / 2) * 6.2 + (Math.floor(i / wide) % 2) * 3, 0, -Math.floor(i / wide) * 7); a.root.rotation.y = Math.PI + Math.sin(i * 3.7) * 0.6; scene.add(a.root) })
  const camera = new T.PerspectiveCamera(50, 1, 0.5, 400)
  camera.position.set(0, eye, away)
  camera.lookAt(0, eye - 0.6, -10)
  for (let k = 0; k < 15; k++) all.forEach((a, i) => a.tick(0.06, i % 3 ? 0 : 4, i % 5 === 0))
  const t1 = performance.now()
  for (let k = 0; k < 100; k++) all.forEach((a) => a.tick(0.0001, 0, false))
  const tick = (performance.now() - t1) / 100
  let [meshes, faces] = [0, 0]
  scene.traverse((o) => { if ((o as T.Mesh).isMesh || (o as T.LineSegments).isLineSegments) { meshes++; const g = (o as T.Mesh).geometry; if ((o as T.Mesh).isMesh) faces += (g.index?.count ?? g.attributes.position.count) / 3 } })
  cam.draw({ scene, camera, dark: 0, reach: 200, tick: () => {} } as Shot, 0, 0)
  const c = Object.assign(document.createElement('canvas'), { width: size[0], height: size[1] })
  c.style.maxWidth = '100%'
  c.getContext('2d')!.drawImage(cam.canvas, 0, 0, size[0], size[1])
  sheet().style.gridTemplateColumns = '1fr'
  sheet().replaceChildren(c)
  all.forEach((a) => a.dispose())
  cam.renderer.dispose()
  cam.renderer.forceContextLoss()
  return { made: Math.round(made), tick: +tick.toFixed(2), meshes, faces: Math.round(faces) }
}
/** What people do while they wait, each a few times. */
export const habits = (only: Does[] = ['sort', 'toss', 'polish', 'count', 'sip', 'hips', 'fold', 'watch'], times = 4, view = {}) => row(only.flatMap((does, n) => Array.from({ length: times }, (_, i) => person(does, someone(n * 31 + 3), 0.5 - i * 0.25, 'stand', undefined, { does, wears: does === 'sort' ? 'mailbag' : n % 2 ? undefined : 'apron' }, 0.5 + i * 0.4))), { columns: 8, high: 7, mid: 3.1, ...view })
/** Those with a name, each as another species than the one before. */
export const named = (view = {}) => { const all = Object.keys(SPECIES) as Shape[]; return row(Object.keys(NAMED).map((n, i) => alive(buildAlien((['stilt', 'bowl', 'block', 'blob', 'squid', 'hood'] as const)[i % 6] ?? all[0], SPECIES.stilt.skins[i % 4], '#5a46a0', n), n, 'stand')), { columns: 9, ...view }) }
/** One of them with every face there is, a few feet away or as far off as one says. */
const CALM = (a: { feel: (f: Feeling) => void }, f: Feeling) => a.feel(f)
export const feelings = (who: (Looks | number | Shape)[] = [PLAIN], view = {}) => row(who.flatMap((w) => FEELINGS.map((f) => {
  if (typeof w === 'string') { const a = buildAlien(w, SPECIES[w].skins[0]); CALM(a, f); return alive(a, `${w} ${f}`, 'stand', 0.2) }
  return person(f, w, 0.2, 'stand', f, undefined, 0.6)
})), { columns: FEELINGS.length, ...(typeof who[0] === 'string' ? {} : { high: 2.5, mid: 5.05 }), ...view })
/** Somebody with a name, from all sides and at what they do, and then between others. */
export async function role(who: Role = TILDA, view = {}) {
  const sides = [0.25, 0.8, 1.57, 2.6, -0.8].map((t, i) => person(['front', 'three quarters', 'side', 'behind', 'other side'][i], who, t, 'stand', undefined, undefined, 1.2))
  const does = [person('walks', who, 0.6, 'walk'), person('runs', who, 1.3, 'run'), ...[0, 0.5, 1.2].map((w) => { const p = buildPerson('#fffdf5', who); for (let i = 0; i < 9 + w * 20; i++) p.stride(0.05, 0, true), p.talk(true); return { name: 'talks', root: p.root, turn: 0.3, dispose: p.dispose } })]
  await row([...sides, ...does], { columns: 5, high: 8, mid: 3.6, ...view })
}
/** Several of them in one picture, where one would really stand: from left to right, in feet. behind: something for the background. */
export function together(all: One[], { gap = 4.2, at = all.map((_, i) => [(i - (all.length - 1) / 2) * gap, 0] as [number, number]), eye = 5.4, away = 17, side = 0, look = 3.4, wide = 42, size = [1500, 900], behind = [] as T.Object3D[], shade = 30, color = '#b9c4ee' } = {}) {
  const cam = studio(size[0], size[1])
  const scene = new T.Scene()
  scene.background = new T.Color(color)
  const [sun, sky] = lights()
  Object.assign((sun as T.DirectionalLight).shadow.camera, { left: -shade, right: shade, top: shade, bottom: -shade, far: 220 + shade * 4 })
  if (shade > 40) sun.position.multiplyScalar(shade / 40)
  const floor = new T.Mesh(new T.CircleGeometry(3000, 48).rotateX(-Math.PI / 2), new T.MeshLambertMaterial({ color: '#c9b8e0' }))
  floor.receiveShadow = true
  scene.add(sun, sky, floor, ...behind)
  all.forEach((o, i) => { o.root.position.set(at[i][0], 0, at[i][1]); o.root.rotation.y = Math.PI + (o.turn ?? 0); scene.add(o.root) })
  const camera = new T.PerspectiveCamera(wide, size[0] / size[1], 0.5, 4000)
  camera.position.set(side, eye, away)
  camera.lookAt(0, look, 0)
  camera.updateMatrixWorld()
  cam.draw({ scene, camera, dark: 0, reach: 200 + shade * 6, tick: () => {} } as Shot, 0, 0)
  const c = Object.assign(document.createElement('canvas'), { width: size[0], height: size[1] })
  c.style.maxWidth = '100%'
  c.getContext('2d')!.drawImage(cam.canvas, 0, 0, size[0], size[1])
  sheet().style.gridTemplateColumns = '1fr'
  sheet().replaceChildren(c)
  let meshes = 0
  scene.traverse((o) => { if ((o as T.Mesh).isMesh || (o as T.LineSegments).isLineSegments) meshes++ })
  all.forEach((o) => { o.root.removeFromParent(); o.dispose?.() })
  cam.renderer.dispose()
  cam.renderer.forceContextLoss()
  return meshes
}
/** Somebody with a name, between three people off the street and two who aren't from here. */
export const company = (who: Role = TILDA, view = {}) => together([person('1', someone(42), 0.3), alive(buildAlien('bowl', '#ff9a6a'), 'bowl', 'stand', 0.2), person('2', someone(79), 0.1, 'talk'), person('it', who, 0.1), person('3', someone(190), -0.2), alive(buildAlien('stilt', '#8fd66a'), 'stilt', 'stand', -0.3)], view)
/** Everybody that the site shows, as they stand there. */
export const cast = async (only?: string[], view = {}) => { const { CAST } = await import('./shots'); return row(Object.entries(CAST).filter(([n]) => !only || only.includes(n)).map(([n, { who, turn = 0.35, talk }]) => { if (!Array.isArray(who)) return person(n, who as Looks | Role, turn); return alive(buildAlien(...(who as [Shape, string, string, string?])), n, talk ? 'talk' : 'stand', turn) }), { columns: 9, ...view }) }
/** Large ones next to a person, from the side that they show. how: standing, or in the middle of a step. */
/** All of the large ones in one picture, with a person in front of each, and Old Tuesday behind them. */
export const giants = (how: 'stand' | 'walk' | 'talk' = 'stand', view = {}) => { const one = (g: Giant, turn: number): One => { stepped(g, how); return { name: g.name, root: g.root, turn, dispose: g.dispose } }; const spots: [GiantKind, number, number, number][] = [['constance', -62, 6, 0.3], ['deputy', -46, 6, 0.3], ['slacks', -26, -8, 0.2], ['bulbs', -2, -14, 0.1], ['lunch', 30, -6, -0.2], ['nine', 62, -14, -0.9], ['tuesday', 40, -330, 0]]; return together([...spots.map(([k, , , t]) => one(giant(k), t)), ...spots.slice(0, 6).map(([k, , , t], i) => person(k, someone(i * 37 + 5), t))], { at: [...spots.map(([, x, z]): [number, number] => [x, z]), ...spots.slice(0, 6).map(([k, x, z]): [number, number] => [x + GIANTS[k].wide * 0.6 + 4, z + 14])], eye: 9, away: 118, look: 22, wide: 42, shade: 110, ...view }) }
export const large = (only: GiantKind[] = Object.keys(GIANTS) as GiantKind[], view = {}, how: 'stand' | 'walk' | 'talk' = 'stand', turn = 0.45) => row(only.map((k) => { const g = giant(k); stepped(g, how); const o = new T.Group().add(g.root); const p = buildPerson('#fffdf5', PLAIN); POSES.stand(p); p.root.position.set(g.foot.w / 2 + 2 + g.high * 0.06, 0, -g.foot.d / 2); o.add(p.root); return { name: `${g.name} ${g.high} ft, under ${g.under.toFixed(1)}, ${g.foot.w.toFixed(0)} by ${g.foot.d.toFixed(0)}`, root: o, turn, dispose() { g.dispose(); p.dispose() } } }), { columns: 4, size: [420, 420], ...view })
const stepped = (g: Giant, how: 'stand' | 'walk' | 'talk') => { for (let i = 0; i < 90; i++) { if (how === 'walk') g.root.position.z -= 0.05 * 5; g.tick(0.05, how === 'walk' ? 5 : 0, how === 'talk') } g.root.position.z = 0; g.root.updateMatrixWorld(true) }
