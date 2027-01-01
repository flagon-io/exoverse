/** What hangs over a lane: ten frames on top, and under them what the pins make of it. Drawn flat, like everything else. */
import * as T from 'three'
import { framesOf, FRAMES, markOf, totalOf } from '@/rules/play/bowling'
import { still } from '@/scene/earth/land'

const [W, H, TOP] = [512, 288, 104]
const [INK, MILK, RED, SUN, NIGHT, SEA, SAND] = ['#1d1526', '#fbf6ea', '#d8402f', '#ffd23f', '#22365e', '#4fb3c4', '#f0d49a']
export type Act = 'idle' | 'ready' | 'strike' | 'turkey' | 'spare' | 'gutter' | 'split' | 'few' | 'over'
/** How long each of them plays, in seconds. */
export const PLAYS = 3.4
type Pen = CanvasRenderingContext2D

/** One of the pins, on its feet at a spot. s: how tall it is. */
function pin(p: Pen, x: number, y: number, s: number, { lean = 0, look = 0, cross = false, shut = false, mouth = 'flat' as 'flat' | 'glad' | 'open' | 'sad' } = {}) {
  p.save()
  p.translate(x, y)
  p.rotate(lean)
  p.scale(s, s)
  p.beginPath()
  p.moveTo(-0.1, 0)
  p.bezierCurveTo(-0.26, -0.3, -0.18, -0.5, -0.08, -0.64)
  p.bezierCurveTo(-0.14, -0.76, -0.14, -1, 0, -1)
  p.bezierCurveTo(0.14, -1, 0.14, -0.76, 0.08, -0.64)
  p.bezierCurveTo(0.18, -0.5, 0.26, -0.3, 0.1, 0)
  p.closePath()
  Object.assign(p, { fillStyle: MILK, strokeStyle: INK, lineWidth: 3 / s, lineJoin: 'round', lineCap: 'round' })
  p.fill()
  p.fillStyle = RED
  p.fillRect(-0.09, -0.68, 0.18, 0.05)
  p.stroke()
  p.fillStyle = INK
  for (const e of [-1, 1]) {
    p.beginPath()
    if (shut) { p.lineWidth = 2.4 / s; p.moveTo(e * 0.05 - 0.025, -0.85); p.lineTo(e * 0.05 + 0.025, -0.85); p.stroke() }
    else { p.arc(e * 0.05 + look * 0.02, -0.85, 0.022, 0, 7); p.fill() }
    if (cross) { p.lineWidth = 2.4 / s; p.beginPath(); p.moveTo(e * 0.085, -0.93); p.lineTo(e * 0.02, -0.89); p.stroke() }
  }
  p.lineWidth = 2.4 / s
  p.beginPath()
  if (mouth === 'open') { p.ellipse(look * 0.02, -0.755, 0.03, 0.026, 0, 0, 7); p.fill() }
  else if (mouth === 'flat') { p.moveTo(-0.03, -0.76); p.lineTo(0.03, -0.76); p.stroke() }
  else { p.arc(0, mouth === 'glad' ? -0.785 : -0.735, 0.035, mouth === 'glad' ? 0.3 : 3.5, mouth === 'glad' ? 2.84 : 5.9); p.stroke() }
  p.restore()
}
const box = (p: Pen, x: number, y: number, w: number, h: number, color: string, r = 4) => { p.beginPath(); p.roundRect(x, y, w, h, r); Object.assign(p, { fillStyle: color, strokeStyle: INK, lineWidth: 3 }); p.fill(); p.stroke() }
const round = (p: Pen, x: number, y: number, r: number, color: string) => { p.beginPath(); p.arc(x, y, r, 0, 7); Object.assign(p, { fillStyle: color, strokeStyle: INK, lineWidth: 3 }); p.fill(); p.stroke() }
function ball(p: Pen, x: number, y: number, r: number, turn: number, color = '#2f5fa8') {
  round(p, x, y, r, color)
  p.fillStyle = '#16233c'
  for (const [a, b] of [[-0.25, -0.35], [0.1, -0.42], [-0.02, -0.05]]) { const [c, s] = [Math.cos(turn), Math.sin(turn)]; p.beginPath(); p.arc(x + (a * c - b * s) * r, y + (a * s + b * c) * r, r * 0.12, 0, 7); p.fill() }
}
function words(p: Pen, text: string, x: number, y: number, size: number, color: string, font: string, align: CanvasTextAlign = 'center') {
  Object.assign(p, { font: `800 ${size}px ${font}`, textAlign: align, textBaseline: 'middle', fillStyle: color })
  p.fillText(text, x, y)
}
/** A sign on a stick. */
function sign(p: Pen, x: number, y: number, text: string, font: string, tilt: number) {
  p.save(); p.translate(x, y); p.rotate(tilt)
  Object.assign(p, { strokeStyle: '#8a5a30', lineWidth: 5 }); p.beginPath(); p.moveTo(0, 26); p.lineTo(0, -10); p.stroke()
  p.font = `800 15px ${font}`
  const w = p.measureText(text).width + 16
  box(p, -w / 2, -36, w, 28, MILK, 3)
  words(p, text, 0, -21, 15, INK, font)
  p.restore()
}
function says(p: Pen, text: string, x: number, y: number, font: string) {
  p.font = `800 15px ${font}`
  const w = p.measureText(text).width + 20
  box(p, x - w / 2, y - 15, w, 30, MILK, 13)
  words(p, text, x, y + 1, 15, INK, font)
}

const DEMANDS = ['NO MORE BALLS', 'TEN FELL. NOBODY ASKED', 'SOFTER FLOORS', 'WE HAVE FAMILIES', 'STAND UP FOR STANDING UP']
/** t: seconds since it began. n: which one of a few it is. */
const PLAY: Record<Act, (p: Pen, t: number, n: number, font: string, total: number) => void> = {
  // one of them has packed, and waits for a bus that isn't coming
  idle(p, t, _, font) {
    p.fillStyle = '#3d6a5a'; p.fillRect(0, TOP, W, H - TOP)
    p.fillStyle = '#2d5145'; p.fillRect(0, H - 40, W, 40)
    pin(p, 120, H - 26, 104, { look: Math.sin(t * 0.7) > 0 ? 1 : -1, shut: false })
    box(p, 158, H - 62, 52, 36, '#b0693a'); box(p, 176, H - 72, 16, 10, '#8a4f2a', 3)
    words(p, 'THIS LANE IS FREE', 345, TOP + 62, 26, MILK, font)
    words(p, 'Take a ball. The pins have been told', 345, TOP + 98, 15, MILK, font)
  },
  // somebody has paid, and they have heard
  ready(p, t, _, font) {
    p.fillStyle = '#6fa0c4'; p.fillRect(0, TOP, W, H - TOP)
    p.fillStyle = '#5580a4'; p.fillRect(0, H - 34, W, 34)
    for (let i = 0; i < 5; i++) pin(p, 90 + i * 83 + (i === 4 ? Math.sin(t * 30) * 1.5 : 0), H - 16, i === 4 ? 82 : 100, { look: i < 2 ? 1 : -1, mouth: i === 4 ? 'sad' : 'flat', cross: i === 1 })
    words(p, 'TEN FRAMES. NO HARD FEELINGS', W / 2, TOP + 24, 23, INK, font)
  },
  // they go on one
  strike(p, t, n, font) {
    p.fillStyle = SUN; p.fillRect(0, TOP, W, H - TOP)
    p.fillStyle = '#e0a82a'; p.fillRect(0, H - 30, W, 30)
    for (let i = 0; i < 7; i++) {
      const x = -60 + ((t * 85 + i * 92) % 660)
      const hop = Math.abs(Math.sin(t * 7 + i * 1.3)) * 7
      if (i % 2 === 0) sign(p, x + 26, H - 96 - hop, DEMANDS[(i / 2 + n) % DEMANDS.length], font, Math.sin(t * 5 + i) * 0.07)
      pin(p, x, H - 14 - hop, 84, { cross: true, mouth: Math.sin(t * 9 + i) > 0 ? 'open' : 'flat', lean: Math.sin(t * 7 + i * 1.3) * 0.06 })
    }
    words(p, 'STRIKE', W / 2, TOP + 26, 34, RED, font)
  },
  // three in a row, and it gets to the top floor
  turkey(p, t, _, font) {
    p.fillStyle = NIGHT; p.fillRect(0, TOP, W, H - TOP)
    box(p, 60, H - 74, 392, 26, '#b07a48'); for (const x of [90, 410]) box(p, x, H - 48, 16, 48, '#8a5a30')
    for (let i = 0; i < 5; i++) pin(p, 110 + i * 73, H - 62, 78, { cross: i % 2 === 0, mouth: (Math.floor(t * 3) + i) % 3 ? 'flat' : 'open' })
    box(p, 60, H - 74, 392, 26, '#b07a48')
    for (let i = 0; i < 5; i++) box(p, 92 + i * 73, H - 84, 34, 12, MILK, 2)
    words(p, 'THE PINS WANT A MEETING', W / 2, TOP + 24, 24, SUN, font)
  },
  // the last ones leave in a small car, and the wheel nobody needed comes after them
  spare(p, t, _, font) {
    p.fillStyle = '#9ad0dc'; p.fillRect(0, TOP, W, H - TOP)
    p.fillStyle = '#6f9a58'; p.fillRect(0, H - 54, W, 54)
    p.fillStyle = '#5a5f68'; p.fillRect(0, H - 38, W, 38)
    const x = -120 + t * 235
    pin(p, x + 28, H - 48, 62, { mouth: 'open' }); pin(p, x + 66, H - 48, 62, { look: -1, mouth: 'sad' })
    box(p, x - 10, H - 62, 132, 34, RED, 9)
    for (const u of [16, 96]) round(p, x + u, H - 24, 15, '#2a2a33'), round(p, x + u, H - 24, 6, '#c7ccd1')
    const hop = Math.abs(Math.sin(t * 8)) * 16
    const y = -330 + t * 235
    round(p, y, H - 24 - hop, 15, '#2a2a33'); round(p, y, H - 24 - hop, 6, '#c7ccd1')
    if (y > -30) says(p, 'wait', y, H - 66 - hop, font)
    words(p, 'SPARE', W / 2, TOP + 26, 34, INK, font)
  },
  // it has taken the day off
  gutter(p, t, n, font) {
    p.fillStyle = '#9ad0dc'; p.fillRect(0, TOP, W, H - TOP)
    p.fillStyle = SEA; p.fillRect(0, TOP + 74, W, 50)
    Object.assign(p, { strokeStyle: MILK, lineWidth: 3 })
    for (let i = 0; i < 6; i++) { const x = ((i * 97 + t * 22) % 560) - 30; p.beginPath(); p.moveTo(x, TOP + 92 + (i % 3) * 10); p.lineTo(x + 30, TOP + 92 + (i % 3) * 10); p.stroke() }
    p.fillStyle = SAND; p.fillRect(0, H - 62, W, 62)
    Object.assign(p, { strokeStyle: INK, lineWidth: 5 }); p.beginPath(); p.moveTo(216, H - 26); p.lineTo(216, TOP + 44); p.stroke()
    for (let i = 0; i < 6; i++) { p.beginPath(); p.moveTo(216, TOP + 30); p.arc(216, TOP + 66, 88, Math.PI + (i * Math.PI) / 6, Math.PI + ((i + 1) * Math.PI) / 6); p.closePath(); p.fillStyle = i % 2 ? MILK : RED; p.fill() }
    Object.assign(p, { strokeStyle: '#8a5a30', lineWidth: 7 }); p.beginPath(); p.moveTo(120, H - 66); p.lineTo(158, H - 30); p.lineTo(236, H - 30); p.stroke()
    ball(p, 178, H - 56, 27, Math.sin(t * 1.4) * 0.12)
    box(p, 160, H - 72, 15, 9, INK, 3); box(p, 179, H - 72, 15, 9, INK, 3)
    says(p, ['Back on Monday', 'It is nice in here', 'I am not a people ball'][n % 3], 372, TOP + 60, font)
  },
  // the two at the back, who can't see each other
  split(p, t, _, font) {
    p.fillStyle = '#6a5aa8'; p.fillRect(0, TOP, W, H - TOP)
    p.fillStyle = '#54478c'; p.fillRect(0, H - 34, W, 34)
    const left = t % 2.2 < 1.1
    Object.assign(p, { strokeStyle: INK, lineWidth: 3 }); p.beginPath(); p.moveTo(112, H - 76); p.bezierCurveTo(200, H + 14 + Math.sin(t * 3) * 8, 310, H + 14 - Math.sin(t * 3) * 8, 400, H - 76); p.stroke()
    pin(p, 84, H - 18, 100, { look: 1, mouth: left ? 'open' : 'flat' }); pin(p, 428, H - 18, 100, { look: -1, mouth: left ? 'flat' : 'open' })
    for (const x of [110, 402]) box(p, x - 6, H - 112, 12, 36, '#2a2a33', 5)
    says(p, left ? 'Are you still standing?' : 'Who is asking?', left ? 186 : 330, TOP + 34, font)
  },
  // one of them counts, and isn't good at it
  few(p, t, n, font) {
    p.fillStyle = '#d8794a'; p.fillRect(0, TOP, W, H - TOP)
    p.fillStyle = '#b8603a'; p.fillRect(0, H - 34, W, 34)
    for (let i = 0; i < 3; i++) pin(p, 268 + i * 82, H - 14, 78, { lean: 1.5, shut: true, mouth: 'flat' })
    pin(p, 108, H - 18, 108, { look: 1, mouth: t % 0.9 < 0.4 ? 'open' : 'flat' })
    box(p, 138, H - 82, 30, 38, MILK, 2)
    says(p, [['One. Two. Many', 'I was at four', 'They are only resting'], ['Nobody saw that', 'I saw that', 'I am writing it down']][n % 2][Math.min(2, Math.floor(t * 1.1))], 300, TOP + 44, font)
  },
  over(p, t, _, font, total) {
    p.fillStyle = NIGHT; p.fillRect(0, TOP, W, H - TOP)
    for (let i = 0; i < 16; i++) { p.fillStyle = [RED, SUN, SEA, MILK][i % 4]; p.fillRect((i * 83 + Math.sin(t * 2 + i) * 9) % W, TOP + ((i * 47 + t * 40) % (H - TOP)), 8, 8) }
    pin(p, 96, H - 16, 112, { mouth: total >= 100 ? 'glad' : 'flat', lean: Math.sin(t * 3) * 0.05 }); pin(p, 416, H - 16, 112, { mouth: total >= 100 ? 'glad' : 'flat', lean: -Math.sin(t * 3) * 0.05 })
    words(p, String(total), W / 2, TOP + 80, 82, SUN, font)
    words(p, total >= 200 ? 'THE PINS HAVE ASKED FOR A TRANSFER' : total >= 150 ? 'THE PINS KNOW YOUR NAME' : total >= 100 ? 'THREE DIGITS. FRAME IT' : total >= 60 ? 'SOME OF THEM FELL ON PURPOSE' : 'THE PINS SAY THANK YOU', W / 2, H - 26, 17, MILK, font)
  },
}

export function screenOf(name: string) {
  const c = document.createElement('canvas')
  ;[c.width, c.height] = [W, H]
  const p = c.getContext('2d')!
  const font = getComputedStyle(document.body).fontFamily
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  const paint = still(new T.MeshBasicMaterial({ map }))
  const mesh = new T.Mesh(new T.PlaneGeometry(5.35, 3), paint)
  let [act, n, t, wait, rolls]: [Act, number, number, number, readonly number[]] = ['idle', 0, 0, 0, []]
  function draw() {
    const all = framesOf(rolls) ?? []
    p.fillStyle = '#16233c'; p.fillRect(0, 0, W, TOP)
    words(p, name, 10, 17, 18, SUN, font, 'left')
    const total = totalOf(rolls)
    const sofar = all.reduce((sum, f) => f.total ?? sum, 0)
    words(p, String(total ?? sofar), W - 10, 17, 20, MILK, font, 'right')
    const now = all.findIndex((f) => !f.over)
    for (let i = 0, x = 6; i < FRAMES; i++) {
      const [w, f] = [i === FRAMES - 1 ? 68 : 48, all[i]]
      p.fillStyle = i === now && act !== 'idle' ? '#3d5f9c' : '#22365e'
      p.fillRect(x, 34, w - 3, 64)
      f?.rolls.forEach((_, k) => words(p, markOf(f.rolls, k), x + 12 + k * 21, 50, 19, markOf(f.rolls, k) === 'X' || markOf(f.rolls, k) === '/' ? SUN : MILK, font))
      if (f?.total != null) words(p, String(f.total), x + (w - 3) / 2, 81, 20, MILK, font)
      x += w
    }
    p.save(); p.beginPath(); p.rect(0, TOP, W, H - TOP); p.clip()
    PLAY[act](p, t, n, font, total ?? sofar)
    p.restore()
    map.needsUpdate = true
  }
  draw()
  return {
    mesh,
    show(next: Act, all: readonly number[]) { [act, rolls, t, wait] = [next, all, 0, 0]; n++; draw() },
    /** What is on it moves in steps, as in a film that was drawn. */
    tick(seconds: number) {
      t += seconds
      if ((wait -= seconds) > 0 || (act !== 'idle' && act !== 'over' && act !== 'ready' && t > PLAYS + 0.3)) return
      wait = act === 'idle' ? 2 + Math.random() * 3 : 1 / 14
      draw()
    },
    dispose() { map.dispose(); paint.dispose(); mesh.geometry.dispose(); mesh.removeFromParent() },
  }
}
export type Screen = ReturnType<typeof screenOf>
