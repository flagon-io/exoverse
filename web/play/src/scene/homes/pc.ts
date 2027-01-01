/** Computers that show their insides: the fans turn and light up while it is on. Whether one is on is known in this game and nowhere else. */
import * as T from 'three'
import type { Item } from '@/rules/home/layout'
import { PC } from '@/rules/home/furniture'

const on = new Map<string, boolean>()
export const pcOn = (id: string) => on.get(id) ?? false
export const switchPc = (id: string, to: boolean) => void on.set(id, to)

/** One that hangs on the wall; a tower keeps its insides to itself. */
export const opensUp = (i: Item) => i.kind === 'wallpc' || (i.kind === 'computer' && i.w > i.d)
/** What moves and shines in one that hangs on the wall, and the pane in front of it. It stands at the middle, for whoever draws it to put where it goes. */
export function buildPc(id: string, [w, h, deep]: [number, number, number]) {
  const root = new T.Group()
  const made: { dispose: () => void }[] = []
  const keep = <V extends { dispose: () => void }>(v: V) => (made.push(v), v)
  const flat = keep(new T.PlaneGeometry(1, 1))
  const pane = new T.Mesh(flat, keep(new T.MeshBasicMaterial({ color: '#cfe6f2', transparent: true, opacity: 0.13, side: T.DoubleSide, depthWrite: false })))
  pane.scale.set(w - 0.06, h - 0.06, 1)
  pane.position.set(0, h / 2, deep / 2 - 0.03)
  // light across the glass, in two strokes
  const gleam = keep(new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.16, depthWrite: false }))
  for (const [x, wide] of [[-0.42, 0.2], [-0.2, 0.07]]) {
    const o = new T.Mesh(keep(new T.ShapeGeometry(new T.Shape([[x, 0.05], [x + wide, 0.05], [x + wide + 0.5, h - 0.05], [x + 0.5, h - 0.05]].map(([a, b]) => new T.Vector2(a, b))))), gleam)
    o.position.z = deep / 2 - 0.02
    root.add(o)
  }
  root.add(pane)
  const blade = keep(new T.ShapeGeometry(new T.Shape([[0.16, -0.1], [0.94, -0.36], [0.9, 0.12], [0.2, 0.14]].map(([a, b]) => new T.Vector2(a, b)))))
  const dark = keep(new T.MeshBasicMaterial({ color: '#4a4d57' }))
  const ring = keep(new T.RingGeometry(0.82, 1, 36))
  const disc = keep(new T.CircleGeometry(0.82, 36))
  const fans = PC.fans(w, h, deep).map((f) => {
    const g = new T.Group()
    g.position.set(f.x, f.y, f.z)
    g.scale.setScalar(f.r)
    const wheel = new T.Group()
    const m = f.color ? keep(new T.MeshBasicMaterial({ color: f.color })) : dark
    for (let i = 0; i < 7; i++) { const b = new T.Mesh(blade, m); b.rotation.z = (i / 7) * Math.PI * 2; b.position.z = 0.02 / f.r; wheel.add(b) }
    g.add(wheel)
    const rim = f.color ? keep(new T.MeshBasicMaterial({ color: f.color })) : null
    const back = f.color ? keep(new T.MeshBasicMaterial({ color: f.color })) : null
    if (rim && back) { const [a, b] = [new T.Mesh(ring, rim), new T.Mesh(disc, back)]; a.position.z = 0.012 / f.r; b.position.z = 0.008 / f.r; g.add(a, b) }
    root.add(g)
    return { ...f, wheel, m, rim, back, hue: f.color ? new T.Color(f.color).getHSL({ h: 0, s: 0, l: 0 }).h : 0 }
  })
  const strip = keep(new T.MeshBasicMaterial({ color: '#33363f' }))
  for (const [x, y, z, a] of PC.strips(w, h, deep)) {
    const o = new T.Mesh(flat, strip)
    o.scale.set(0.035, 0.12, 1)
    o.position.set(x, y, z)
    o.rotation.z = a
    root.add(o)
  }
  root.userData.item = id
  let [fast, time] = [0, 0]
  const c = new T.Color()
  return {
    root,
    tick(seconds: number) {
      time += seconds
      fast += (+pcOn(id) - fast) * (1 - Math.exp(-(pcOn(id) ? 1.6 : 0.9) * seconds))
      if (fast < 0.002 && !pcOn(id)) fast = 0
      for (const f of fans) {
        f.wheel.rotation.z -= seconds * fast * (f.color ? 11 : 15)
        if (!f.rim || !f.back) continue
        c.setHSL((f.hue + Math.sin(time * 0.5 + f.y * 3) * 0.07 + 1) % 1, 0.85, 0.62)
        f.rim.color.set('#aab0ba').lerp(c, fast)
        ;(f.m as T.MeshBasicMaterial).color.set('#8b909b').lerp(c, fast).multiplyScalar(1 - fast * 0.1)
        f.back.color.set('#3a3d47').lerp(c, fast * 0.55)
      }
      strip.color.set('#33363f').lerp(c.setHSL((0.36 + Math.sin(time * 0.7) * 0.05) % 1, 0.9, 0.62), fast)
    },
    dispose: () => made.forEach((m) => m.dispose()),
  }
}
