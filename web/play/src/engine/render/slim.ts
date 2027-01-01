/**
 * A downtown tile has half a million corners, and a dozen tiles are there at once. What a corner knows takes less room here than where it
 * is made, and once the graphics card has it the page lets go of its own copy: a browser closes a page that keeps four gigabytes.
 */
import * as T from 'three'

const EMPTY = new Float32Array(0)
/** Gives back what nobody reads any more, at once: a browser only tidies up when it feels like it, and until then hundreds of megabytes lie around. An old one still does it later. */
export const free = ({ buffer }: { buffer: ArrayBufferLike }) => { if (buffer.byteLength) (buffer as { transfer?: (n: number) => unknown }).transfer?.(0) }
/** kept: what is still looked at after it was handed over, by whoever aims at it or takes a house out of it. */
export function slim<G extends T.BufferGeometry>(g: G, kept: string[] = []): G {
  // where it is can't be found out any more later on
  if (!g.boundingSphere) g.computeBoundingSphere()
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
