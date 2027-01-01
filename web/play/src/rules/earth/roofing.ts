/**
 * The colors a roof can have where nobody has modeled the house. The server reads a picture from the air, takes the nearest of these for
 * each building (internal/roofs/tone.go), and keeps nothing but its place in this list, counted from 1. So a new one goes at the end, and
 * another order needs another `aerialRules` in internal/maps/aerial.go.
 *
 * paint: what we paint it in. seen: what such roofs look like in the pictures, in the light they were taken in.
 */
export type Roofing = { name: string; paint: string; seen: string[] }
export const ROOFING: Roofing[] = [
  { name: 'white', paint: '#efebe2', seen: ['#f6f6f4', '#e2e2e0'] },
  { name: 'light gray', paint: '#c8c5c0', seen: ['#c9c8c6', '#b9b9b8'] },
  { name: 'gray', paint: '#a19f9d', seen: ['#a3a2a0', '#8e8d8c'] },
  { name: 'slate', paint: '#74808e', seen: ['#7d858f', '#66707c'] },
  { name: 'charcoal', paint: '#63626a', seen: ['#6c6b6b', '#4d4d50'] },
  { name: 'tan', paint: '#d2ba95', seen: ['#d6c8b8', '#b8a797'] },
  { name: 'brown', paint: '#96755b', seen: ['#998878', '#74665a'] },
  { name: 'terracotta', paint: '#c87a56', seen: ['#cba491', '#b47c66'] },
  { name: 'dark red', paint: '#99493f', seen: ['#a4605a', '#805650'] },
  { name: 'green', paint: '#71927a', seen: ['#8fa99a', '#5a7a6b'] },
  { name: 'blue', paint: '#6489ae', seen: ['#86a0bd', '#4d6c98'] },
]
/** Into how many cells a square of the map at zoom 14 is cut along each side, to say which roof lies where. */
export const CELLS = 512

type Ring = readonly (readonly [number, number])[]
/** What a square of the far map says about its roofs at its end: nothing, or how long the runs of each square of zoom 14 on it are and those, or that they come later. */
const [HERE, LATER] = [1, 2]
export type Tops = { /** Whether to ask again. */ later: boolean; /** Which roof lies under an outline, in shares of the square: its paint, or null where nobody knows. */ over: (ring: Ring) => string | null; /** All of them as a picture, `side` dots wide, and clear where there is none. */ picture: () => { side: number; dots: Uint8ClampedArray<ArrayBuffer> } | null }
/** Reads that. from: where it begins; z: the zoom of the square. */
export function topsOf(bytes: Uint8Array, from: number, z: number): Tops {
  const later = bytes[from] === LATER
  if (bytes[from] !== HERE) return { later, over: () => null, picture: () => null }
  const n = 2 ** (14 - z)
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const each: (Uint8Array | null)[] = []
  let at = from + 1
  for (let i = 0; i < n * n; i++) {
    const long = view.getUint32(at, true)
    each.push(long ? unrolled(bytes.subarray(at + 4, at + 4 + long)) : null)
    at += 4 + long
  }
  return {
    later,
    over(ring) {
      // each belongs to the square its middle is on, and that is the one the houses close by ask as well
      const [u, v] = [0, 1].map((k) => Math.max(0, Math.min(n - 1, Math.floor((ring.reduce((a, p) => a + p[k], 0) / ring.length) * n))))
      const cells = each[v * n + u]
      const no = cells ? roofOver(cells, n === 1 ? ring : ring.map(([a, b]) => [a * n - u, b * n - v] as const)) : 0
      return ROOFING[no - 1]?.paint ?? null
    },
    picture() {
      const side = n * CELLS
      const dots = new Uint8ClampedArray(side * side * 4)
      const paints = ROOFING.map(({ paint }) => [1, 3, 5].map((i) => parseInt(paint.slice(i, i + 2), 16)))
      each.forEach((cells, i) => cells?.forEach((no, k) => {
        const c = paints[no - 1]
        if (!c) return
        const at_ = (((Math.floor(i / n) * CELLS + Math.floor(k / CELLS)) * side) + (i % n) * CELLS + (k % CELLS)) * 4
        dots[at_] = c[0]; dots[at_ + 1] = c[1]; dots[at_ + 2] = c[2]; dots[at_ + 3] = 255
      }))
      return { side, dots }
    },
  }
}
/** Unpacks what the server sends: how many in a row, less one, and which. */
export function unrolled(runs: Uint8Array): Uint8Array {
  const out = new Uint8Array(CELLS * CELLS)
  let at = 0
  for (let i = 0; i + 1 < runs.length; i += 2) { const to = at + runs[i] + 1; if (runs[i + 1]) out.fill(runs[i + 1], at, to); at = to }
  return out
}
/**
 * Which roof lies under an outline: the one that most of its cells have, or 0 where nothing is known. ring: in shares of the square.
 * The server asks the same way for the houses close by (Tops.Over), so that both come to the same.
 */
export function roofOver(cells: Uint8Array, ring: Ring): number {
  const many = new Uint32Array(ROOFING.length + 1)
  const row = (v: number) => Math.min(CELLS, Math.max(0, Math.ceil(v * CELLS - 0.5)))
  const [low, high] = [row(Math.min(...ring.map((p) => p[1]))), row(Math.max(...ring.map((p) => p[1])))]
  for (let j = low; j < high; j++) {
    const v = (j + 0.5) / CELLS
    const cuts: number[] = []
    for (let i = 0; i < ring.length; i++) {
      const [a, b] = [ring[i], ring[(i + 1) % ring.length]]
      if (a[1] > v !== b[1] > v) cuts.push(a[0] + ((b[0] - a[0]) * (v - a[1])) / (b[1] - a[1]))
    }
    cuts.sort((a, b) => a - b)
    for (let k = 0; k + 1 < cuts.length; k += 2) for (let i = row(cuts[k]); i < row(cuts[k + 1]); i++) many[cells[j * CELLS + i]]++
  }
  let best = 0
  for (let i = 1; i < many.length; i++) if (many[i] > (best ? many[best] : 0)) best = i
  if (best) return best
  // smaller than a cell
  const [x, y] = [0, 1].map((k) => Math.floor((ring.reduce((n, p) => n + p[k], 0) / ring.length) * CELLS))
  return x < 0 || y < 0 || x >= CELLS || y >= CELLS ? 0 : cells[y * CELLS + x]
}
