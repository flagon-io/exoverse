/** A ship that isn't ours: on its side at the end of a long skid mark, with whatever fell off lying around it. Tilda found it in 1987, and told nobody. */
import * as T from 'three'
import type { Site } from '@/rules/space/planets'
import { FALLEN, left, open, type Piece, PIECES, WRECK } from '@/rules/story/story'
import { buildDoor, type Door } from '@/scene/things/door'
import { note } from '@/state/game'
import { buildShip } from '@/scene/vehicles/ship'
import type { startSound } from '@/engine/sound/sound'
import { did, story } from '@/state/story'
import { bar, type Land, scrap, thing } from '@/scene/space/surface'

const paint = (c: string) => new T.Color(c)
/** Where the hull lies, and each piece: its spot, how it is turned, and where its middle is on the ship. */
const HULL = { x: 8, z: -46, r: 8 }
type Fallen = Exclude<Piece, 'can' | 'hose' | 'board' | 'odds'>
const SPOTS: Record<Fallen, { x: number; z: number; r: number; turn: [number, number, number]; high: number; middle: [number, number, number][]; say: string }> = {
  boiler: { x: -34, z: -18, r: 3, turn: [0.5, 0.9, 0.2], high: 1.1, middle: [[0, 0.35, 8]], say: 'It is still warm. After all these years, that is a little rude' },
  wing: { x: 38, z: -34, r: 4.5, turn: [0.15, -0.7, 0.12], high: 0.3, middle: [[-6.5, 0.4, 3]], say: 'A wing. There were two once. The other one is still going' },
  fin: { x: -22, z: -66, r: 2.5, turn: [-0.35, 2.2, 0.5], high: 0.4, middle: [[0, 2.6, 7.4]], say: 'Somebody has scratched TILDA WAS HERE into it. It was Tilda' },
  glass: { x: 30, z: -74, r: 4, turn: [0.2, 0.4, -0.16], high: -0.2, middle: [[0, 1.7, 0]], say: 'Not a scratch on it. It has a sticker: OBJECTS OUTSIDE ARE FARTHER THAN THEY APPEAR' },
}

export function startWreck(scene: T.Object3D, site: Site, land: Land, sound: ReturnType<typeof startSound>) {
  if (site.id !== WRECK.site) return null
  const root = new T.Group()
  scene.add(root)
  const solid = (o: T.Object3D) => o.traverse((c) => { if (c instanceof T.Mesh && !(c.material as T.Material).transparent) c.castShadow = c.receiveShadow = true })
  // the skid mark: dark ground, laid over the hills in strips, and what it pushed up on both sides
  const marks = thing((s) => {
    const [dark, heap] = ['#77757d', '#b4b0b6'].map(paint)
    const way = (k: number): [number, number, number] => [HULL.x + 7 * k + Math.sin(k * 0.55) * 3, HULL.z - 8 * k, 3.6 - k * 0.12]
    for (let k = 0; k < 17; k++) {
      const [[a, b, w], [c, d, v]] = [way(k), way(k + 1)]
      const p = (x: number, z: number, u: number): [number, number, number] => [x + u * 0.75, land.height(x + u * 0.75, z + u * 0.66) + 0.12, z + u * 0.66]
      const [i, j, l, m] = [p(a, b, -w), p(a, b, w), p(c, d, w), p(c, d, -v)]
      s.triangles([i, j, l, i, l, m], dark)
      if (k % 2 === 0) for (const side of [-1, 1]) { const [x, y, z] = p(a, b, side * (w + 1)); s.add(new T.IcosahedronGeometry(1.2 + ((k * 7) % 5) * 0.16, 0).scale(1.2, 0.55, 1).rotateY(k * 1.7).translate(x, y - 0.1, z), heap, 179) }
    }
  })
  // whoever left it put up a sign, in letters that nobody here can read
  const sign = thing((s) => {
    bar(s, [0, -0.6, 0], [0, 4.6, 0], 0.22, paint('#8a5a3a'))
    s.add(new T.BoxGeometry(4.4, 2, 0.2).rotateZ(-0.07).translate(0, 4.6, 0.12), paint('#f6ead0'), 30)
    for (const [y, w] of [[5.05, 3.2], [4.55, 2.6], [4.1, 1.4]] as const) s.add(new T.BoxGeometry(w, 0.16, 0.06).rotateZ(-0.07).translate(0, y, 0.25), paint('#c9542f'), 30)
  })
  sign.position.set(-9, land.height(-9, -36), -36)
  sign.rotation.y = 0.3
  root.add(marks, sign)
  solid(sign)
  const ship = buildShip()
  ship.tick(9, { power: 0, legs: false, on: false })
  ship.show(0)
  const hull = new T.Group().add(ship.root)
  hull.position.set(HULL.x, land.height(HULL.x, HULL.z) + 1.5, HULL.z)
  ship.root.rotation.set(0.2, 2.5, -0.3)
  root.add(hull)
  // each piece is taken off a ship, and hung up by its own middle
  const parts = PIECES.slice(0, FALLEN).map(({ id, name }) => {
    const at = SPOTS[id as Fallen]
    const o = new T.Group()
    ship.pieces[id].forEach((p, i) => { const [x, y, z] = at.middle[i]; p.visible = true; p.position.set(-x, -y + i * 0.75, -z + i * 1.4); o.add(p) })
    o.position.set(at.x, land.height(at.x, at.z) + at.high + (id === 'glass' ? 0 : 0.6), at.z)
    o.rotation.set(...at.turn)
    root.add(o)
    return { id, name, o, at, taken: false, gone: 0 }
  })
  solid(hull)
  parts.forEach((p) => solid(p.o))
  /** How many are there still, whichever of them it was that somebody took before. */
  const lie = () => parts.filter((p) => !p.taken).slice(0, Math.max(0, left(story()).pieces))
  const things = [...parts.map((p) => ({ o: p.o, kind: 'piece', x: p.at.x, z: p.at.z, r: 0 })), { o: hull, kind: 'hull', x: HULL.x, z: HULL.z, r: left(story()).hull ? HULL.r : 0 }]
  let door: Door | null = null
  let sinks = 0
  let near: (typeof parts)[number] | 'hull' | 'sign' | null = null
  let time = 0
  if (!left(story()).hull) hull.visible = false
  /** Nothing of it counts before Tilda has asked for it. */
  const asked = () => open(story()).some((q) => q.id === 'wreck')
  return {
    things,
    /** Where there is something to fetch, from the middle of the site. */
    where: () => (lie().length ? lie().map((p) => p.at) : left(story()).hull ? [HULL] : []),
    hint(): string | null {
      if (!near) return null
      if (near === 'sign') return 'E: read the sign'
      if (near === 'hull') return lie().length ? `The hull. ${lie().length} ${lie().length > 1 ? 'pieces' : 'piece'} of it still ${lie().length > 1 ? 'lie' : 'lies'} around here` : 'E: tie Tilda’s rope to the hull'
      return `${near.name}. E: pick it up`
    },
    use(): boolean {
      if (!near) return false
      if (near === 'sign') return note('It is written in no alphabet. Under it, in pencil: NOT MINE EITHER. T., 1987', 'space'), true
      if (!asked()) return note('First the door. She can pull nothing through one that is dead', 'space'), true
      if (near === 'hull') {
        if (lie().length) return sound.clang(4), note('Not without the rest of it', 'space'), true
        did('rope')
        door = buildDoor()
        door.root.rotation.x = -Math.PI / 2
        const flat = new T.Group().add(door.root)
        flat.scale.setScalar(2.7)
        flat.position.set(HULL.x, land.height(HULL.x, HULL.z) + 0.5, HULL.z + 10.8)
        root.add(flat)
        sinks = 0.01
        things[things.length - 1].r = 0
        sound.warp('drop')
        return true
      }
      near.taken = true
      sound.clang(9)
      note(near.at.say, 'space')
      did('wreck')
      return true
    },
    tick(x: number, z: number, seconds: number, afoot: boolean) {
      time += seconds
      const here = lie()
      near = null
      let best = 0
      const try_ = (what: typeof near, at: { x: number; z: number; r: number }) => { const off = Math.hypot(at.x - x, at.z - z) - at.r - 8; if (afoot && off < best) [best, near] = [off, what] }
      for (const p of here) try_(p, p.at)
      if (!sinks && hull.visible) try_('hull', HULL)
      try_('sign', { x: -9, z: -36, r: 1 })
      for (const p of parts) {
        // it folds itself up, which it should not be able to
        p.gone = Math.min(1, Math.max(0, p.gone + (here.includes(p) ? -1 : 1) * seconds * 3))
        p.o.visible = p.gone < 1
        p.o.scale.setScalar(Math.max(0.001, 1 - p.gone))
      }
      if (door) {
        door.tick(seconds)
        sinks += seconds
        const k = Math.max(0, sinks - 0.9) / 1.5
        hull.position.y = land.height(HULL.x, HULL.z) + 1.5 - k * k * 13
        ship.root.rotation.z = -0.3 + Math.sin(time * 30) * 0.03 * Math.min(1, k * 3)
        if (k > 1) { hull.visible = false; door.open(false) }
        if (door.gone()) { door.dispose(); door = null }
      }
    },
    dispose() { door?.dispose(); ship.dispose(); scrap(root) },
  }
}
