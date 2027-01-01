/** Some of one people in one picture, no two alike: for the site, which shows peoples more than persons. film.kin(id) takes it. */
import * as T from 'three'
import { type Shape, stranger, type Stranger } from '@/scene/people/aliens'
import { buildPerson } from '@/scene/people/person'
import type { Feeling } from '@/rules/people/faces'
import { type Looks, PLAIN } from '@/rules/people/looks'
import { peopleOf } from '@/rules/people/peoples'
import type { Shot } from './studio'

/** What they do: how they feel, how far they look away, whether they talk or are on their way, and how long it has been going on. */
const POSES: { feel: Feeling; turn: number; talk?: boolean; speed?: number; at: number }[] = [
  { feel: 'smug', turn: 0.12, at: 1.4 }, { feel: 'happy', turn: 0.5, talk: true, at: 1.15 }, { feel: 'suspicious', turn: -0.42, at: 2.1 },
  { feel: 'curious', turn: -0.2, at: 1.7 }, { feel: 'surprised', turn: 0.3, at: 0.9 }, { feel: 'annoyed', turn: -0.55, at: 1.3 },
]
const apart = (a: string, b: string) => { const [p, q] = [a, b].map((c) => new T.Color(c).getHSL({ h: 0, s: 0, l: 0 }, T.SRGBColorSpace)); const h = Math.abs(p.h - q.h); return Math.min(h, 1 - h) * 2 + Math.abs(p.l - q.l) + Math.abs(p.s - q.s) * 0.3 }
/** The people of the earth, who are picked by hand: the others deal themselves. */
const HUMANS: Partial<Looks>[] = [
  { skin: '#7c5238', hair: '#2f2a2b', cut: 'bun', top: 'dress', topColor: '#7fb7be', shoes: '#c9542f', build: 'broad', tall: 5.5, eyewear: 'cat', frame: '#d9a441' },
  { skin: '#f0c9a6', hair: '#c0563a', cut: 'curls', beard: 'full', top: 'stripes', topColor: '#d98fa9', bottomColor: '#5b6f8c', build: 'broad', tall: 6.5 },
  { skin: '#d09f78', hair: '#c9c2b4', cut: 'short', beard: 'mustache', hat: 'cap', hatColor: '#5b6f8c', top: 'shirt', topColor: '#5f94b8', bottom: 'shorts', bottomColor: '#4d5a55', build: 'slim', tall: 6.1 },
  { skin: '#f3d3b8', hair: '#d9b25f', cut: 'long', top: 'coat', topColor: '#9ac17c', bottomColor: '#2f3440', eyewear: 'big', frame: '#c9542f', build: 'slim', tall: 5.8 },
  { skin: '#a97650', hair: '#2f2a2b', cut: 'spikes', top: 'hoodie', topColor: '#f2c14e', bottomColor: '#5b6f8c', shoes: '#c9542f', build: 'slim', tall: 3.9 },
  { skin: '#e8bd98', hair: '#f4f1e8', cut: 'mop', top: 'jacket', topColor: '#2f8f8c', bottomColor: '#8a7a63', eyewear: 'half', build: 'usual', tall: 4.8 },
]
const human = (looks: Partial<Looks>) => {
  const all = { ...PLAIN, ...looks }
  const p = buildPerson('#fffdf5', all)
  return { root: p.root, high: all.tall, wide: 2.2, feel: (f: Feeling) => p.feel(f), tick: (s: number, speed: number, talk: boolean) => { p.stride(s, speed, true); p.talk(talk) }, dispose: p.dispose }
}
type Somebody = Pick<Stranger, 'root' | 'high' | 'wide' | 'dispose'> & { feel: (f: Feeling) => void; tick: (seconds: number, speed: number, talk: boolean) => void }
/** Six of a people, as different from each other as they come. */
function dealt(id: string, from: number): Stranger[] {
  const people = peopleOf(id)
  if (!people) throw new Error(`Nobody is called ${id}: see rules/people/peoples.ts`)
  const [first, ...others] = people.kinds.map((k) => k.id)
  // one of each kind, and then the usual ones
  const cast = [first, ...others, first, first, first, first, first].slice(0, 6)
  const all: Stranger[] = []
  for (const [i, kind] of cast.entries()) {
    const some = Array.from({ length: 9 }, (_, n) => stranger(from * 100 + 11 + i * 9 + n, { species: id as Shape, kind }))
    const best = some.toSorted((a, b) => Math.min(9, ...all.map((o) => apart(o.skin, b.skin))) - Math.min(9, ...all.map((o) => apart(o.skin, a.skin))))[0]
    for (const o of some) if (o !== best) o.dispose()
    all.push(best)
  }
  return all
}
/** from: another number, for others. */
export function kin(id: string, wide: number, high: number, from = 0): Shot {
  const all: Somebody[] = id === 'human' ? HUMANS.map(human) : dealt(id, from)
  const scene = new T.Scene()
  const sun = new T.DirectionalLight('#fff1d8', Math.PI * 1.05)
  sun.position.set(-40, 50, 80)
  sun.castShadow = true
  sun.shadow.mapSize.set(4096, 4096)
  Object.assign(sun.shadow.camera, { left: -22, right: 22, top: 22, bottom: -22, near: 1, far: 220 })
  sun.shadow.normalBias = 0.05
  const rim = new T.DirectionalLight('#8dfc5a', Math.PI * 0.35)
  rim.position.set(60, 20, -50)
  scene.add(sun, rim, new T.HemisphereLight('#c9c4ff', '#6a5a8a', Math.PI * 0.55))
  // the tall ones stand behind, the tallest in the middle, and whoever is small comes to the front
  const order = all.toSorted((a, b) => b.high - a.high)
  const [back, front] = [order.slice(0, order.length - 2), order.slice(-2)]
  const row = [back[2], back[0], back[1], back[3]]
  const sizeOf = (o: Somebody) => new T.Box3().setFromObject(o.root)
  for (const [i, o] of [...row, ...front].entries()) {
    const p = POSES[i]
    o.feel(p.feel)
    o.root.rotation.y = Math.PI + p.turn
    for (let t = 0; t < p.at; t += 0.05) o.tick(0.05, p.speed ?? 0, !!p.talk)
    scene.add(o.root)
  }
  const widths = row.map((o) => { const b = sizeOf(o); return Math.min(b.max.x - b.min.x, o.wide * 2.1) })
  let x = 0
  row.forEach((o, i) => { if (i) x += (widths[i - 1] + widths[i]) * (id === 'human' ? 0.62 : 0.36); o.root.position.set(x, 0, i % 3 ? -0.8 : 0.4) })
  const near = Math.max(...row.map((o) => o.wide)) * 0.9 + 1
  front.forEach((o, i) => { const [a, b] = i ? [row[2], row[3]] : [row[0], row[1]]; o.root.position.set((a.root.position.x + b.root.position.x) / 2, 0, near + o.wide * 0.5) })
  scene.traverse((o) => { if (o instanceof T.Mesh) o.castShadow = o.receiveShadow = true })
  scene.updateMatrixWorld(true)
  const camera = new T.PerspectiveCamera(20, wide / high, 0.5, 400)
  const box = new T.Box3().setFromObject(scene)
  const mid = box.getCenter(new T.Vector3())
  camera.position.set(mid.x, mid.y + box.max.y * 0.22, mid.z + 60)
  camera.lookAt(mid)
  // as near as it goes with everybody still in it
  const v = new T.Vector3()
  const away = camera.position.clone().sub(mid).normalize()
  for (let far = 6; far < 200; far *= 1.02) {
    camera.position.copy(mid).addScaledVector(away, far)
    camera.updateMatrixWorld()
    camera.updateProjectionMatrix()
    let fits = true
    scene.traverse((o) => { if (!fits || !(o instanceof T.Mesh)) return; const p = o.geometry.getAttribute('position'); for (let i = 0; i < p.count; i += 5) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).project(camera); if (Math.abs(v.x) > 0.96 || Math.abs(v.y) > 0.94 || v.z > 1) return void (fits = false) } })
    if (fits) break
  }
  return { scene, camera, dark: 0.5, reach: 300, tick: () => {} }
}
