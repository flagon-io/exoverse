/**
 * What stands on the lot while the house is being built, which takes some seconds: the same house as a model of paper. Its walls come
 * up one floor after the other, and the roof goes on last. The floor plan is here from the start, so there is nothing to wait for.
 */
import * as T from 'three'
import type { House } from '@/rules/home/house'
import { HOME_PLAN, type Point } from '@/rules/home/plan'
import { mix, pen, Solid, type Theme, WORLD } from '@/engine/paint/solid'
import { HOUSE, tint } from '@/engine/paint/tints'

const FLOORS = ['base', 'main', 'up'] as const
/** When each of them starts, and how long it takes, in seconds. */
const TIMES = { base: [0, 0.35], yard: [0.3, 0.6], main: [0.15, 0.6], up: [0.6, 0.6], roofs: [1.1, 0.5] } as const
const ease = (t: number) => { const u = Math.max(0, Math.min(1, t)) - 1; return 1 + 2.2 * u * u * u + 1.2 * u * u }

export function startRising({ BLOCKS, HOUSE: { infill }, ROOFS }: House, theme: Theme) {
  const root = new T.Group()
  const [paper, ink] = [new T.Color(WORLD[theme].paper), new T.Color(WORLD[theme].ink)]
  const faces = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
  const lines = pen(0.8)
  const layers = Object.fromEntries([...FLOORS, 'yard', 'roofs'].map((k) => [k, new T.Group()])) as Record<keyof typeof TIMES, T.Group>
  const made: T.BufferGeometry[] = []
  const put = (to: T.Object3D, s: Solid) => {
    for (const o of s.build(faces, lines) as T.Mesh[]) {
      o.castShadow = o.receiveShadow = o instanceof T.Mesh
      o.frustumCulled = false
      made.push(o.geometry)
      to.add(o)
    }
  }
  const lawn = new Solid()
  const lot = HOME_PLAN.site.lot
  if (lot) lawn.prism(lot, -0.3, 0, tint(theme, '#7cb043'), tint(theme, '#7cb043'), false)
  if (HOME_PLAN.site.apron) lawn.prism(HOME_PLAN.site.apron, -0.2, 0.05, tint(theme, HOUSE.stucco, 0.2))
  put(root, lawn)
  const wall = mix(paper, ink, 0.05)
  for (const k of FLOORS) {
    const s = new Solid()
    const walls = BLOCKS.filter((b) => b.kind === 'wall' && b.layer === k && b.high > 0.2)
    const y = Math.max(0, Math.min(...walls.map((b) => b.low)))
    layers[k].position.y = y
    for (const b of walls) s.prism(b.outline, Math.max(b.low, 0) - y, b.high - y, paper, wall)
    put(layers[k], s)
  }
  // the shed, the posts of whatever has a roof outside, and the fence: none of them is a wall of the house, and all of them stand on the ground
  const yard = new Solid()
  for (const b of BLOCKS) if (b.kind === 'siding' || b.kind === 'fence' || (b.kind === 'post' && b.layer !== 'ground')) yard.prism(b.outline, Math.max(b.low, 0), b.high, paper, wall)
  for (const [layer, a, b, low, tops] of infill) if (layer === 'ground') yard.side(a, b, [low, low], tops, paper, false)
  put(layers.yard, yard)
  const top = new Solid()
  for (const { outline, height } of ROOFS) {
    const at = outline.map(([x, z]): [number, number, number] => [x, height(x, z), z])
    const cut = T.ShapeUtils.triangulateShape(outline.map(([x, z]: Point) => new T.Vector2(x, z)), [])
    top.triangles(cut.flatMap((t) => t.map((i) => at[i])), mix(paper, ink, 0.16))
    at.forEach((p, i) => top.line(p, at[(i + 1) % at.length]))
  }
  put(layers.roofs, top)
  root.add(...Object.values(layers))
  let since = 0
  const pose = () => {
    for (const [k, [from, long]] of Object.entries(TIMES) as [keyof typeof TIMES, readonly [number, number]][]) {
      const t = (since - from) / long
      layers[k].visible = t > 0
      if (k === 'roofs') layers[k].position.y = 16 * (1 - ease(t))
      else layers[k].scale.y = Math.max(0.01, ease(t))
    }
  }
  pose()
  return {
    root,
    /** Whether there is more to come. */
    tick(seconds: number) {
      if (since > 2) return false
      since += matchMedia('(prefers-reduced-motion: reduce)').matches ? 9 : seconds
      pose()
      return true
    },
    dispose() {
      root.removeFromParent()
      made.forEach((g) => g.dispose())
      faces.dispose()
      lines.dispose()
    },
  }
}
