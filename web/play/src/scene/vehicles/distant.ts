/**
 * The ships of others from some way off: the same ship as it stands or flies, in as many pieces as it takes paints instead of fifty. It is
 * taken from the ship itself (ship.ts), so one can take the place of the other, and all that look alike share one.
 */
import * as T from 'three'
import { still } from '@/scene/earth/land'
import { buildShip } from './ship'

type Part = { points: number[]; normals: number[]; colors: number[]; from: T.Mesh | T.LineSegments; paint: T.Material }
export type Yard = ReturnType<typeof shipyard>
export function shipyard() {
  const kinds = new Map<string, { parts: T.Object3D[]; dispose: () => void }>()
  // lamps, glowing cells and fire, which are as bright whatever the light is
  const bright = [T.FrontSide, T.BackSide, T.DoubleSide].map((side) => still(new T.MeshBasicMaterial({ vertexColors: true, side })))
  function kind(hull: string, up: boolean, fuel: number) {
    const ship = buildShip(hull)
    // long enough for its legs to be where they belong
    for (let i = 0; i < 2; i++) ship.tick(30, { power: +up, legs: !up, on: up, fuel })
    ship.root.updateMatrixWorld(true)
    const parts = new Map<T.Material, Part>()
    const [p, turn] = [new T.Vector3(), new T.Matrix3()]
    const go = (o: T.Object3D) => {
      if (!o.visible) return
      o.children.forEach(go)
      if (!(o instanceof T.Mesh || o instanceof T.LineSegments)) return
      const own = o.material as T.MeshBasicMaterial
      const plain = own instanceof T.MeshBasicMaterial && !own.transparent && !own.vertexColors
      const paint = plain ? bright[own.side] : own
      if (!parts.has(paint)) parts.set(paint, { points: [], normals: [], colors: [], from: o, paint })
      const into = parts.get(paint)!
      const g: T.BufferGeometry = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry
      const [at, normal, color] = ['position', 'normal', 'color'].map((k) => g.getAttribute(k) as T.BufferAttribute | undefined)
      turn.getNormalMatrix(o.matrixWorld)
      for (let i = 0; i < at!.count; i++) {
        into.points.push(...p.fromBufferAttribute(at!, i).applyMatrix4(o.matrixWorld).toArray())
        if (normal) into.normals.push(...p.fromBufferAttribute(normal, i).applyNormalMatrix(turn).toArray())
        if (plain) into.colors.push(own.color.r, own.color.g, own.color.b)
        else if (color) into.colors.push(color.getX(i), color.getY(i), color.getZ(i))
      }
      if (g !== o.geometry) g.dispose()
    }
    go(ship.root)
    const all = [...parts.values()].map(({ from, paint, ...lists }) => {
      const g = new T.BufferGeometry()
      for (const [name, list] of [['position', lists.points], ['normal', lists.normals], ['color', lists.colors]] as const) if (list.length === lists.points.length) g.setAttribute(name, new T.BufferAttribute(new Float32Array(list), 3))
      const o = from instanceof T.Mesh ? new T.Mesh(g, paint) : new T.LineSegments(g, paint)
      Object.assign(o, { castShadow: from.castShadow, receiveShadow: from.receiveShadow, renderOrder: from.renderOrder, customDepthMaterial: from.customDepthMaterial })
      return o
    })
    return { parts: all as T.Object3D[], dispose() { for (const o of all) o.geometry.dispose(); ship.dispose() } }
  }
  return {
    /** What one is made from: another name, another ship. */
    name: (hull: string, up: boolean, fuel = 0) => `${hull} ${up ? 'up' : 'down'} ${fuel}`,
    build(hull: string, up: boolean, fuel = 0) {
      const name = this.name(hull, up, fuel)
      if (!kinds.has(name)) kinds.set(name, kind(hull, up, fuel))
      const root = new T.Group()
      root.name = name
      root.rotation.order = 'YXZ'
      return root.add(...kinds.get(name)!.parts.map((o) => o.clone()))
    },
    dispose() {
      for (const k of kinds.values()) k.dispose()
      for (const m of bright) m.dispose()
    },
  }
}
