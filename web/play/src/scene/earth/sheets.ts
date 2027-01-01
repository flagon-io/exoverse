/** The whole world on one sheet of paper: the squares one sees from the ship, laid flat under the map. */
import { SMALL } from '@/engine/base/machine'
import type { Neighborhood } from './neighborhood'
import type { Room } from '@/rules/earth/landmarks'
import type { Square, Town } from './square'
import type { Frame } from './map'
import { rooms } from './rooms'
import { squareOf } from './squares'

const [TOP, DEEPEST] = [3, 14]
const MOST = 170
type Sheet = { state: 'coming' | 'here' | 'failed'; drawing?: ImageBitmap; towns: Named[]; seen: number; again: number }
type Named = Town & { lat: number; lon: number }
const sheets = new Map<string, Sheet>()
/** Four at most, as somebody is looking at the paper meanwhile. Whoever has had nothing to do for so long is sent home: each holds on to 200 MB. */
const [HANDS, PATIENCE] = [SMALL ? 1 : Math.max(1, Math.min(4, Math.floor((globalThis.navigator?.hardwareConcurrency ?? 4) / 2))), 5000]
type Hand = { w: Worker; busy: number; home?: ReturnType<typeof setTimeout> }
let hands: Hand[] = []
const waiting = new Map<number, { with: Hand; done: (s: Square | null) => void }>()
let [count, active, round] = [0, 0, 0]
let want: { key: string; z: number; x: number; y: number; first: number }[] = []

function hire(): Hand {
  const hand: Hand = { w: new Worker(new URL('./square.worker.ts', import.meta.url), { type: 'module' }), busy: 0 }
  const leave = () => { hand.w.terminate(); hands = hands.filter((h) => h !== hand) }
  const finish = (id: number, s: Square | null) => { const o = waiting.get(id); if (!o) return; waiting.delete(id); if (!--hand.busy) hand.home = setTimeout(leave, PATIENCE); o.done(s) }
  hand.w.onmessage = ({ data }: MessageEvent<Square | { id: number; failed: string }>) => finish(data.id, 'failed' in data ? null : data)
  // whoever waits for one that broke gets nothing, and asks again later
  hand.w.onerror = (e) => { console.warn('A sheet could not be drawn:', e.message); for (const [id, o] of [...waiting]) if (o.with === hand) finish(id, null); clearTimeout(hand.home); leave() }
  hands.push(hand)
  return hand
}
function draw(z: number, x: number, y: number, bytes: ArrayBuffer, taken: Room[]) {
  let hand = hands.reduce<Hand | null>((a, b) => (a && a.busy <= b.busy ? a : b), null)
  if (!hand || (hand.busy && hands.length < HANDS)) hand = hire()
  const one = hand
  clearTimeout(one.home)
  one.busy++
  return new Promise<Square | null>((done) => {
    const id = ++count
    waiting.set(id, { with: one, done })
    one.w.postMessage({ id, z, x, y, bytes, rooms: taken }, [bytes])
  })
}
async function load(key: string, z: number, x: number, y: number) {
  const s: Sheet = { state: 'coming', towns: [], seen: round, again: 0 }
  sheets.set(key, s)
  active++
  try {
    const bytes = await squareOf(z, x, y)
    if (!bytes) throw new Error('not to be had')
    const q = await draw(z, x, y, bytes, await rooms())
    if (!q) throw new Error('not drawn')
    ;(q.lights as ImageBitmap).close()
    const towns = q.towns.map((t) => ({ ...t, lat: (Math.asin(t.at[1]) * 180) / Math.PI, lon: (Math.atan2(-t.at[2], t.at[0]) * 180) / Math.PI }))
    Object.assign(s, { state: 'here', drawing: q.drawing as ImageBitmap, towns })
  } catch (e) {
    console.warn('No sheet of the map:', (e as Error).message)
    Object.assign(s, { state: 'failed', again: performance.now() + 15_000 })
  }
  active--
}
/** Lays them under whatever is drawn next. The context is set to feet already. Returns the towns there are names for. */
export function layWorld(ctx: CanvasRenderingContext2D, hood: Neighborhood, { x, z, scale }: Frame, w: number, h: number): Named[] {
  const stand = hood.stand()
  if (!stand) return []
  round++
  const [east, south] = hood.sides()
  const wide = Math.hypot(...east)
  const ratio = ctx.canvas.width / w
  const zoom = Math.max(TOP, Math.min(DEEPEST, Math.round(16 - Math.log2(560 / (wide * scale * ratio)))))
  const k = 2 ** (16 - zoom)
  const n = 2 ** zoom
  const [tx, ty] = [stand.tile[0], stand.tile[1]]
  const corners = [[-w, -h], [w, -h], [-w, h], [w, h]].map(([a, b]) => hood.over(x + a / 2 / scale, z + b / 2 / scale))
  const [us, vs] = [corners.map((c) => (c[0] + tx) / k), corners.map((c) => (c[1] + ty) / k)]
  const [u0, u1, v0, v1] = [Math.floor(Math.min(...us)), Math.floor(Math.max(...us)), Math.max(0, Math.floor(Math.min(...vs))), Math.min(n - 1, Math.floor(Math.max(...vs)))]
  const towns: Named[] = []
  want = []
  const get = (z: number, x: number, y: number, first: number) => {
    const key = `${z} ${x} ${y}`
    const s = sheets.get(key)
    if (s) s.seen = round
    if (!s || (s.state === 'failed' && performance.now() > s.again)) want.push({ key, z, x, y, first })
    return s?.state === 'here' ? s : null
  }
  const middle = [(u0 + u1) / 2, (v0 + v1) / 2]
  for (let v = v0; v <= v1; v++)
    for (let u = u0; u <= u1; u++) {
      const x_ = ((u % n) + n) % n
      const off = Math.hypot(u - middle[0], v - middle[1])
      // the sheet itself, or a piece of a coarser one until it is there
      let [sheet, a, b, part] = [get(zoom, x_, v, off + 5), 0, 0, 1]
      for (let d = 1; !sheet && zoom - d >= TOP; d++) {
        const m = 2 ** d
        const s = sheets.get(`${zoom - d} ${Math.floor(x_ / m)} ${Math.floor(v / m)}`)
        if (d === 3 || zoom - d === TOP) get(zoom - d, Math.floor(x_ / m), Math.floor(v / m), off * 0.1)
        if (s?.state === 'here') { s.seen = round; [sheet, a, b, part] = [s, (x_ % m) / m, (v % m) / m, 1 / m] }
      }
      const [ox, oz] = hood.scene({ e: u * k - tx, s: v * k - ty, x: 0, z: 0 })
      ctx.save()
      ctx.transform(east[0] * k, east[1] * k, south[0] * k, south[1] * k, ox, oz)
      if (sheet?.drawing) {
        const N = sheet.drawing.width
        ctx.imageSmoothingQuality = 'high'
        ctx.drawImage(sheet.drawing, a * N, b * N, part * N, part * N, 0, 0, 1.002, 1.002)
        if (part === 1) towns.push(...sheet.towns)
      } else {
        // drafting paper, with a light going over it
        const t = (performance.now() / 1500 + (u + v) * 0.12) % 1
        ctx.fillStyle = `rgb(${200 + 22 * Math.sin(t * 6.283)}, ${218 + 16 * Math.sin(t * 6.283)}, ${222 + 14 * Math.sin(t * 6.283)})`
        ctx.fillRect(0, 0, 1.002, 1.002)
        ctx.strokeStyle = 'rgba(40,110,130,0.25)'
        ctx.lineWidth = 0.002
        ctx.beginPath()
        for (let i = 0; i < 8; i++) { ctx.moveTo(i / 8, 0); ctx.lineTo(i / 8, 1); ctx.moveTo(0, i / 8); ctx.lineTo(1, i / 8) }
        ctx.stroke()
      }
      ctx.restore()
    }
  want.sort((p, q) => p.first - q.first)
  for (const q of want) {
    if (active >= 8) break
    if (sheets.get(q.key)?.state !== 'coming') void load(q.key, q.z, q.x, q.y)
  }
  if (sheets.size > MOST) {
    const old = [...sheets].filter(([, s]) => s.state !== 'coming' && s.seen < round - 30).sort((p, q) => p[1].seen - q[1].seen)
    for (const [key, s] of old.slice(0, sheets.size - MOST)) { s.drawing?.close(); sheets.delete(key) }
  }
  return towns
}
