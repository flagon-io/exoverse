import { bringHome } from '@/state/home'
import type { Order } from './sketch'

// none of them before the home is there, as some go by its plan
const trade = bringHome(true).then(() => Promise.all([import('./sketch'), import('@/engine/paint/solid'), import('@/engine/render/slim'), import('@/rules/earth/tile')]))

self.onmessage = async ({ data }: MessageEvent<{ order: Order }>) => {
  try {
    const [{ drawTile }, { listsOf, prepare }, { sizeOf, upwards }, { fingerprint }] = await trade
    // before anybody does something to it
    const looks = fingerprint(data.order.map)
    const drawn = drawTile(data.order)
    drawn.looks = looks
    drawn.blocks = drawn.blocks.map(prepare)
    for (const f of Object.values(drawn.flat)) if (f.points.length) f.ready = { size: sizeOf(f.points), normals: upwards(f.points.length / 3) }
    const all = [...Object.values(drawn.flat).flatMap((f) => [f.points, f.index, ...(f.ready ? [f.ready.normals] : [])].map((a) => a.buffer as ArrayBuffer)), ...[...drawn.blocks, ...drawn.bridges].flatMap(listsOf)]
    self.postMessage({ drawn }, { transfer: all })
  } catch (e) {
    self.postMessage({ wrong: (e as Error).stack ?? String(e) })
  }
}
