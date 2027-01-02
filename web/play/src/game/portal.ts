/**
 * The way from one place to another, which lets go of somebody once the place on the other side is really there. A portal is a pool of goo that splats open and swallows them. What is no portal looks like what it is:
 * a hatch that locks behind one, or just ink. And who only waits for the world to load goes nowhere, and looks into a jar that fills up.
 */
import { type Kind, startCurtain } from './curtain'
import { paletteOf, startGoo } from '@/scene/things/goo'
import { waiting } from '@/state/waiting'

const SPRING = 560 // milliseconds in which it opens
const STEP = 1000 // and until one is all the way in
const OUT = 900
const LEAST = 700 // or it would only be a flicker
const MOST = 45_000 // and nobody waits forever

/** What there is of a place already: how much, from 0 to 1, what is being done about the rest, and whether one could stand there. */
export type Arrival = { share: number; say: string; safe: boolean }
type Trip = { name: string; go: () => void; arrival: () => Arrival | null; /** Says so when it is one's own eyes that open, and not the goo. */ land: () => 'eyes' | void; /** One is on the way already: it begins with nothing to be seen but the goo. */ under?: boolean; /** What it is that one goes through. Goo, unless it says so. */ kind?: Kind; /** The color of the goo. */ tint?: string; /** One stands in a door of it already, so that it only closes over them. */ inside?: boolean }
/** What a way somewhere looks like, for whoever only passes it on. */
export type How = Pick<Trip, 'kind' | 'tint' | 'inside'> & { /** One came in one's own ship, and it stands in the yard afterwards. */ ship?: true }

let busy = false
let through = false
let whoosh: ((way: 'in' | 'out', kind: Kind) => void) | null = null
/** Who makes the noise of it. */
export const heardBy = (f: typeof whoosh) => void (whoosh = f)
/** Whether someone is between two places. Nothing moves then. */
export const travelling = () => through
/** Whether anything of the way there still covers the place one has come to. */
export const covered = () => busy
/** Shoots past where it is going, and swings back. */
const spring = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : 1 - Math.exp(-6.5 * t) * Math.cos(t * 11))
/** Milliseconds until it is black, and how long one takes to come to. */
const [DARK, COMING_TO] = [320, 3600]
/** One's own eyelids: they close over whatever there is, and open again as they do on a morning, not all at once. */
export function shutEyes(calm: boolean) {
  const o = document.createElement('div')
  o.className = 'lids'
  o.append(document.createElement('i'))
  document.body.append(o)
  return { open: () => { o.classList.add(calm ? 'calm' : 'open'); setTimeout(() => o.remove(), calm ? 700 : COMING_TO) } }
}
/** The color of what one came through last, for the way back: it is the same door from the other side. Nothing after a reload. */
let came: string | undefined
export const cameBy = () => came

export function travel({ name, go, arrival, land, under = false, kind = 'goo', tint, inside = false }: Trip) {
  if (busy) return
  busy = through = true
  came = kind === 'goo' ? tint : undefined
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
  const say = document.createElement('p')
  say.className = `portal-say ${kind}`
  if (tint) say.style.setProperty('--of', `rgb(${paletteOf(tint).PALE.map((k) => Math.round(k * 255)).join()})`)
  say.setAttribute('role', 'status')
  const [title, doing] = [document.createElement('b'), document.createElement('span')]
  title.textContent = title.dataset.name = name
  say.append(title, doing)
  const canvas = document.createElement('canvas')
  canvas.className = `portal ${kind}`
  document.body.append(canvas, say)
  const goo = kind === 'goo' ? startGoo(canvas, tint) : null
  const curtain = kind === 'goo' ? null : startCurtain(canvas, kind)
  if (!goo && !curtain) canvas.classList.add('plain')
  const wide = Math.hypot(innerWidth, innerHeight) / innerHeight / 2 + 0.2 // what covers it all, in heights of the picture
  let start = performance.now() - (under ? STEP : inside ? SPRING + 240 : 0)
  let gone = 0
  let shown = 0 // of how far it is, which never jumps
  let open = 0 // when the other side was ready
  let before = performance.now()
  const words = waiting()
  let lids: { open: () => void } | null = null
  if (!under) whoosh?.('in', kind)
  // shut from the first moment on: a frame can be told a time from long before, and would leave a gap at the top
  else curtain?.draw({ time: 0, cover: 1, out: 0, sign: 0, done: 0 })
  requestAnimationFrame(function draw(now) {
    // it begins once there is something to be seen of it
    if (goo && !goo.ready()) { start += Math.max(0, now - before); before = now; return void requestAnimationFrame(draw) }
    const ms = Math.max(0, now - start)
    const step = Math.min(0.1, (now - before) / 1000)
    before = now
    // it opens, hangs there for a moment, and comes over one
    const near = Math.min(1, Math.max(0, (ms - SPRING) / (STEP - SPRING)))
    const reach = calm ? wide * 1.4 : 0.34 * spring(ms / SPRING) * (wide * 1.6 / 0.34) ** (near * near)
    if (near === 1 && !gone) {
      gone = now
      go()
    }
    const there = gone ? arrival() : null
    if (gone && !open) {
      shown += (Math.min(1, there?.share ?? 0) - shown) * (1 - Math.exp(-5 * step))
      const now_ = there ? words(there.say, now) : 'Setting off'
      if (doing.textContent !== now_) doing.textContent = now_
      title.style.setProperty('--full', shown.toFixed(3))
      const late = ms > MOST || (ms > 15_000 && there?.safe)
      if (there && now - gone > LEAST && ((there.share >= 1 && shown > 0.985) || late)) {
        open = now
        if (land() === 'eyes') lids = shutEyes(calm)
        through = false
        say.classList.add('done')
        whoosh?.('out', kind)
      }
    }
    const out = open ? Math.min(1, (now - open) / OUT) : 0
    if (gone) say.classList.add('in')
    if (out >= 1 || (lids && now - open > DARK)) {
      lids?.open()
      goo?.dispose()
      canvas.remove()
      // the name of the place stays for a moment longer
      doing.textContent = ''
      setTimeout(() => say.remove(), 1600)
      busy = false
      return
    }
    requestAnimationFrame(draw)
    if (calm) canvas.style.opacity = String(Math.min(1, ms / 300) * (1 - out))
    curtain?.draw({ time: ms / 1000, cover: calm || under ? 1 : Math.min(1, ms / STEP), out: calm ? 0 : out, sign: gone ? (open ? Math.max(0, 1 - Math.max(0, out - 0.18) * 7) : calm ? 1 : spring((now - gone) / 420)) : 0, done: shown })
    goo?.draw({
      time: calm ? 3 : ms / 1000,
      open: reach,
      hole: calm || lids ? 0 : out ** 2.2 * wide * 1.35 + (out ? 0.05 * spring(out * 4) : 0),
      sign: gone ? (open ? Math.max(0, 1 - out * 5) : calm ? 1 : spring((now - gone) / 420)) : 0,
      done: shown,
      splash: out * (OUT / 1000),
    })
  })
}
