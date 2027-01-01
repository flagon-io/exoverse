/** Welds a house together off to the side, since that takes longer than a few frames. */
import { hands } from '@/engine/base/machine'
import { type Edge, type Lump, type Skin, weld } from '@/rules/base/weld'

type Welded = { skins: Skin<number>[]; edges: Edge[] }
type Job = { lumps: Lump<number>[]; done: (w: Welded) => void }
/** One of them would let every home on a street wait for the one before it. */
const MANY = hands(3, 3)
const line: Job[] = []
const all: { worker: Worker; job: Job | null; home?: ReturnType<typeof setTimeout> }[] = []

function next() {
  if (!line.length) return
  let hand = all.find((h) => !h.job)
  if (!hand && all.length < MANY) all.push((hand = hire()))
  if (!hand) return
  clearTimeout(hand.home)
  hand.job = line.shift()!
  hand.worker.postMessage(hand.job.lumps)
  next()
}
function hire() {
  const hand: (typeof all)[number] = { worker: new Worker(new URL('./weld.worker.ts', import.meta.url), { type: 'module' }), job: null }
  const leave = () => { hand.worker.terminate(); all.splice(all.indexOf(hand), 1) }
  hand.worker.onmessage = ({ data }: MessageEvent<Welded>) => {
    const { job } = hand
    hand.job = null
    job?.done(data)
    next()
    // a house is welded when one moves in, and then not for a long time
    if (!hand.job) hand.home = setTimeout(leave, 5000)
  }
  // a house has to stand, so what it left behind is done right here, and the next one gets another
  hand.worker.onerror = (e) => {
    console.warn('A house has to be welded here:', e.message)
    leave()
    hand.job?.done(weld(hand.job.lumps))
    next()
  }
  return hand
}

export async function weldAside<K>(lumps: Lump<K>[]): Promise<{ skins: Skin<K>[]; edges: Edge[] }> {
  // a paint is an object of the drawing library, so only its number goes along
  const paints: K[] = []
  const numbers = new Map<K, number>()
  const number = (k: K) => {
    if (!numbers.has(k)) numbers.set(k, paints.push(k) - 1)
    return numbers.get(k)!
  }
  const plain = lumps.map((l): Lump<number> => ({ ...l, faces: l.faces.map((f) => ({ ring: f.ring, paint: number(f.paint) })) }))
  const { skins, edges } = await new Promise<Welded>((done) => (line.push({ lumps: plain, done }), next()))
  return { skins: skins.map((s) => ({ ...s, paint: paints[s.paint] })), edges }
}
