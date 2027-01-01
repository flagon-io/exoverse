/** The Heap, on the screen of a computer: everything it sells (rules/things/shop.ts), one thing to a page, whether anybody can pay for it or not. */
import * as T from 'three'
import { type ItemId, shopping } from '@/rules/story/money'
import { nudge, REVIEWS, short } from '@/rules/things/reviews'
import { AISLES, type Aisle, atDoor, callOf, coming, POST, priceOf, SHELF, tellComing, type Trinket, TRINKETS } from '@/rules/things/shop'
import { hud } from '@/state/game'
import { purse } from '@/state/purse'
import { Solid } from '@/engine/paint/solid'
import type { startSound } from '@/engine/sound/sound'
import { still } from '@/engine/paint/still'
import { deed, moment, story } from '@/state/story'
import { DRAW, MOVES } from '@/scene/things/trinkets'

type Goods = Trinket | ItemId
const [INK, PAPER, RED, GOLD, SOFT] = ['#1d1b22', '#f6eedf', '#e4573d', '#f2c94a', '#5b5866']
const TINT: Record<Aisle | 'Yours', string> = { Yours: GOLD, Home: '#bfe3dd', Garden: '#cfe6b0', 'Finer things': '#ecd0e6', 'Not yet': '#c9cdf0' }
const DOTS = 420
const isTrinket = (what: Goods): what is Trinket => what in SHELF
const money = (n: number) => `$${n.toLocaleString('en-US')}`
/** The one part it sells that anybody needs: white where the spark goes past, and steel below. */
function plug(s: Solid) {
  const tube = (y: number, r0: number, r1: number, high: number, color: string, n = 18) => s.add(new T.CylinderGeometry(r1, r0, high, n).translate(0, y + high / 2, 0), new T.Color(color), 40)
  tube(0.35, 0.3, 0.3, 0.9, '#8b93a3')
  for (let i = 0; i < 4; i++) tube(0.45 + i * 0.2, 0.34, 0.34, 0.08, '#737b8b')
  tube(1.25, 0.56, 0.56, 0.42, '#aab2bf', 6)
  tube(1.67, 0.36, 0.28, 1.2, '#fbf6e6')
  for (const y of [1.95, 2.25, 2.55]) tube(y, 0.36, 0.36, 0.07, '#e4573d')
  tube(2.87, 0.14, 0.14, 0.4, '#8b93a3')
  tube(0.12, 0.08, 0.08, 0.3, '#5b5866', 8)
  s.add(new T.BoxGeometry(0.4, 0.08, 0.14).translate(0.12, 0.02, 0), new T.Color('#5b5866'), 30)
}
const pictures = new Map<Goods, HTMLCanvasElement>()
function pictureOf(what: Goods) {
  const had = pictures.get(what)
  if (had) return had
  const drawn = (draw: (s: Solid) => void) => { const s = new Solid(); draw(s); return s.arrays() }
  const own = isTrinket(what) ? [{ shape: drawn(DRAW[what]) }, ...(MOVES[what] ?? []).map((m) => ({ shape: drawn(m.draw), at: m.at }))] : [{ shape: drawn(plug) }]
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = DOTS
  canvas.getContext('2d')!.putImageData(new ImageData(still(own, DOTS, 5), DOTS, DOTS), 0, 0)
  pictures.set(what, canvas)
  return canvas
}

export function startHeap(c: CanvasRenderingContext2D, W: number, H: number, font: string, sound: ReturnType<typeof startSound>, say: (text: string, key?: string) => void, pay: number) {
  const kept: Partial<Record<Aisle | 'Yours', number>> = {}
  let aisle: Aisle | 'Yours' = AISLES[0]
  let [wait, seen] = [0, '']
  /** What a quest needs, until it is on its way. */
  const needed = () => { const what = shopping(story()); return what && !story().parcels.some((p) => p.what === what) ? what : null }
  const aisles = (): (Aisle | 'Yours')[] => (needed() ? ['Yours', ...AISLES] : AISLES)
  const goods = (): Goods[] => (aisle === 'Yours' ? [needed()!] : TRINKETS.filter((t) => SHELF[t].aisle === aisle && !('given' in SHELF[t])))
  const at = () => Math.min(kept[aisle] ?? 0, goods().length - 1)
  const now = () => { if (!aisles().includes(aisle)) aisle = AISLES[0]; return goods()[at()] }

  function text(s: string, x: number, y: number, size: number, color: string, align: CanvasTextAlign = 'left', most = Infinity) {
    c.textAlign = align
    c.textBaseline = 'middle'
    c.fillStyle = color
    c.font = `700 ${size}px ${font}`
    while (size > 10 && c.measureText(s).width > most) c.font = `700 ${--size}px ${font}`
    c.fillText(s, x, y)
  }
  /** Over as many lines as it takes; answers where the next one goes. */
  function lines(s: string, x: number, y: number, size: number, color: string, wide: number) {
    c.font = `700 ${size}px ${font}`
    let row = ''
    const rows: string[] = []
    for (const word of s.split(' ')) {
      const next = row ? `${row} ${word}` : word
      if (row && c.measureText(next).width > wide) { rows.push(row); row = word } else row = next
    }
    for (const r of [...rows, row]) { text(r, x, y, size, color); y += size * 1.22 }
    return y
  }
  const card = (x: number, y: number, w: number, h: number, color: string, line = 4) => { c.fillStyle = color; c.fillRect(x, y, w, h); c.lineWidth = line; c.strokeStyle = INK; c.strokeRect(x, y, w, h) }
  function stars(n: number, x: number, y: number, r: number) {
    for (let i = 0; i < 5; i++) {
      c.beginPath()
      for (let k = 0; k < 10; k++) { const [a, q] = [(k * Math.PI) / 5 - Math.PI / 2, k % 2 ? r * 0.45 : r]; c.lineTo(x + i * r * 2.3 + Math.cos(a) * q, y + Math.sin(a) * q) }
      c.closePath()
      c.fillStyle = i < n ? GOLD : '#ddd3c0'
      c.fill()
      c.lineWidth = 2
      c.strokeStyle = INK
      c.stroke()
    }
  }
  const status = () => {
    const [now, { bringing }] = [Math.floor(moment()), hud()]
    const [there, way] = [atDoor(story(), now).length - (bringing?.late ?? 0), coming(story(), now, bringing?.late)]
    const says = bringing?.door ? 'Gus is at your door' : way && `On the way: ${tellComing(way)}`
    return says ? `${says}${there > 0 ? `. ${there} at your front door` : ''}` : there > 0 ? `${there} at your front door` : 'Gus brings it to your front door, in under a minute'
  }
  function draw() {
    const what = now()
    const u = H / 432 // the page was laid out for a screen that high
    const price = priceOf(what)
    const cash = purse().cash
    card(-6, -6, W + 12, H + 12, PAPER)
    // who one buys from
    card(-6, -6, W + 12, 56 * u, RED)
    c.save()
    c.transform(1, 0, -0.14, 1, 0, 0)
    text('THE HEAP', 32 * u, 24 * u, 34 * u, PAPER)
    c.restore()
    text('You were fine without it', 215 * u, 26 * u, 18 * u, '#ffe1d3', 'left', W - 400 * u)
    text(money(cash), W - 20 * u, 25 * u, 25 * u, PAPER, 'right')
    // its aisles
    const names = aisles()
    const wide = W / names.length
    names.forEach((a, i) => { card(i * wide, 50 * u, wide, 36 * u, a === aisle ? TINT[a] : '#e6dcc8', 3); text(a === 'Yours' ? 'You came for this' : a, (i + 0.5) * wide, 69 * u, 18 * u, a === aisle ? INK : SOFT, 'center', wide - 12) })
    // the thing itself
    const [px, py, ps] = [20 * u, 102 * u, 268 * u]
    card(px, py, ps, ps, TINT[aisle], 5)
    c.fillStyle = 'rgba(255,255,255,.5)'
    for (let i = 0; i < 9; i++) for (let k = 0; k < 9; k++) { c.beginPath(); c.arc(px + ((i + 0.5) * ps) / 9, py + ((k + 0.5) * ps) / 9, 3.5 * u, 0, 7); c.fill() }
    c.imageSmoothingQuality = 'high'
    c.drawImage(pictureOf(what), px + 34 * u, py + 34 * u, ps - 68 * u, ps - 68 * u)
    const n = goods().length
    if (n > 1) for (const k of [-1, 1]) { const x = px + ps / 2 + k * (ps / 2 - 17 * u); c.fillStyle = INK; c.beginPath(); c.moveTo(x + k * 10 * u, py + ps / 2); c.lineTo(x - k * 7 * u, py + ps / 2 - 13 * u); c.lineTo(x - k * 7 * u, py + ps / 2 + 13 * u); c.fill() }
    text(`${at() + 1} of ${n}`, px + ps - 10 * u, py + ps - 14 * u, 15 * u, SOFT, 'right')
    // what the page says of it
    const [x, room] = [px + ps + 24 * u, W - (px + ps + 24 * u) - 20 * u]
    let y = lines(callOf(what), x, 118 * u, 29 * u, INK, room)
    y = lines(isTrinket(what) ? SHELF[what].say : 'Somebody finally needs something we sell. We had to look for it.', x, y + 2 * u, 18 * u, SOFT, room) + 8 * u
    const review = isTrinket(what) ? REVIEWS[what] : ([5, 'It is a spark plug.', 'Everyone'] as const)
    if (review) {
      stars(review[0], x + 9 * u, y, 9 * u)
      y = lines(`“${review[1]}” ${review[2]}`, x, y + 24 * u, 16 * u, INK, room) + 4 * u
    }
    if (y < 296 * u) text(nudge(isTrinket(what) ? TRINKETS.indexOf(what) : 0), x, y, 15 * u, RED, 'left', room)
    const able = cash >= price
    card(x, 316 * u, room, 54 * u, able ? GOLD : '#ddd3c0', 5)
    text(money(price), x + 16 * u, 344 * u, 28 * u, INK, 'left', room * 0.55)
    text(able ? 'E  Order' : 'Not today', x + room - 16 * u, 344 * u, 22 * u, able ? INK : SOFT, 'right')
    // and what is on its way
    card(-6, 384 * u, W + 12, H, INK)
    text(able ? status() : short(price, cash, pay), 20 * u, 409 * u, 18 * u, able ? '#bfe3dd' : GOLD, 'left', W - 40 * u)
  }
  return {
    /** What stands below its picture on the desktop. */
    sign: () => { const what = needed(); return what ? `${callOf(what)}!` : '27 things nobody needs' },
    open() { aisle = needed() ? 'Yours' : aisle === 'Yours' ? AISLES[0] : aisle },
    draw,
    /** Whether what it says of the parcels has changed. */
    stale(seconds: number) { if ((wait -= seconds) > 0) return false; wait = 0.5; const next = status() + purse().cash; if (next === seen) return false; seen = next; return true },
    key(code: string) {
      const by = ['KeyA', 'ArrowLeft'].includes(code) ? -1 : ['KeyD', 'ArrowRight'].includes(code) ? 1 : 0
      const up = ['KeyW', 'ArrowUp'].includes(code) ? -1 : ['KeyS', 'ArrowDown'].includes(code) ? 1 : 0
      const what = now()
      if (by) { const n = goods().length; kept[aisle] = (at() + by + n) % n; return sound.click() }
      if (up) { const all = aisles(); aisle = all[(all.indexOf(aisle) + up + all.length) % all.length]; return sound.click() }
      if (code !== 'KeyE' && code !== 'Space') return
      const price = priceOf(what)
      if (purse().cash < price) return say(short(price, purse().cash, pay), 'desk'), sound.tock(0.4)
      if (story().parcels.length >= POST.parcels) return say(`Gus carries ${POST.parcels} at a time. Open what is at the door first`, 'desk'), sound.tock(0.4)
      if (!deed({ do: 'mail', what })) return say('You own enough of this already. The Heap has never said that to anybody', 'desk'), sound.tock(0.4)
      sound.coin()
      say(`${callOf(what)}: ordered. It comes to your front door  -${money(price)}`, 'desk')
    },
    hint: () => ({ say: 'The Heap', hint: 'A and D for the next thing, W and S for the next aisle, E to order, X to leave' }),
  }
}
