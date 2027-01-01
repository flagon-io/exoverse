import { bringHome } from '@/state/home'
import type { Picture, Wanted } from './square'

/** What of a picture goes over as it is: the packed sizes of one share one piece of memory. */
const whole = (p: Picture) => (Array.isArray(p) ? p[0].data.buffer : p)
const square = bringHome(true).then(() => import('./square'))

self.onmessage = async ({ data }: MessageEvent<Wanted>) => {
  try {
    const s = (await square).drawSquare(data)
    self.postMessage(s, { transfer: [whole(s.drawing), whole(s.lights), s.points.buffer, s.ups.buffer, s.sheet.buffer, ...(s.tall ? [s.tall.buffer] : []), ...(s.soil ? [s.soil.buffer] : []), ...[s.blocks, s.small].flatMap((b) => (b ? [b.corner.buffer, b.foot.buffer, b.index.buffer] : []))] as Transferable[] })
  } catch (e) {
    self.postMessage({ id: data.id, failed: (e as Error).message })
  }
}
