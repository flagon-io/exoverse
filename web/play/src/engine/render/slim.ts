/**
 * A downtown tile has half a million corners, and a dozen tiles are there at once. What a corner knows takes less room here than where it
 * is made, and once the graphics card has it the page lets go of its own copy: a browser closes a page that keeps four gigabytes.
 */
import * as T from 'three'

const EMPTY = new Float32Array(0)
/** Gives back what nobody reads any more, at once: a browser only tidies up when it feels like it, and until then hundreds of megabytes lie around. An old one still does it later. */
export const free = ({ buffer }: { buffer: ArrayBufferLike }) => { if (buffer.byteLength) (buffer as { transfer?: (n: number) => unknown }).transfer?.(0) }
/** What slim() and whoever draws a town need to know of a shape. A worker can have it ready, as the page has no time for it (tile.worker.ts). */
export type Size = { /** Its middle, and how far it reaches from there. */ ball: [x: number, y: number, z: number, far: number]; /** From where to where it goes. */ box: [x0: number, y0: number, z0: number, x1: number, y1: number, z1: number] }
/** Four of them, since graphics cards like to read four bytes at a time. */
export function bytesOf(from: Float32Array) {
  const to = new Int8Array((from.length / 3) * 4)
  for (let i = 0, k = 0; i < from.length; i += 3, k += 4) { to[k] = Math.round(from[i] * 127); to[k + 1] = Math.round(from[i + 1] * 127); to[k + 2] = Math.round(from[i + 2] * 127) }
  return to
}
/** Half a number is enough for a color, and for what it is made of up to 2048. */
export const halvesOf = (colors: Float32Array) => new T.Float16BufferAttribute(colors, 1).array as Float32Array // the types of three.js don't know the shorter one yet
/** So many normals that all point up. */
export function upwards(many: number) {
  const to = new Int8Array(many * 4)
  for (let k = 1; k < to.length; k += 4) to[k] = 127
  return to
}
/** Says how large it is to a shape whose corners nobody has to go through any more. */
export function sized(g: T.BufferGeometry, { ball: [x, y, z, far], box }: Size) {
  g.boundingSphere = new T.Sphere(new T.Vector3(x, y, z), far)
  g.boundingBox = new T.Box3(new T.Vector3(box[0], box[1], box[2]), new T.Vector3(box[3], box[4], box[5]))
  return g
}
/** The ball around it, as three.js has it, which hands a number over for each side of each corner, and they are all thrown away again. */
export function around(g: T.BufferGeometry): T.Sphere {
  const at = g.getAttribute('position'), a = at?.array
  if (!(at instanceof T.BufferAttribute) || !(a instanceof Float32Array) || at.itemSize !== 3 || !at.count || g.morphAttributes.position) { g.computeBoundingSphere(); return g.boundingSphere! }
  const [x, y, z, far] = sizeOf(a.subarray(0, at.count * 3)).ball
  return new T.Sphere(new T.Vector3(x, y, z), far)
}
export function sizeOf(a: Float32Array): Size {
  let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity
  const n = a.length
  for (let i = 0; i < n; i += 3) {
    const x = a[i], y = a[i + 1], z = a[i + 2]
    if (x < x0) x0 = x; if (x > x1) x1 = x
    if (y < y0) y0 = y; if (y > y1) y1 = y
    if (z < z0) z0 = z; if (z > z1) z1 = z
  }
  // as three.js has it for a shape without corners
  const x = n && (x0 + x1) * 0.5, y = n && (y0 + y1) * 0.5, z = n && (z0 + z1) * 0.5
  let far = 0
  for (let i = 0; i < n; i += 3) { const u = x - a[i], v = y - a[i + 1], w = z - a[i + 2], d = u * u + v * v + w * w; if (d > far) far = d }
  return { ball: [x, y, z, Math.sqrt(far)], box: [x0, y0, z0, x1, y1, z1] }
}
/** kept: what is still looked at after it was handed over, by whoever aims at it or takes a house out of it. */
export function slim<G extends T.BufferGeometry>(g: G, kept: string[] = []): G {
  // where it is can't be found out any more later on
  if (!g.boundingSphere) g.boundingSphere = around(g)
  const normal = g.getAttribute('normal')
  if (normal?.array instanceof Float32Array) g.setAttribute('normal', new T.BufferAttribute(bytesOf(normal.array), 4, true))
  const color = g.getAttribute('color')
  if (color?.array instanceof Float32Array) g.setAttribute('color', new T.BufferAttribute(halvesOf(color.array), color.itemSize))
  for (const [name, a] of Object.entries(g.attributes)) if (!kept.includes(name) && a instanceof T.BufferAttribute) a.onUpload(function (this: T.BufferAttribute) { this.array = EMPTY })
  return g
}
