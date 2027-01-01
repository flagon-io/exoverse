/** The pictures of Dolores' own story on /lore: "Table Four". The words are in content/comics/table-four/issue.json. */
import * as T from 'three'
import { buildAlien } from '@/scene/people/aliens'
import type { Feeling } from '@/rules/people/faces'
import { build, lens, type Panel, settle, v } from './scarf'
import { place } from './stage'
import type { Printed } from './print'
import type { V } from './studio'

/** The floor in there, and the tables along the window: see worlds/laststop.ts. */
export const [Y, NORTH] = [1.2, [-38, -27, -16, -4, 8, 20]]
export const TOP = Y + 2.86
/** The diner, with every table laid, and Dolores wherever she is wanted. turn: which way she looks, 0 is out of the window. */
export function diner(from: V, to: V, fov: number, { at, turn, feel, look, alone = false, laid = true, talk = false }: { at: [number, number]; turn: number; feel: Feeling; look?: V; /** Nobody else in there. */ alone?: boolean; laid?: boolean; talk?: boolean }, more?: (scene: T.Scene) => (t: number, s: number) => void): Printed {
  const p = place('laststop', { shade: 70 })
  const camera = lens(fov, from, to)
  // she is in two places at once otherwise
  const twins: T.Object3D[] = []
  p.scene.traverse((o) => {
    if (Math.hypot(o.position.x + 3, o.position.z + 70.4) < 0.6 && o.children.length) twins.push(o)
    if (alone && ((o.children.length && Math.abs(o.position.x) < 60 && o.position.z > -128 && o.position.z < -44) || ('geometry' in o && (o as T.Mesh).geometry.getAttribute('who')))) twins.push(o)
  })
  if (laid) build(p.scene, (m) => { for (const x of NORTH) for (const [dx, z] of [[-0.85, -86], [0.85, -86], [-0.85, -83.7], [0.85, -83.7]] as const) m.can(x + dx, TOP, z, 0.62, 0.1, '#fffaf0', 0.72, 20).can(x + dx * 0.35, TOP, z + 0.85, 0.2, 0.42, '#3fb3a6', 0.27, 12).bar([x + dx * 1.95, TOP + 0.05, z - 0.4], [x + dx * 1.95, TOP + 0.05, z + 0.4], 0.09, '#8d99a8') })
  const a = buildAlien('bowl', '#ff9a6a', '#53c4b4', 'Dolores')
  a.root.position.set(at[0], Y, at[1])
  a.root.rotation.y = turn
  // so close, her water would be all that one sees
  a.root.traverse((o) => { if (o instanceof T.Mesh) { o.castShadow = o.receiveShadow = !o.material.transparent; if (o.material.transparent && o.material.opacity === 0.26) o.material = Object.assign(o.material.clone(), { opacity: 0.13 }) } })
  a.feel(feel)
  if (look) a.look(v(look))
  const lamp = new T.PointLight('#ffe0b4', 45, 17, 1.5)
  lamp.position.set(...from).lerp(a.root.position, 0.55).setY(Y + 7.6)
  p.scene.add(a.root, lamp)
  const also = more?.(p.scene)
  const tick = (t: number, s: number) => { p.tick(camera, s, [at[0], at[1]]); for (const o of twins) o.visible = false; a.tick(s, 0, talk); also?.(t, s) }
  settle((s) => tick(0, s))
  return { scene: p.scene, camera, reach: 150, who: [a.root], tick }
}
export const TABLE: Record<string, Panel> = {
  'dolores-0': { size: [1280, 1000], make: () => { const p = place('laststop', { shade: 170 }); p.scene.traverse((o) => { if (o.name === 'read me') o.visible = false }); const camera = lens(58, [30, 9, 26], [-6, 27, -90]); return { scene: p.scene, camera, reach: 210, tick: (_, s) => p.tick(camera, s, [0, -50]) } } },
  'dolores-1': { size: [1280, 860], make: () => diner([4.2, 11.6, -60.4], [3.3, 6.2, -65.4], 42, { at: [-6, -70.6], turn: Math.PI, feel: 'neutral' }, (scene) => {
    const page = build(scene, (m) => {
      m.box(0, -0.1, 0, 6.2, 4.4, 0.2, '#7a3a3a', true)
      for (const k of [-1, 1]) m.box(k * 1.46, 0.08, 0.14, 2.86, 4.04, 0.12, '#fff6e0', true)
      for (const [text, y, high, ink] of [['BREAKFAST', 3.5, 0.62, '#c0332a'], ['400', 2.75, 1.2, '#2b2438'], ['with a view', 1.9, 0.5, '#2b2438'], ['Cpt. Quorl', 1.2, 0.5, '#2b2438']] as const) m.word(text, 1.46, y, 0.24, high, ink, { hand: true })
      for (let i = 0; i < 6; i++) m.box(-1.46, 0.6 + i * 0.52, 0.22, 2.2, 0.05, 0.02, '#c9b6a0', true)
    }, [2.4, Y + 4.7, -64.2])
    page.rotation.x = -1.35
    return () => {}
  }) },
  'dolores-2': { size: [1280, 860], make: () => diner([6.5, 7.8, -77.4], [-6, 4.9, -83], 50, { at: [-9.2, -80.4], turn: -Math.PI / 2 - 0.5, feel: 'busy', look: [-3, 4, -84] }) },
  'dolores-3': { size: [1600, 720], make: () => diner([26, 9.4, -77.4], [-14, 3.4, -86], 42, { at: [11.6, -79.6], turn: -2.35, feel: 'busy' }, (scene) => {
    const w = buildAlien('waiter', '#cfd6dc', '#e8384f', 'Clatterbox')
    w.root.position.set(12.4, Y, -76.6)
    w.root.rotation.y = -2.0
    w.feel('worried')
    w.root.traverse((o) => { if (o instanceof T.Mesh) o.castShadow = o.receiveShadow = true })
    scene.add(w.root)
    return (_, s) => w.tick(s, 0, true)
  }) },
  'dolores-4': { size: [1280, 860], make: () => diner([3.4, 8.2, -59.6], [-3.6, 6, -69], 44, { at: [-2.4, -70.2], turn: Math.PI + 0.35, feel: 'bored', look: [-7, 6, -61] }) },
  'dolores-5': { size: [1280, 860], seconds: 5, make: () => diner([1.6, 8.4, -60.6], [-1.3, 6.3, -71], 34, { at: [-1.6, -70.2], turn: Math.PI - 0.15, feel: 'happy', look: [1.6, 7.4, -58] }) },
}
