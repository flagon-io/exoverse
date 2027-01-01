/**
 * What is flat over a triangle comes from one of its corners. WebGL says the last one, Direct3D the first, and on Windows a browser makes up for that by
 * running every triangle through one more program: a city took half as long again on a small chip. So we ask for the first one, wherever that can be had.
 */
import type { WebGLRenderer } from 'three'

const FIRST = 0x8e4d
let first = false
/** To be called once for every renderer, before it draws anything. */
export function leadWithFirst(r: WebGLRenderer) {
  const e = r.getContext().getExtension('WEBGL_provoking_vertex') as { provokingVertexWEBGL(mode: number): void } | null
  e?.provokingVertexWEBGL(FIRST)
  first = !!e
}
/** Triangles whose first corner says what is flat, the way this machine wants them. It changes the list it is given. */
export function led<A extends Uint16Array | Uint32Array>(index: A, asked = first): A {
  if (!asked) for (let i = 0; i < index.length; i += 3) { const a = index[i]; index[i] = index[i + 1]; index[i + 1] = index[i + 2]; index[i + 2] = a }
  return index
}
