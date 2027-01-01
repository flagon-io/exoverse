/**
 * Corners that are the same in everything are one corner. The graphics card works out each corner of a list by itself, and a lawn that is cut up along the
 * hills names every one of them six times: said once, and called by its number, it is worked out once.
 */
const TABLE = 0x9e3779b1

/** lists: what each corner knows, so many numbers of it at a time. from: where something begins whose corners are its own, by the corner, so that it can be taken out of there by itself. */
export function shared(count: number, lists: { of: Float32Array; each: number }[], from: number[] = []) {
  const bits = lists.map(({ of, each }) => ({ of: new Int32Array(of.buffer, of.byteOffset, of.length), each }))
  let size = 1024
  while (size < count * 2) size *= 2
  const table = new Int32Array(size).fill(-1)
  /** Of each corner that stays: which it was. */
  const kept = new Uint32Array(count)
  const index = new Uint32Array(count)
  /** Where each of `from` begins now. */
  const starts: number[] = []
  let [many, next, own] = [0, 0, 0]
  const same = (a: number, b: number) => {
    for (const { of, each } of bits) for (let k = 0; k < each; k++) if (of[a * each + k] !== of[b * each + k]) return false
    return true
  }
  for (let i = 0; i < count; i++) {
    while (next < from.length && from[next] <= i) { starts.push(many); own = many; next++ }
    let h = own
    for (const { of, each } of bits) for (let k = 0; k < each; k++) h = Math.imul(h ^ of[i * each + k], TABLE), h ^= h >>> 15
    let at = h & (size - 1)
    // one from before `own` belongs to something else, however much it looks like this
    while (table[at] >= 0 && !(table[at] >= own && same(kept[table[at]], i))) at = (at + 1) & (size - 1)
    if (table[at] < 0) { table[at] = many; kept[many++] = i }
    index[i] = table[at]
  }
  while (starts.length < from.length) starts.push(many)
  /** What is left of a list. */
  const only = ({ of, each }: { of: Float32Array; each: number }) => {
    const out = new Float32Array(many * each)
    for (let i = 0; i < many; i++) for (let k = 0; k < each; k++) out[i * each + k] = of[kept[i] * each + k]
    return out
  }
  return { many, index: many < 65_536 ? Uint16Array.from(index) : index, only, starts }
}
