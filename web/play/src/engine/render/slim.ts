/**
 * A downtown tile has half a million corners, and a dozen tiles are there at once. What a corner knows takes less room here than where it
 * is made, and once the graphics card has it the page lets go of its own copy: a browser closes a page that keeps four gigabytes.
 */
import * as T from 'three'

const EMPTY = new Float32Array(0)
/** Gives back what nobody reads any more, at once: a browser only tidies up when it feels like it, and until then hundreds of megabytes lie around. An old one still does it later. */
export const free = ({ buffer }: { buffer: ArrayBufferLike }) => { if (buffer.byteLength) (buffer as { transfer?: (n: number) => unknown }).transfer?.(0) }
/** The ball around it, as three.js has it, which hands a number over for each side of each corner, and they are all thrown away again. */
export function around(g: T.BufferGeometry): T.Sphere {
  const at = g.getAttribute('position'), a = at?.array
  if (!(at instanceof T.BufferAttribute) || !(a instanceof Float32Array) || at.itemSize !== 3 || !at.count || g.morphAttributes.position) { g.computeBoundingSphere(); return g.boundingSphere! }
  let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity
  const n = at.count * 3
  for (let i = 0; i < n; i += 3) {
    const x = a[i], y = a[i + 1], z = a[i + 2]
    if (x < x0) x0 = x; if (x > x1) x1 = x
    if (y < y0) y0 = y; if (y > y1) y1 = y
    if (z < z0) z0 = z; if (z > z1) z1 = z
  }
  const x = (x0 + x1) * 0.5, y = (y0 + y1) * 0.5, z = (z0 + z1) * 0.5
  let far = 0
  for (let i = 0; i < n; i += 3) { const u = x - a[i], v = y - a[i + 1], w = z - a[i + 2], d = u * u + v * v + w * w; if (d > far) far = d }
  return new T.Sphere(new T.Vector3(x, y, z), Math.sqrt(far))
}
/** kept: what is still looked at after it was handed over, by whoever aims at it or takes a house out of it. */
export function slim<G extends T.BufferGeometry>(g: G, kept: string[] = []): G {
  // where it is can't be found out any more later on
  if (!g.boundingSphere) g.boundingSphere = around(g)
  const normal = g.getAttribute('normal')
  if (normal?.array instanceof Float32Array) {
    // four of them, since graphics cards like to read four bytes at a time
    const [from, to] = [normal.array, new Int8Array(normal.count * 4)]
    for (let i = 0, k = 0; i < from.length; i += 3, k += 4) { to[k] = Math.round(from[i] * 127); to[k + 1] = Math.round(from[i + 1] * 127); to[k + 2] = Math.round(from[i + 2] * 127) }
    g.setAttribute('normal', new T.BufferAttribute(to, 4, true))
  }
  const color = g.getAttribute('color')
  if (color?.array instanceof Float32Array) {
    // half a number is enough for a color, and for what it is made of up to 2048
    g.setAttribute('color', new T.Float16BufferAttribute(color.array, color.itemSize))
  }
  for (const [name, a] of Object.entries(g.attributes)) if (!kept.includes(name) && a instanceof T.BufferAttribute) a.onUpload(function (this: T.BufferAttribute) { this.array = EMPTY })
  return g
}
