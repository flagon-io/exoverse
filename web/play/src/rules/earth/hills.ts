/**
 * How high the land is, the way the server packs it (internal/world/packed.go): in steps of a thirty-second of a foot, each told by how far it is
 * off from what the three before it make one expect, in as few bytes as that takes. That is a quarter of what the numbers themselves need.
 */
const FINE = 32
/** across: how many there are in a row. */
export function unpacked(bytes: Uint8Array, across: number): Float32Array {
  const all: number[] = []
  let at = 0
  while (at < bytes.length) {
    let [n, shift] = [0, 1]
    for (;;) {
      if (at >= bytes.length) throw new Error('The land breaks off')
      const b = bytes[at++]
      n += (b & 127) * shift
      if (b < 128) break
      shift *= 128
    }
    const off = n % 2 ? -(n + 1) / 2 : n / 2
    const k = all.length
    const [left, above] = [k % across !== 0, k >= across]
    all.push(off + (left ? all[k - 1] : 0) + (above ? all[k - across] : 0) - (left && above ? all[k - across - 1] : 0))
  }
  if (all.length !== across * across) throw new Error('The land is not as wide as it should be')
  return new Float32Array(all).map((n) => n / FINE)
}
