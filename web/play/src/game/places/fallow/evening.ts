/**
 * Evening on Fallow. Every other world has one light, and so has this one, but it changes for good on the day the last chair is unfolded: the
 * sun goes down behind the hills, the lamps go on along the row, and nobody goes home. Whoever comes back finds it like that.
 */
import * as T from 'three'
import { dice } from '@/rules/base/rough'
import { still } from '@/scene/earth/land'

const [SKY, SUN, OVER, UNDER] = ['#38356a', '#aab4f0', '#8d8fd0', '#4d5a58'].map((c) => new T.Color(c))
/** How much of the light is left then, from the sun and from everywhere, and how bright what is painted on a board still is. */
const LEFT = { sun: 0.3, sky: 0.62, paint: 0.72 }
const STARS = 260

export function evening(root: T.Object3D, over: readonly [x: number, y: number, z: number]) {
  // there from the start, as one light more later on would mean that everything has to be got ready again
  const warm = new T.PointLight('#ffc983', 0, 70, 1.1)
  warm.position.set(...over)
  const roll = dice(1911)
  const spots = Array.from({ length: STARS }, () => { const [a, h] = [roll() * Math.PI * 2, 0.09 + roll() ** 1.6 * 1.3]; return [Math.sin(a) * Math.cos(h) * 7000, Math.sin(h) * 7000, Math.cos(a) * Math.cos(h) * 7000] }).flat()
  const dots = still(new T.PointsMaterial({ color: '#fff6dc', size: 2.4, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false }))
  const stars = new T.Points(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(spots, 3)), dots)
  stars.frustumCulled = false; stars.renderOrder = -49; stars.visible = false; stars.raycast = () => {}
  root.add(warm, stars)
  let day: { scene: T.Scene; sky: T.Color; lights: { l: T.Light; color: T.Color; ground: T.Color | null; bright: number }[]; suns: { o: T.Object3D; high: number }[]; paints: T.MeshBasicMaterial[] } | null = null
  let was = -1
  /** How it is by day, as whoever laid out the ground left it. */
  const noon = () => {
    const scene = root.parent
    if (!(scene instanceof T.Scene) || !(scene.background instanceof T.Color)) return null
    const lights = scene.children.flatMap((l) => (l instanceof T.DirectionalLight || l instanceof T.HemisphereLight ? [{ l: l as T.Light, color: l.color.clone(), ground: l instanceof T.HemisphereLight ? l.groundColor.clone() : null, bright: l.intensity }] : []))
    const suns = scene.children.flatMap((g) => { const o = g.children[0]; return g.renderOrder === -50 && g.children.length === 1 && o instanceof T.Mesh && o.material instanceof T.MeshBasicMaterial ? [{ o, high: o.position.y }] : [] })
    const paints: T.MeshBasicMaterial[] = []
    root.traverse((o) => { if (o instanceof T.Mesh && o.material instanceof T.MeshBasicMaterial && o.material.map) paints.push(o.material) })
    return { scene, sky: scene.background.clone(), lights, suns, paints }
  }
  /** late: from 0, the day that it always was, to 1. */
  return (late: number, x: number, z: number) => {
    stars.position.set(x, 0, z)
    if (late === was || (late === 0 && !day)) return
    day ??= noon()
    if (!day) return
    was = late
    ;(day.scene.background as T.Color).copy(day.sky).lerp(SKY, late)
    day.scene.fog?.color.copy(day.scene.background as T.Color)
    for (const { l, color, ground, bright } of day.lights) {
      l.color.copy(color).lerp(ground ? OVER : SUN, late)
      if (ground && l instanceof T.HemisphereLight) l.groundColor.copy(ground).lerp(UNDER, late)
      l.intensity = bright * (1 - late * (1 - (ground ? LEFT.sky : LEFT.sun)))
    }
    for (const { o, high } of day.suns) { o.position.y = high * (1 - late) - 700 * late; o.visible = late < 1 }
    for (const m of day.paints) m.color.setScalar(1 - (1 - LEFT.paint) * late)
    warm.intensity = 26 * late
    stars.visible = late > 0.4
    dots.opacity = Math.max(0, (late - 0.4) / 0.6)
  }
}
