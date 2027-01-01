/**
 * What closes over the picture on ways that are no portal: the hatch of an airlock, a board somebody covers in chalk, a jar that fills up while the world loads, and plain ink for everything else. Portals have their goo, in goo.ts.
 * All of it is flat, with a line of ink around.
 */
export type Kind = 'goo' | 'hatch' | 'chalk' | 'ink' | 'jar'
/** cover: how far it is shut, from 0 to 1. out: how far it is open again on the other side. sign: how large the plate for the name is. done: how much of the place is there. */
export type Shut = { time: number; cover: number; out: number; sign: number; done: number }
type Draw = (c: CanvasRenderingContext2D, w: number, h: number, o: Shut) => void

const INK = '#13121b'
const smooth = (t: number) => { const k = Math.max(0, Math.min(1, t)); return k * k * (3 - 2 * k) }
/** Comes down hard, and bounces once. */
const slam = (t: number) => (t < 0.72 ? (t / 0.72) ** 2.4 : 1 - 0.028 * Math.sin(((t - 0.72) / 0.28) * Math.PI))
const round = (c: CanvasRenderingContext2D, x: number, y: number, r: number, fill: string, line = 0) => { c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fillStyle = fill; c.fill(); if (line) { c.lineWidth = line; c.strokeStyle = INK; c.stroke() } }

/** Two halves of a hatch come in from the sides and lock. Lamps around the wheel say how far the other side is. */
const hatch: Draw = (c, w, h, { time, cover, out, sign, done }) => {
  const pen = h * 0.005
  // it unlocks first, and only then slides
  const shut = out ? 1 - smooth((out - 0.22) / 0.78) : slam(cover)
  const locked = shut > 0.995
  for (const k of [-1, 1]) {
    c.save()
    c.translate(w / 2 + k * (1 - shut) * (w / 2 + h * 0.08), 0)
    c.scale(k, 1)
    // from the seam outwards, at x = 0
    c.fillStyle = '#5b6b80'
    c.fillRect(0, 0, w / 2 + h * 0.1, h)
    c.fillStyle = '#6d7f95'
    c.fillRect(h * 0.1, h * 0.07, w, h * 0.4)
    c.fillRect(h * 0.1, h * 0.53, w, h * 0.4)
    c.lineWidth = pen
    c.strokeStyle = INK
    c.strokeRect(h * 0.1, h * 0.07, w, h * 0.4)
    c.strokeRect(h * 0.1, h * 0.53, w, h * 0.4)
    c.fillStyle = '#46546a'
    for (const y of [0.13, 0.59]) for (let i = 0; i < 4; i++) c.fillRect(w / 2 - h * 0.3, h * (y + i * 0.055), h * 0.2, h * 0.022)
    for (const y of [0.035, 0.5, 0.965]) for (let x = h * 0.18; x < w / 2; x += h * 0.16) round(c, x, h * y, h * 0.011, '#93a3b8', pen * 0.8)
    // the edge that nobody should have a hand in
    c.save()
    c.beginPath()
    c.rect(0, 0, h * 0.06, h)
    c.clip()
    c.fillStyle = '#f2b632'
    c.fillRect(0, 0, h * 0.06, h)
    c.fillStyle = '#22212c'
    for (let y = -h * 0.1; y < h; y += h * 0.1) { c.beginPath(); c.moveTo(0, y); c.lineTo(h * 0.06, y + h * 0.05); c.lineTo(h * 0.06, y + h * 0.1); c.lineTo(0, y + h * 0.05); c.fill() }
    c.restore()
    c.strokeRect(-pen, -h, h * 0.06 + pen, h * 3)
    c.restore()
  }
  if (sign <= 0) return
  c.save()
  c.translate(w / 2, h / 2)
  c.scale(sign, sign)
  const r = h * 0.33
  round(c, 0, 0, r, '#93a3b8', pen * 1.4)
  // the spokes of the wheel turn while it waits, and all the way around when it opens
  c.save()
  c.rotate(out ? smooth(out / 0.25) * 2.2 : locked ? time * 0.5 : 0)
  for (let i = 0; i < 6; i++) { c.rotate(Math.PI / 3); c.fillStyle = '#d5402f'; c.fillRect(-h * 0.02, -r - h * 0.035, h * 0.04, h * 0.07); c.lineWidth = pen; c.strokeRect(-h * 0.02, -r - h * 0.035, h * 0.04, h * 0.07) }
  c.restore()
  round(c, 0, 0, r * 0.985, '#7d8da3', pen)
  round(c, 0, 0, r * 0.82, '#1c1f30', pen * 1.2)
  for (let i = 0; i < 24; i++) {
    const a = ((i + 0.5) / 24) * Math.PI * 2 - Math.PI / 2
    round(c, Math.cos(a) * r * 0.9, Math.sin(a) * r * 0.9, h * 0.0105, out || (i + 1) / 24 <= done + 0.001 ? '#8dfc5a' : '#d5402f', pen * 0.8)
  }
  c.restore()
}

/** The way a hand goes over a board with the flat side of the chalk, from the top left to the bottom right and back. */
const HAND = Array.from({ length: 15 }, (_, i) => [i % 2 ? 1.06 : -0.06, (i / 13) * 1.16 - 0.1 + (i % 2 ? 0.035 : 0)] as const)
const GRAINS = 26
const chalk = (): Draw => {
  // the chalk lies on a layer of its own, or the next bit of board would cover the last bit of it
  const [board, dust] = [document.createElement('canvas'), document.createElement('canvas')]
  let [drawn, wiped] = [0, 0]
  /** Goes on with the stroke from one share of it to another. */
  function rub(w: number, h: number, from: number, to: number, away: boolean) {
    const [c, d] = [board.getContext('2d')!, dust.getContext('2d')!]
    const at = (t: number) => { const k = Math.max(0, Math.min(HAND.length - 1.001, t * (HAND.length - 1))); const i = Math.floor(k); const [a, b, f] = [HAND[i], HAND[i + 1], k - i]; return [(a[0] + (b[0] - a[0]) * f) * w, (a[1] + (b[1] - a[1]) * f) * h] }
    c.globalCompositeOperation = d.globalCompositeOperation = away ? 'destination-out' : 'source-over'
    c.lineCap = 'round'
    d.lineCap = away ? 'round' : 'butt'
    const steps = Math.max(1, Math.ceil((to - from) * 420))
    const line = (c: CanvasRenderingContext2D, a: number[], b: number[], y0: number, y1: number, wide: number, color: string) => { c.beginPath(); c.moveTo(a[0], a[1] + y0 * h); c.lineTo(b[0], b[1] + y1 * h); c.lineWidth = wide * h; c.strokeStyle = color; c.stroke() }
    for (let i = 0; i < steps; i++) {
      const [p, q] = [from + ((to - from) * i) / steps, from + ((to - from) * (i + 1)) / steps]
      const [a, b] = [at(p - 0.004), at(q)]
      line(c, a, b, 0, 0, away ? 0.26 : 0.17, '#22303a')
      if (away) { line(d, a, b, 0, 0, 0.26, '#000'); continue }
      // the flat side of a piece of chalk: many grains next to each other, each of which skips over the board now and then
      for (let n = 0; n < GRAINS; n++) {
        const k = Math.floor(p * 900 + n * 7.3)
        if (Math.abs(Math.sin(k * 12.9898 + n * 78.233) * 43758.5453) % 1 > 0.62 + 0.3 * Math.sin(n * 2.4 + p * 60)) continue
        const y = (t: number) => ((n + 0.5) / GRAINS - 0.5) * 0.15 + Math.sin(t * 90 + n) * 0.0018
        line(d, a, b, y(p), y(q), 0.0028 + 0.0026 * (Math.sin(n * 91.3) ** 2), n % 5 ? '#ebe7da' : '#c4ccc8')
      }
    }
  }
  return (c, w, h, { time, cover, out, sign, done }) => {
    if (board.width !== w || board.height !== h) { for (const o of [board, dust]) Object.assign(o, { width: w, height: h }); drawn = wiped = 0 }
    if (cover > drawn) { rub(w, h, drawn, cover, false); drawn = cover }
    if (out > wiped) { rub(w, h, wiped, Math.min(1, out * 1.05), true); wiped = out }
    c.drawImage(board, 0, 0)
    c.drawImage(dust, 0, 0)
    if (sign <= 0) return
    // a piece of the board that somebody has wiped with a sleeve
    c.save()
    c.translate(w / 2, h / 2)
    c.scale(sign, sign)
    c.beginPath()
    for (let i = 0; i <= 80; i++) { const a = (i / 80) * Math.PI * 2; const r = h * 0.31 * (1 + 0.03 * Math.sin(a * 3 + 1) + 0.02 * Math.sin(a * 7)); c.lineTo(Math.cos(a) * r * 1.12, Math.sin(a) * r) }
    c.fillStyle = '#22303a'
    c.fill()
    // the ring around it is drawn as far as the place is there, and never twice the same
    const wob = Math.floor(time * 6)
    c.strokeStyle = '#f3f0e6'
    c.lineWidth = h * 0.007
    c.lineCap = 'round'
    c.beginPath()
    for (let i = 0; i <= 70 * done; i++) { const a = (i / 70) * Math.PI * 2 - Math.PI / 2; const r = h * 0.272 + Math.sin(i * 1.7 + wob * 2.1) * h * 0.0025; c.lineTo(Math.cos(a) * r * 1.1, Math.sin(a) * r) }
    c.stroke()
    c.restore()
  }
}

/** As at the end of a cartoon: a round hole closes, and opens again somewhere else. */
const ink: Draw = (c, w, h, { cover, out, sign, done }) => {
  const wide = Math.hypot(w, h) / 2 + h * 0.03
  const r = out ? smooth(out) * wide : (1 - smooth(cover)) * wide
  c.fillStyle = '#17152a'
  c.beginPath()
  c.rect(0, 0, w, h)
  if (r > 0.5) c.arc(w / 2, h / 2, r, 0, Math.PI * 2, true)
  c.fill()
  if (r > 0.5) for (const [k, color, line] of [[1, '#ffd45c', 0.012], [1.02, INK, 0.006]] as const) { c.beginPath(); c.arc(w / 2, h / 2, r * k + h * 0.006, 0, Math.PI * 2); c.lineWidth = h * line; c.strokeStyle = color; c.stroke() }
  if (sign <= 0 || out > 0) return
  c.lineWidth = h * 0.008
  c.strokeStyle = '#2f2b4d'
  c.beginPath()
  c.arc(w / 2, h / 2, h * 0.27 * sign, 0, Math.PI * 2)
  c.stroke()
  c.strokeStyle = '#ffd45c'
  c.beginPath()
  c.arc(w / 2, h / 2, h * 0.27 * sign, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * done)
  c.stroke()
}

/** Bubbles in the jar: where from, how large, how fast. */
const FIZZ = Array.from({ length: 34 }, (_, i) => { const r = (n: number) => (Math.abs(Math.sin(i * 12.9898 + n * 78.233)) * 43758.5453) % 1; return { x: r(1), big: 0.006 + 0.02 * r(2) ** 2, fast: 0.09 + 0.13 * r(3), at: r(4), sway: r(5) * 6 } })
/**
 * Waiting, and going nowhere: one looks into a jar that somebody fills with fluid. It is as full as the world is there, bubbles a good deal, and runs out at the bottom once there is something to see.
 * It has no hole and nothing turns in it, so that nobody takes it for a portal.
 */
const jar: Draw = (c, w, h, { time, cover, out, done }) => {
  const pen = h * 0.0052
  const full = 1.12
  // it gulps on its way out, as a bottle does
  const level = out ? full * (1 - smooth(out)) - 0.1 * smooth(out * 3 - 2) + 0.02 * Math.sin(out * 26) * (1 - out) : (0.09 + (full - 0.09) * smooth(done)) * smooth(cover)
  const wild = out ? 1 + 1.6 * Math.sin(out * Math.PI) : 1
  const top = (x: number, lag = 0) => { const k = x / h; const t = time - lag; return h * (1 - level) + h * wild * (0.012 * Math.sin(k * 5.2 + t * 2.1) + 0.008 * Math.sin(k * 11 - t * 3.3) + 0.004 * Math.sin(k * 23 + t * 5.1)) }
  const pool = (down: number, lag: number, fill: string) => { c.beginPath(); c.moveTo(-pen * 4, h * 1.3); for (let x = -pen * 4; x <= w + pen * 4 + h * 0.02; x += h * 0.02) c.lineTo(x, top(x, lag) + h * down); c.lineTo(w + pen * 4, h * 1.3); c.closePath(); c.fillStyle = fill; c.fill() }
  if (!out) {
    // the empty part of the jar, with lines on the glass that say how much is in it
    c.fillStyle = '#1d1a33'
    c.fillRect(0, h * (1 - smooth(cover)), w, h)
    c.fillStyle = '#3b3663'
    for (let i = 1; i < 20; i++) { const long = i % 5 === 0 ? 0.11 : 0.05; for (const x of [0, w - h * long]) c.fillRect(x, h * (1 - i / 20) - pen / 2, h * long, pen) }
  }
  if (level <= -0.05) return
  pool(0, 0, '#c7ff8f')
  pool(0.026, 0.12, '#33e094')
  pool(0.15, 0.5, '#12b890')
  pool(0.42, 0.9, '#009985')
  for (const b of FIZZ) {
    const up = (b.at + time * b.fast) % 1
    const [x, y] = [b.x * w + Math.sin(time * 1.7 + b.sway) * h * 0.012, h * (1.05 - up * 1.2)]
    const under = y - top(x) - h * b.big
    if (under < h * 0.034) continue
    round(c, x, y, h * b.big, '#8df5b4', pen * 0.7)
    round(c, x - h * b.big * 0.32, y - h * b.big * 0.34, h * b.big * 0.24, '#fbffe0')
  }
  c.beginPath()
  for (let x = -pen * 4; x <= w + h * 0.02; x += h * 0.02) c.lineTo(x, top(x))
  c.lineWidth = pen * 1.5
  c.strokeStyle = INK
  c.stroke()
}

/** Draws one of them on a canvas, or gives nothing where that can't be done. */
export function startCurtain(canvas: HTMLCanvasElement, kind: Exclude<Kind, 'goo'>) {
  const c = canvas.getContext('2d')
  if (!c) return null
  const draw = { hatch, ink, jar, chalk: chalk() }[kind]
  return {
    draw(o: Shut) {
      const [w, h] = [innerWidth, innerHeight].map((n) => Math.round(n * Math.min(devicePixelRatio, 1.5)))
      if (canvas.width !== w || canvas.height !== h) Object.assign(canvas, { width: w, height: h })
      c.clearRect(0, 0, w, h)
      draw(c, w, h, o)
    },
    dispose() {},
  }
}
