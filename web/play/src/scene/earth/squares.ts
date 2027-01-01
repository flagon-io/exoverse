/** Squares of the map, many to an answer: a browser only keeps a few connections open, and whoever flies needs dozens of squares a second. */
type Order = { key: string; z: number; /** It is here already, but without the colors of its roofs: nothing comes as long as there are none. */ again: boolean; /** Whether anybody still wants it. */ wanted: () => boolean; done: (bytes: ArrayBuffer | null) => void }
/** The last line is for great squares alone: whoever has just risen from a city looks at half the earth, and that shouldn't wait for the streets they left. */
const [LINES, EACH, GREAT] = [4, 12, 7]
let queue: Order[] = []
let [lines, great] = [0, 0]
let soon = false

/** Asks for a square, which comes together with what else is asked for in the same moment. */
export const squareOf = (z: number, x: number, y: number, wanted = () => true, again = false) => new Promise<ArrayBuffer | null>((done) => {
  queue.push({ key: `${z}-${x}-${y}`, z, again, wanted, done })
  if (soon) return
  soon = true
  queueMicrotask(() => { soon = false; send() })
})
function send() {
  // what was passed by isn't asked for at all
  const left = queue.filter((o) => !o.wanted())
  queue = queue.filter((o) => !left.includes(o))
  for (const o of left) o.done(null)
  const large = queue.filter((o) => o.z <= GREAT).sort((a, b) => a.z - b.z)
  const small = queue.filter((o) => o.z > GREAT && !o.again)
  const again = queue.filter((o) => o.again)
  while (large.length && lines + great < LINES) { great++; void fetchAll(large.splice(0, EACH), () => great--) }
  while (small.length && lines < LINES - 1 && lines + great < LINES) {
    // spread over the lines, so that no slow one holds up all of them
    const take = Math.min(EACH, Math.max(1, Math.ceil(small.length / (LINES - 1 - lines))))
    lines++
    void fetchAll(small.splice(0, take), () => lines--)
  }
  // whoever has something to look at waits for those who have nothing
  while (again.length && !small.length && !large.length && lines < LINES - 1 && lines + great < LINES) { lines++; void fetchAll(again.splice(0, EACH), () => lines--) }
  queue = [...large, ...small, ...again]
}
async function fetchAll(all: Order[], free: () => void) {
  const open = new Set(all)
  const stop = new AbortController()
  const watch = setInterval(() => { if (![...open].some((o) => o.wanted())) stop.abort() }, 300)
  try {
    const r = await fetch(`/api/world/quilt?many=${all.map((o) => o.key).join(',')}${all[0].again ? '&again' : ''}`, { signal: stop.signal })
    if (!r.ok || !r.body) throw new Error(`${r.status}`)
    const from = r.body.getReader()
    let had = new Uint8Array(1 << 18)
    let long = 0
    for (;;) {
      const { done, value } = await from.read()
      if (done) break
      if (long + value.length > had.length) { const more = new Uint8Array(Math.max(had.length * 2, long + value.length)); more.set(had.subarray(0, long)); had = more }
      had.set(value, long)
      long += value.length
      let at = 0
      while (long - at >= 8) {
        const view = new DataView(had.buffer, at, 8)
        const [i, size] = [view.getUint32(0, true), view.getUint32(4, true)]
        if (long - at < 8 + size) break
        const o = all[i]
        open.delete(o)
        o.done(size ? had.slice(at + 8, at + 8 + size).buffer : null)
        at += 8 + size
      }
      had.copyWithin(0, at, long)
      long -= at
    }
  } catch (e) {
    if (!stop.signal.aborted) console.warn('No squares of the map:', (e as Error).message)
  }
  clearInterval(watch)
  for (const o of open) o.done(null)
  free()
  send()
}
