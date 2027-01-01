/**
 * A home as it is seen from down the street: the same walls, roof, windows and plants, in four pieces instead of sixty, with nothing in it
 * that nobody sees from there. It takes its shape and its paint from the home itself (model.ts), so one can take the place of the other.
 */
import * as T from 'three'
import type { House } from '@/rules/home/house'
import { facesOf, finePen, pen, type Theme } from '@/engine/paint/solid'
import { slim } from '@/engine/render/slim'
import { detailed, snowy } from '@/scene/earth/land'
import { buildModel } from './model'

export type Afar = { root: T.Group; dispose: () => void }
/** What all of them are drawn with. */
export type AfarPaints = ReturnType<typeof afarPaints>
export function afarPaints() {
  const walls = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
  const open = detailed(snowy(walls.clone(), 1), 'wall')
  const lines = pen(0.4) // what the ink of a home comes down to from there, see seenFrom in model.ts
  const fine = finePen(0.6)
  return { walls, open, lines, fine, dispose: () => [walls, open, lines, fine].forEach((m) => m.dispose()) }
}

/** Numbers that grow in number, a whole list at a time. */
function pile() {
  const all: Float32Array[] = []
  let length = 0
  return {
    add(a: Float32Array) { all.push(a); length += a.length },
    get length() { return length },
    now() { const out = new Float32Array(length); let at = 0; for (const a of all) { out.set(a, at); at += a.length } return out },
  }
}
const heap = () => ({ points: pile(), normals: pile(), colors: pile(), codes: pile(), grain: pile() })

/** Everything that is seen of something, by what it is drawn with: outdoor paint, other paint, ink, and the ink of small work. */
export function poured(root: T.Object3D) {
  const [walls, open, ink, fine] = [heap(), heap(), pile(), pile()]
  root.updateMatrixWorld(true)
  const back = root.matrixWorld.clone().invert()
  const [p, m, turn] = [new T.Vector3(), new T.Matrix4(), new T.Matrix3()]
  const moved = (g: T.BufferGeometry) => {
    const at = g.getAttribute('position')
    const out = new Float32Array(at.count * 3)
    for (let i = 0; i < at.count; i++) p.fromBufferAttribute(at, i).applyMatrix4(m).toArray(out, i * 3)
    return out
  }
  const go = (o: T.Object3D) => {
    if (!o.visible) return
    for (const c of o.children) go(c)
    // what only the grass sees isn't seen
    if (!(o instanceof T.Mesh || o instanceof T.LineSegments) || !(o.layers.mask & 1) || !o.geometry.getAttribute('position')?.count) return
    m.multiplyMatrices(back, o.matrixWorld)
    const paint = o.material as T.MeshLambertMaterial
    if (o instanceof T.LineSegments) return (paint.userData.near ? fine : ink).add(moved(o.geometry))
    // a display says nothing from there
    if (paint.map) return
    const g: T.BufferGeometry = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry
    const own = paint.userData.snowy ? open : walls
    const n = g.getAttribute('position').count
    own.points.add(moved(g))
    turn.getNormalMatrix(m)
    const [normal, color, grain] = ['normal', 'color', 'grain'].map((k) => g.getAttribute(k) as T.BufferAttribute | undefined)
    const [normals, colors, codes] = [new Float32Array(n * 3), new Float32Array(n * 3), new Float32Array(n / 3)]
    for (let i = 0; i < n; i++) {
      if (normal) p.fromBufferAttribute(normal, i).applyNormalMatrix(turn).toArray(normals, i * 3)
      if (color && paint.vertexColors) { colors[i * 3] = color.getX(i); colors[i * 3 + 1] = color.getY(i); colors[i * 3 + 2] = color.getZ(i) } else paint.color.toArray(colors, i * 3)
      // what it is made of is in the alpha of its color: see facesOf
      if (i % 3 === 0 && color?.itemSize === 4 && color.getW(i) > 1) codes[i / 3] = color.getW(i) - 2
    }
    own.normals.add(normals); own.colors.add(colors); own.codes.add(codes)
    own.grain.add(grain ? Float32Array.from(grain.array.subarray(0, n * 2)) : new Float32Array(n * 2))
    if (g !== o.geometry) g.dispose()
  }
  go(root)
  return { walls, open, ink, fine }
}

export async function buildAfar(house: House, theme: Theme, paints: AfarPaints): Promise<Afar> {
  const model = await buildModel(house, theme, {}, true)
  model.shell(true)
  model.spread(0)
  const { walls, open, ink, fine } = poured(model.root)
  model.dispose()
  const root = new T.Group()
  for (const [all, paint] of [[walls, paints.walls], [open, paints.open]] as const) {
    if (!all.points.length) continue
    const mesh = new T.Mesh(slim(facesOf({ points: all.points.now(), normals: all.normals.now(), colors: all.colors.now(), codes: all.codes.now(), grain: all.grain.now() })), paint)
    mesh.castShadow = mesh.receiveShadow = true
    root.add(mesh)
  }
  for (const [all, paint] of [[ink, paints.lines], [fine, paints.fine]] as const) if (all.length) root.add(new T.LineSegments(slim(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(all.now(), 3))), paint))
  return { root, dispose() { root.removeFromParent(); for (const o of root.children as T.Mesh[]) o.geometry.dispose() } }
}
