import { bringHome } from '@/state/home'
import type { Order } from './sketch'

const sketch = bringHome(true).then(() => import('./sketch'))

self.onmessage = async ({ data }: MessageEvent<{ order: Order }>) => {
  try {
    const drawn = (await sketch).drawTile(data.order)
    const all = [...Object.values(drawn.flat).flatMap((f) => [f.points, f.index]), ...[...drawn.blocks, ...drawn.bridges].flatMap((b) => Object.values(b))].map((a) => a.buffer as ArrayBuffer)
    self.postMessage({ drawn }, { transfer: all })
  } catch (e) {
    self.postMessage({ wrong: (e as Error).stack ?? String(e) })
  }
}
