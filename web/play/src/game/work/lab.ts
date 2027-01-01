/** Where one's things are kept at home: the lockers (rules/home/hatch.ts says where they stand), which hold the same as the wall of drawers in the lab; and the hatch that leads there. */
import * as T from 'three'
import { rect, turned } from '@/rules/home/house'
import type { Item } from '@/rules/home/layout'
import { wants } from '@/rules/story/story'
import type { Bare } from '@/rules/play/walk'
import { LOCKER, LOCKER_AT, type Locker } from '@/rules/home/hatch'
import { type Eyes, lockersIn, lookedAt } from '@/scene/homes/around'
import { hud, type Aim, letGo, setHud } from '@/state/game'
import { startHatches } from '@/game/lab/hatches'
import { startHatching } from '@/game/build/hatching'
import type { Neighborhood } from '@/scene/earth/neighborhood'
import type { Solid } from '@/engine/paint/solid'
import type { startSound } from '@/engine/sound/sound'
import { story } from '@/state/story'
import { board, lit } from '@/game/places/towns'

const paint = (c: string) => new T.Color(c)
const box = (s: Solid, x: number, z: number, w: number, d: number, low: number, high: number, c: string | T.Color) => s.prism(rect(x - w / 2, z - d / 2, w, d), low, high, typeof c === 'string' ? paint(c) : c)
/** Sheet metal, two doors with slots in them, and a board on top that says what it is. */
const lockers = (s: Solid) => {
  const { w, d, h } = LOCKER
  const [dark, body, door] = ['#23506b', '#2f7196', '#3f8fb8']
  for (const x of [-w / 2 + 0.2, w / 2 - 0.2]) for (const z of [-d / 2 + 0.2, d / 2 - 0.2]) box(s, x, z, 0.2, 0.2, 0, 0.3, '#23262f')
  box(s, 0, -0.04, w, d - 0.08, 0.3, h, body)
  box(s, 0, d / 2 - 0.03, w, 0.06, 5.08, h, dark)
  for (const k of [-1, 1]) {
    const x = (k * w) / 4
    box(s, x, d / 2 - 0.02, w / 2 - 0.12, 0.08, 0.42, 4.98, door)
    for (const y of [4.1, 4.35, 4.6, 0.75, 1]) box(s, x, d / 2 + 0.03, 0.75, 0.03, y, y + 0.08, dark)
    box(s, k * 0.24, d / 2 + 0.07, 0.12, 0.12, 2.5, 3.2, '#f0b92e')
  }
}
/** What says that it is asked for: a bright border around it, and an arrow over it. */
const asked = () => {
  const { w, d, h } = LOCKER
  const o = lit((s) => s.triangles([[-0.42, h + 0.95, 0], [0.42, h + 0.95, 0], [0, h + 0.3, 0]], paint('#8dfc5a')))
  const edge = new T.Mesh(new T.BoxGeometry(w + 0.22, h + 0.2, d + 0.22).translate(0, h / 2 + 0.05, 0), new T.MeshBasicMaterial({ color: '#8dfc5a', side: T.BackSide }))
  return o.add(edge)
}
export function startLab(scene: T.Scene, hood: Neighborhood, items: Item[], sound: ReturnType<typeof startSound>, changed: () => void) {
  const root = new T.Group()
  scene.add(root)
  let look = 0
  /** Every locker, all with the same in them. own: the house draws it, and only what it says is put up here. */
  let stores: { x: number; y: number; z: number; turn: number; mid: number; w: number; d: number; h: number; where: Locker['where']; o: T.Group; ring: T.Object3D }[] = []
  function cabinet(own: boolean) {
    const [o, ring] = [own ? new T.Group() : hood.thing('locker', lockers), asked()]
    const sign = board('STORAGE', 0.68, '#1d1526', '#ffd45c')
    sign.position.set(0, 5.6, LOCKER.d / 2 + 0.05)
    ring.visible = false
    o.add(sign, ring)
    root.add(o)
    return { o, ring, drop: () => { o.removeFromParent(); for (const p of [sign, ring]) p.traverse((m) => { if (m instanceof T.Mesh) { m.geometry.dispose(); (m.material as T.Material).dispose() } }) } }
  }
  const drops = new Map<T.Group, () => void>()
  const clearOut = () => { for (const s of stores) drops.get(s.o)?.(); drops.clear(); stores = [] }
  let aim = false
  const place = (o: T.Object3D, x: number, y: number, z: number, turn: number) => { o.position.set(x, y, z); o.rotation.y = (-turn * Math.PI) / 180 }
  /** The lockers, wherever this home has them. They are there from the first morning on. */
  function find(eyes: Eyes) {
    const all = lockersIn(hood, items)
    if (all.length && (all.length !== stores.length || all.some((a, i) => Math.hypot(a.x - stores[i].x, a.z - stores[i].z) > 0.01 || a.turn !== stores[i].turn))) {
      clearOut()
      stores = all.map((a) => {
        const { o, ring, drop } = cabinet(a.where === 'own' || items.some((i) => i.kind === 'locker'))
        drops.set(o, drop)
        o.scale.set(a.w / LOCKER.w, a.h / LOCKER.h, a.d / LOCKER.d)
        place(o, a.x, a.y, a.z, a.turn)
        return { ...a, mid: a.h * 0.55, o, ring }
      })
      changed()
    }
    // the list names the one that is closest
    const near = nearest(eyes)
    if (near && hud().locker !== LOCKER_AT[near.where]) setHud({ locker: LOCKER_AT[near.where] })
  }
  const nearest = (o: { x: number; y: number; z: number }) => stores.toSorted((a, b) => far(a, o) - far(b, o))[0]
  const far = (a: { x: number; y: number; z: number }, b: { x: number; y: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z) + Math.abs(a.y - b.y) * 1.5
  const hatch = startHatching(scene, hood, items, sound)
  const others = startHatches(scene, hood, items)
  return {
    laying: () => hatch.laying(),
    solids: (): Bare[] => stores.map((a) => ({ kind: 'lab', outline: rect(-a.w / 2, -a.d / 2, a.w, a.d).map((p) => turned(a.x, a.z, a.turn, p)), low: a.y, high: a.y + a.h })),
    /** Where the story wants one to go in here: to the hatch, or to a locker. */
    where(): Aim[] {
      const way = hatch.where()
      return way.length ? way : wants(story(), 'store') ? stores.map((a): Aim => [a.x, a.z, a.y]) : []
    },
    key(code: string, eyes: Eyes): boolean {
      if (hatch.key(code, eyes)) return true
      if (code !== 'KeyE' || !aim) return false
      sound.door()
      setHud({ over: 'storage' })
      letGo()
      return true
    },
    wheel: (by: number): boolean => hatch.wheel(by),
    hint(): { say: string; hint: string } | null {
      if (hatch.laying()) return hatch.hint()
      return aim ? { say: 'Your storage', hint: wants(story(), 'store') ? 'E to open it, and put everything in' : 'E to open it' } : others.hint()
    },
    tick(eyes: Eyes, seconds: number) {
      hatch.tick(eyes, seconds)
      others.tick(eyes, seconds)
      if ((look -= seconds) < 0) { look = 0.7; find(eyes); for (const a of stores) a.ring.visible = wants(story(), 'store') }
      aim = !hatch.laying() && story().begun && !!lookedAt(eyes, stores.map((a) => ({ x: a.x, y: a.y, z: a.z, turn: a.turn, mid: a.mid })), 7, undefined, 0.88)
    },
    shift([x, z]: readonly [number, number]) {
      hatch.shift([x, z])
      others.shift([x, z])
      for (const a of stores) { a.x -= x; a.z -= z; place(a.o, a.x, a.y, a.z, a.turn) }
    },
    dispose() { hatch.dispose(); others.dispose(); clearOut(); root.removeFromParent() },
  }
}
