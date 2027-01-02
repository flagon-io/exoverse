import * as T from 'three'

/** So many triangles in a row share one box. What is poured into one mesh comes thing by thing, so they mostly lie together. */
const ROW = 96
type Boxes = { of: T.BufferAttribute | T.InterleavedBufferAttribute; index: T.BufferAttribute | null; versions: number; all: Float32Array }
const known = new WeakMap<T.BufferGeometry, Boxes>()
const versionOf = (a: T.BufferAttribute | T.InterleavedBufferAttribute | null) => (!a ? 0 : 'data' in a ? a.data.version : a.version)

function boxesOf(g: T.BufferGeometry, corners: number): Float32Array {
  const of = g.getAttribute('position')
  const { index } = g
  const versions = versionOf(of) + versionOf(index)
  const had = known.get(g)
  if (had && had.of === of && had.index === index && had.versions === versions) return had.all
  const all = new Float32Array(Math.ceil(corners / 3 / ROW) * 6)
  for (let n = 0, k = 0; k < all.length; n += ROW * 3, k += 6) {
    let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity
    for (let i = n; i < Math.min(corners, n + ROW * 3); i++) {
      const v = index ? index.getX(i) : i
      const x = of.getX(v), y = of.getY(v), z = of.getZ(v)
      x0 = Math.min(x0, x); y0 = Math.min(y0, y); z0 = Math.min(z0, z); x1 = Math.max(x1, x); y1 = Math.max(y1, y); z1 = Math.max(z1, z)
    }
    all[k] = x0; all[k + 1] = y0; all[k + 2] = z0; all[k + 3] = x1; all[k + 4] = y1; all[k + 5] = z1
  }
  known.set(g, { of, index, versions, all })
  return all
}

const [back, ray, box, spot] = [new T.Matrix4(), new T.Ray(), new T.Box3(), new T.Vector3()]
/** How three.js does it. */
export const plain = T.Mesh.prototype.raycast
/**
 * What a ray hits of a mesh, as three.js has it, but triangles are only looked at where it goes through the box of a whole row of them. A house
 * full of things has a hundred thousand, and every one of them was asked several times a second.
 */
export function raycastRows(this: T.Mesh, caster: T.Raycaster, hits: T.Intersection[]) {
  const g = this.geometry
  const corners = g.index?.count ?? g.getAttribute('position')?.count ?? 0
  // a few are quicker asked one by one, and what bends isn't where its corners are
  if (corners < ROW * 6 || Array.isArray(this.material) || (this as Partial<T.SkinnedMesh>).isSkinnedMesh || g.morphAttributes.position) return plain.call(this, caster, hits)
  const boxes = boxesOf(g, corners)
  ray.copy(caster.ray).applyMatrix4(back.copy(this.matrixWorld).invert())
  const { start, count } = g.drawRange
  const end = Math.min(corners, start + count)
  const through = (k: number) => {
    box.min.set(boxes[k] - 1e-3, boxes[k + 1] - 1e-3, boxes[k + 2] - 1e-3)
    box.max.set(boxes[k + 3] + 1e-3, boxes[k + 4] + 1e-3, boxes[k + 5] + 1e-3)
    return box.containsPoint(ray.origin) || !!ray.intersectBox(box, spot)
  }
  for (let k = 0, n = 0; k < boxes.length; k += 6, n += ROW * 3) {
    if (!through(k)) continue
    const from = Math.max(start, n)
    while (k + 6 < boxes.length && through(k + 6)) { k += 6; n += ROW * 3 }
    const to = Math.min(end, n + ROW * 3)
    if (to <= from) continue
    g.drawRange.start = from
    g.drawRange.count = to - from
    plain.call(this, caster, hits)
  }
  g.drawRange.start = start
  g.drawRange.count = count
}
T.Mesh.prototype.raycast = raycastRows
