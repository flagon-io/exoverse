/** Hands tiles to workers and gives back what they drew: whatever is closest first, as downtown a tile takes a second. */
import { hands } from '@/engine/base/machine'
import type { Drawn, Order } from './sketch'

/** One for the page, one for the picture, and never so many that a small computer has nothing else to do. */
const MANY = hands(3, 2)
/** Whoever has had nothing to do for so long is sent home, as each still holds on to 300 MB. The next tile hires another. */
const PATIENCE = 2000
type Job = { order: Order; far: () => number; /** Nobody waits for it any more. */ stop?: AbortSignal; done: (d: Drawn) => void; fail: (e: Error) => void }

export function startSketcher() {
  const line: Job[] = []
  const all: { worker: Worker; job: Job | null; home?: ReturnType<typeof setTimeout> }[] = []
  const next = () => {
    for (let i = line.length - 1; i >= 0; i--) if (line[i].stop?.aborted) line.splice(i, 1)[0].fail(new Error('nobody waits for it'))
    if (!line.length) return
    let hand = all.find((h) => !h.job)
    if (!hand && all.length < MANY) all.push((hand = hire()))
    if (!hand) return
    let best = 0
    for (let i = 1; i < line.length; i++) if (line[i].far() < line[best].far()) best = i
    clearTimeout(hand.home)
    ;[hand.job] = line.splice(best, 1)
    hand.worker.postMessage({ order: hand.job.order })
    next()
  }
  const hire = () => {
    const hand: (typeof all)[number] = { worker: new Worker(new URL('./tile.worker.ts', import.meta.url), { type: 'module' }), job: null }
    const finish = (how: (j: Job) => void) => {
      const j = hand.job
      hand.job = null
      if (j) how(j)
      next()
      if (!hand.job) hand.home = setTimeout(() => { hand.worker.terminate(); const i = all.indexOf(hand); if (i >= 0) all.splice(i, 1) }, PATIENCE)
    }
    hand.worker.onmessage = ({ data }: MessageEvent<{ drawn?: Drawn; wrong?: string }>) => finish((j) => (data.drawn ? j.done(data.drawn) : j.fail(new Error(data.wrong))))
    // one that broke doesn't come back to work: the next tile hires another
    hand.worker.onerror = (e) => {
      hand.worker.terminate()
      all.splice(all.indexOf(hand), 1)
      finish((j) => j.fail(new Error(e.message || 'its worker did not start')))
    }
    return hand
  }
  return {
    /** far: how far away it is by now. */
    draw: (order: Order, far = () => 0, stop?: AbortSignal) => new Promise<Drawn>((done, fail) => (line.push({ order, far, stop, done, fail }), next())),
    stop: () => { line.length = 0; for (const h of all) { clearTimeout(h.home); h.worker.terminate() } },
  }
}
