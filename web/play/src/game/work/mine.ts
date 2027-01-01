/** The moon mine: old rails that lead away from the wreck, and what is at the end of them. Everybody sees it as far as they have repaired it themselves. */
import * as T from 'three'
import { countdown } from '@/rules/things/garden'
import { broken, crate, crateIn, MINE, type Repair } from '@/rules/lab/mine'
import { covers, lacking, tellLoad } from '@/rules/things/goods'
import { rect } from '@/rules/home/house'
import type { Point } from '@/rules/home/plan'
import type { Site } from '@/rules/space/planets'
import { flies, stepOf, wants, WRECK } from '@/rules/story/story'
import { note } from '@/state/game'
import { still } from '@/scene/earth/land'
import type { startSound } from '@/engine/sound/sound'
import { clock, deed, did, doing, story } from '@/state/story'
import { bar, type Land, type Pad, ring, scrap, thing } from '@/scene/space/surface'

const paint = (c: string) => new T.Color(c)
/** The middle of it, and where each thing stands from there. The drill, the press and the crate are in a row, along the rails. */
const [CX, CZ] = [-178, -84]
const AT: Record<Repair | 'crate', { x: number; z: number; r: number }> = { drill: { x: -26, z: 0, r: 7 }, cart: { x: -7, z: 5.5, r: 2.6 }, press: { x: 12, z: -5, r: 4.4 }, crate: { x: 26, z: 0, r: 3.4 }, line: { x: 24, z: -16, r: 3 } }
/** Where the cart turns around. */
const [FROM, TO] = [-17, 20]
/** What has to be level for it, for whoever makes the ground. */
export const minePads = (site: Site): Pad[] => (site.id === WRECK.site ? [{ x: CX, z: CZ, r: 44 }] : [])
/** Where the rails run from the wreck to there, from 0 to 1. */
const way = (k: number): Point => { const [ax, az, bx, bz] = [-22, -42, CX + 42, CZ]; return [ax + (bx - ax) * k, az + (bz - az) * k + Math.sin(k * 5) * 5 * (1 - k)] }
/** Where no stones lie. */
export const mineSwept = (site: Site, x: number, z: number) => site.id === WRECK.site && (Math.hypot(x - CX, z - CZ) < 46 || (x < -18 && x > CX && Math.abs(z - way((x + 22) / (CX + 64))[1]) < 5))
const SAY: Record<Repair, string> = {
  drill: 'It goes down as far as it likes. Nobody has asked it to stop',
  cart: 'Back and forth. It does not know that you are watching, or it does, and does not mind',
  press: 'Metal goes in, light comes out. Keep your sleeves where they are',
  line: 'It gurgles. It ends in the hall below your hatch',
}

export function startMine(scene: T.Object3D, site: Site, land: Land, sound: ReturnType<typeof startSound>) {
  if (site.id !== WRECK.site) return null
  const root = new T.Group()
  scene.add(root)
  const yard = new T.Group()
  yard.position.set(CX, land.height(CX, CZ), CZ)
  root.add(yard)
  const [iron, rust, dark, gold, bone, blue, dust] = ['#7f8794', '#b0623c', '#3d4150', '#e0a93a', '#f1ead9', '#2f6fb5', '#77757d'].map(paint)
  const put = (o: T.Object3D, x: number, y: number, z: number, into: T.Object3D = yard) => { o.position.set(x, y, z); into.add(o); return o }

  // the old rails, laid over the hills, with a gap here and there where somebody needed a piece of rail
  root.add(thing((s) => {
    const n = 26
    for (let i = 0; i < n; i++) {
      const [[ax, az], [bx, bz]] = [way(i / n), way((i + 1) / n)]
      const d = Math.hypot(bx - ax, bz - az)
      const [u, w] = [-(bz - az) / d, (bx - ax) / d]
      const on = (x: number, z: number, side: number, up: number): [number, number, number] => [x + u * side, land.height(x + u * side, z + w * side) + up, z + w * side]
      bar(s, on(ax, az, -2.3, 0.12), on(ax, az, 2.3, 0.12), 0.5, rust)
      if (i % 7 === 4) continue
      for (const side of [-1.5, 1.5]) bar(s, on(ax, az, side, 0.42), on(bx, bz, side, 0.42), 0.2, iron)
    }
  }))
  // and the ones in the yard, which are straight
  yard.add(thing((s) => {
    for (let x = FROM - 3; x <= 42; x += 3) s.prism(rect(x - 0.35, -2.2, 0.7, 4.4), 0, 0.22, rust)
    for (const z of [-1.5, 1.5]) s.prism(rect(FROM - 4, z - 0.1, 46 - FROM, 0.2), 0.22, 0.48, iron)
    // what came out of the hole, back when it did
    for (let i = 0; i < 9; i++) { const a = 1.9 + i * 0.42; s.add(new T.IcosahedronGeometry(2.1 + ((i * 5) % 4) * 0.5, 0).scale(1.2, 0.75, 1).rotateY(i * 1.3).translate(AT.drill.x + Math.cos(a) * 12.5, 0.4, Math.sin(a) * 12.5), dust, 179) }
  }))

  // the drill: a tower over a hole, with a screw in it that goes all the way down
  const tower = new T.Group()
  put(tower, AT.drill.x, 0, 0)
  tower.add(thing((s) => {
    s.prism(ring(10, 4.4), 0, 0.9, iron)
    s.prism(ring(10, 2.7), 0.9, 0.96, dark)
    const legs = ring(4, 6.2)
    legs.forEach(([x, z], i) => {
      const [a, b] = [legs[(i + 1) % 4], 0.34]
      bar(s, [x, 0, z], [x * 0.2, 25, z * 0.2], 0.5, gold)
      for (const h of [7, 14]) { const k = 1 - (0.8 * h) / 25; bar(s, [x * k, h, z * k], [a[0] * k, h, a[1] * k], b, gold) }
      const [k, m] = [1 - (0.8 * 7) / 25, 1 - (0.8 * 14) / 25]
      bar(s, [x * k, 7, z * k], [a[0] * m, 14, a[1] * m], 0.2, iron)
    })
    s.prism(rect(-1.9, -1.9, 3.8, 3.8), 24.6, 25.5, iron)
  }))
  const wheel = put(thing((s) => { s.add(new T.TorusGeometry(1.7, 0.24, 6, 16), dark, 60); for (let i = 0; i < 3; i++) { const a = (i * Math.PI) / 3; bar(s, [Math.cos(a) * 1.7, Math.sin(a) * 1.7, 0], [-Math.cos(a) * 1.7, -Math.sin(a) * 1.7, 0], 0.18, iron) } }), 0, 27.2, 0, tower)
  const screw = put(thing((s) => {
    bar(s, [0, 0, 0], [0, 17, 0], 0.7, iron)
    s.prism(rect(-1.3, -1.3, 2.6, 2.6), 15, 18.4, blue)
    // one long blade around it
    for (let i = 0; i < 40; i++) {
      const [a, b] = [i * 0.62, (i + 1) * 0.62]
      const p = (t: number, r: number, k: number): [number, number, number] => [Math.cos(t) * r, 0.4 + k * 0.3, Math.sin(t) * r]
      s.triangles([p(a, 0.3, i), p(a, 1.75, i), p(b, 1.75, i + 1), p(a, 0.3, i), p(b, 1.75, i + 1), p(b, 0.3, i + 1)], bone)
    }
  }), 0, 0, 0, tower)

  // the cart
  const wheels: T.Object3D[] = []
  const cart = put(new T.Group(), 0, 0, 0) as T.Group
  cart.add(thing((s) => {
    const [a, b] = [[[-2, -1.3], [2, -1.3], [2, 1.3], [-2, 1.3]], [[-2.7, -1.8], [2.7, -1.8], [2.7, 1.8], [-2.7, 1.8]]] as [Point[], Point[]]
    a.forEach((p, i) => { const q = a[(i + 1) % 4]; const [c, d] = [b[i], b[(i + 1) % 4]]; s.triangles([[p[0], 1.1, p[1]], [q[0], 1.1, q[1]], [d[0], 3.3, d[1]], [p[0], 1.1, p[1]], [d[0], 3.3, d[1]], [c[0], 3.3, c[1]]], rust); bar(s, [c[0], 3.3, c[1]], [d[0], 3.3, d[1]], 0.24, iron) })
    s.prism(rect(-2.1, -1.4, 4.2, 2.8), 0.9, 1.12, dark)
  }))
  for (const [x, z] of [[-1.4, -1.5], [1.4, -1.5], [1.4, 1.5], [-1.4, 1.5]]) wheels.push(put(thing((s) => { s.add(new T.CylinderGeometry(0.62, 0.62, 0.3, 12).rotateX(Math.PI / 2), iron, 40); s.prism(rect(-0.1, -0.2, 0.2, 0.4), -0.5, 0.5, dark) }), x, 0.92, z, cart))
  const load = put(thing((s) => { for (let i = 0; i < 6; i++) s.add(new T.IcosahedronGeometry(0.85, 0).rotateY(i).translate(-1.6 + (i % 3) * 1.6, 2.9 + (i % 2) * 0.25, i < 3 ? -0.6 : 0.7), i % 2 ? dust : paint('#c98d5a'), 179) }), 0, 0, 0, cart)

  // the press: two posts, and a very heavy head between them
  const press = put(new T.Group(), AT.press.x, 0, AT.press.z)
  press.add(thing((s) => {
    s.prism(rect(-3.2, -2, 6.4, 4), 0, 1.6, iron)
    for (const x of [-2.6, 2.6]) s.prism(rect(x - 0.45, -0.7, 0.9, 1.4), 1.6, 10.5, gold)
    s.prism(rect(-3.4, -1.1, 6.8, 2.2), 10.5, 12, gold)
    s.prism(rect(-1.2, -1.2, 2.4, 2.4), 1.6, 2.1, dark)
    // out of there, and over to the crate
    const [a, b] = [[1.2, 1.95, 0], [16.8, 3.5, -1.6]] as [number, number, number][]
    const d = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2])
    s.add(new T.BoxGeometry(d.length(), 0.3, 1.7).rotateZ(Math.atan2(d.y, d.x)).rotateY(-Math.atan2(d.z, d.x)).translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), dark, 30)
    for (const k of [0.45, 0.85]) for (const z of [-0.7, 0.7]) bar(s, [a[0] + d.x * k, 0, d.z * k + z], [a[0] + d.x * k, a[1] + d.y * k, d.z * k + z], 0.2, iron)
  }))
  const head = put(thing((s) => { s.prism(rect(-2, -1.3, 4, 2.6), 0, 2.4, rust); bar(s, [0, 2.4, 0], [0, 5.6, 0], 0.8, iron); s.prism(ring(7, 0.5), -0.05, 0, dark) }), 0, 5, 0, press)
  const hot = still(new T.MeshBasicMaterial({ color: '#46b4ff' }))
  const glow = put(new T.Mesh(new T.CylinderGeometry(0.85, 0.85, 0.5, 8), hot), 0, 2.35, 0, press)

  // the crate, and what one sees in it
  const box = put(thing((s) => {
    for (const [x, z, w, d] of [[-3, -2.2, 6, 0.3], [-3, 1.9, 6, 0.3], [-3, -1.9, 0.3, 3.8], [2.7, -1.9, 0.3, 3.8]] as const) s.prism(rect(x, z, w, d), 0.2, 2.7, bone)
    s.prism(rect(-2.8, -2, 5.6, 4), 0.1, 0.4, dark)
    for (const x of [-3.05, 2.75]) for (const z of [-2.25, 1.95]) s.prism(rect(x, z, 0.3, 0.3), 0, 3, rust)
  }), AT.crate.x + 5, 0, AT.crate.z - 7)
  const [mx, mz] = [box.position.x, box.position.z]
  const lumps = Array.from({ length: 12 }, (_, i) => {
    const [x, y, z] = [-2 + (i % 4) * 1.33, 0.75 + Math.floor(i / 8) * 0.8, i % 8 < 4 ? -0.95 : 0.95]
    const metal = put(thing((s) => s.add(new T.IcosahedronGeometry(0.72, 0).rotateY(i * 1.7), paint('#c98d5a'), 179)), x, y, z, box)
    const charge = put(new T.Mesh(new T.CylinderGeometry(0.5, 0.5, 0.8, 8), hot), x, y, z, box)
    return { metal, charge }
  })

  // the line home: a reel with a hose on it, and a small blue door lying flat that the end hangs into
  put(thing((s) => {
    for (const z of [-1.5, 1.5]) { bar(s, [-1.4, 0, z], [0, 3, z], 0.3, iron); bar(s, [1.4, 0, z], [0, 3, z], 0.3, iron) }
    s.add(new T.CylinderGeometry(1.7, 1.7, 2, 14).rotateX(Math.PI / 2).translate(0, 3, 0), paint('#4f9a57'), 40)
    for (const z of [-1.1, 1.1]) s.add(new T.CylinderGeometry(2.3, 2.3, 0.2, 14).rotateX(Math.PI / 2).translate(0, 3, z), gold, 40)
  }), AT.line.x, 0, AT.line.z)
  const hose = put(thing((s) => {
    const p = Array.from({ length: 13 }, (_, i): [number, number, number] => { const k = i / 12; return [AT.line.x - 1.6 - k * 7.5, 0.25 + 2.75 * (1 - k) ** 1.6 + Math.sin(k * Math.PI) * 0.35, AT.line.z + Math.sin(k * 6) * 0.9] })
    p.slice(1).forEach((q, i) => bar(s, p[i], q, 0.55, paint('#4f9a57')))
  }), 0, 0, 0)
  const drain = put(new T.Group(), AT.line.x - 9.4, 0.1, AT.line.z)
  drain.add(thing((s) => s.add(new T.TorusGeometry(1.9, 0.32, 6, 18).rotateX(Math.PI / 2).translate(0, 0.2, 0), blue, 60)))
  const pool = put(new T.Mesh(new T.CircleGeometry(1.75, 20).rotateX(-Math.PI / 2), hot), 0, 0.24, 0, drain)

  const sign = put(thing((s) => {
    bar(s, [0, -0.4, 0], [0, 4.4, 0], 0.22, paint('#8a5a3a'))
    s.add(new T.BoxGeometry(5, 2.2, 0.2).rotateZ(0.05).translate(0, 4.4, 0.12), paint('#f6ead0'), 30)
    for (const [y, w] of [[4.95, 3.8], [4.4, 2.2], [3.9, 3.2]] as const) s.add(new T.BoxGeometry(w, 0.18, 0.06).rotateZ(0.05).translate(0, y, 0.25), paint('#c9542f'), 30)
  }), 40, 0, 7)
  sign.rotation.y = 0.9
  root.traverse((c) => { if (c instanceof T.Mesh && c.material !== hot) c.castShadow = c.receiveShadow = true })

  const spot = { ...AT, crate: { x: mx, z: mz, r: 3.4 }, sign: { x: 40, z: 7, r: 0.6 } }
  type Near = keyof typeof spot
  // the cart moves, so nobody runs into it
  const things = (['drill', 'press', 'crate', 'line', 'sign'] as const).map((id) => ({ o: yard, kind: 'mine', x: CX + spot[id].x, z: CZ + spot[id].z, r: spot[id].r }))
  // under the belt from the press to the crate there is no way through
  for (const k of [18, 21.5, 25]) things.push({ o: yard, kind: 'mine', x: CX + k, z: CZ + AT.press.z - (k - 13) * 0.1, r: 1.3 })
  let near: Near | null = null
  let time = 0
  let run = 0
  let beat = 0
  let shown = -1
  /** How things stand, by how much is repaired: whatever isn't yet leans, lies about or hangs. */
  function pose(built: number) {
    shown = built
    tower.rotation.set(0, 0, built > 0 ? 0 : 0.075)
    screw.rotation.set(0, 0, built > 0 ? 0 : -0.1)
    screw.position.y = built > 0 ? -3 : 1.2
    cart.position.set(built > 1 ? FROM : AT.cart.x, built > 1 ? 0 : 1.7, built > 1 ? 0 : AT.cart.z)
    cart.rotation.set(built > 1 ? 0 : 1.75, built > 1 ? 0 : 0.35, 0)
    wheels[3].position.set(...(built > 1 ? [-1.4, 0.92, 1.5] : [-3.4, 0.6, -1.5]) as [number, number, number])
    load.visible = built > 1
    head.rotation.z = built > 2 ? 0 : 0.2
    head.position.y = built > 2 ? 5 : 3.2
    glow.visible = built > 2
    hose.visible = pool.visible = built > 3
    drain.rotation.z = built > 3 ? 0 : 0.35
  }
  pose(story().mine.built)
  const looking = () => { const q = doing().find((o) => o.id === 'mine'); return q ? stepOf(story(), q).i : -1 }
  return {
    things,
    /** Where there is something to do, for whoever looks for it. */
    where: (): { x: number; z: number }[] => { const i = looking(); return i < 0 ? [] : i === 0 ? [{ x: CX + 40, z: CZ }] : [things[i === 2 ? 2 : 0]] },
    hint(): string | null {
      if (!near) return null
      const s = story()
      if (near === 'sign') return 'E: read the sign'
      if (near === 'crate') {
        const c = crate(s, clock())
        if (!c) return 'An empty crate. The drill would fill it, if it turned'
        const name = c.what === 'charge' ? (c.many === 1 ? 'charge' : 'charges') : 'metal'
        const left = crateIn(s, clock())
        return c.many ? `${c.many} of ${c.holds} ${name} in the crate, ${left ? `full in ${countdown(left.full)}` : 'and no room for more'}. E: take it` : `The crate is empty. The next ${c.what === 'charge' ? 'charge' : 'lump of metal'} in ${countdown(left?.next ?? 0)}`
      }
      const i = MINE.findIndex((m) => m.id === near)
      const m = MINE[i]
      if (i < s.mine.built) return `${m.name}. ${SAY[m.id]}`
      const next = broken(s)!
      if (!wants(s, `mine:${m.id}`)) return `${m.name}. ${next.id === m.id ? (looking() === 2 ? 'First see what is in the crate' : flies(s) ? 'Not yet. Ask Tilda' : m.say) : `First: ${next.name.toLowerCase()}`}`
      return covers(s.goods, m.cost) ? `${m.name}. E: repair it with ${tellLoad(m.cost)}` : `${m.name}. ${m.say}. You still need ${tellLoad(lacking(s.goods, m.cost))}`
    },
    use(): boolean {
      if (!near) return false
      const s = story()
      if (near === 'sign') return note('OUT OF ORDER. SO IS THE OFFICE. T.', 'space'), true
      if (near === 'crate') {
        const c = crate(s, clock())
        const out = c?.many ? deed({ do: 'empty' }) : null
        if (!c?.many) return sound.clang(4), true
        if (!out) return note(c.what === 'charge' ? 'You can’t carry any more charges' : 'Your pockets are full', 'goods'), true
        sound.clang(8)
        const got = c.what === 'charge' ? (out.story.tank.charge ?? 0) - (s.tank.charge ?? 0) : (out.story.goods.metal ?? 0) - (s.goods.metal ?? 0)
        note(`+${got} ${c.what === 'charge' ? (got === 1 ? 'charge' : 'charges') : 'metal'}`, 'goods')
        return true
      }
      if (deed({ do: 'mend', what: near })) return sound.clang(11), sound.warp('charge'), true
      return sound.clang(4), true
    },
    tick(x: number, z: number, seconds: number, afoot: boolean) {
      time += seconds
      const s = story()
      const { built } = s.mine
      if (built !== shown) pose(built)
      near = null
      let best = 0
      const [px, pz] = [x - CX, z - CZ]
      if (Math.hypot(px, pz) > 260) return
      if (afoot && Math.hypot(px, pz) < 50 && looking() === 0) did('rails')
      if (afoot) for (const id of Object.keys(spot) as Near[]) {
        if (id === 'cart' && built > 1) continue
        const off = Math.hypot(spot[id].x - px, spot[id].z - pz) - spot[id].r - 6
        // what one came for goes first, where two things stand close together
        const rank = off - (off < 0 && wants(s, id === 'crate' ? 'mine:empty' : `mine:${id}`) ? 6 : 0)
        if (rank < best) [best, near] = [rank, id]
      }
      if (built > 0) {
        screw.rotation.y -= seconds * 2.6
        screw.position.y = -3 + Math.sin(time * 0.5) * 1.6
        wheel.rotation.z += seconds * 1.9
      }
      if (built > 1) {
        // out full, back empty, and a rest at both ends
        run = (run + seconds / 16) % 1
        const k = run < 0.1 ? 0 : run < 0.45 ? (run - 0.1) / 0.35 : run < 0.6 ? 1 : run < 0.95 ? 1 - (run - 0.6) / 0.35 : 0
        const at = FROM + (TO - FROM) * k * k * (3 - 2 * k)
        for (const w of wheels) w.rotation.z -= (at - cart.position.x) / 0.62
        cart.position.x = at
        load.visible = run > 0.05 && run < 0.52
      }
      if (built > 2) {
        // up slowly, and down all at once
        beat = (beat + seconds / 3.2) % 1
        head.position.y = beat < 0.75 ? 2.7 + (beat / 0.75) * 2.6 : beat < 0.83 ? 5.3 - ((beat - 0.75) / 0.08) * 2.6 : 2.7
        glow.scale.y = beat < 0.75 ? 1 : 0.7
      }
      if (built > 3) pool.scale.setScalar(0.94 + Math.sin(time * 2.4) * 0.06)
      const c = crate(s, clock())
      const full = c ? Math.ceil((c.many / c.holds) * lumps.length) : 0
      lumps.forEach((l, i) => { l.metal.visible = i < full && c!.what === 'metal'; l.charge.visible = i < full && c!.what === 'charge' })
    },
    dispose: () => scrap(root),
  }
}
