/** A computer somebody sits at: a little desk to choose from, work that pays, and a game. It is drawn on a canvas that hangs on the screen. */
import * as T from 'three'
import { brickAt, bricks, FIELD, launch, play, wide } from '@/rules/play/arcade'
import { connected, shopping } from '@/rules/story/money'
import { earn, feat, purse } from '@/state/purse'
import { startHeap } from './heap'
import type { startSound } from '@/engine/sound/sound'
import { story } from '@/state/story'

const PAY = 12
const LONG = 9 // seconds of typing for one of these
const TASKS = ['Reply all, carefully', 'Rename final_v2_final', 'Close 43 tabs', 'Find who broke the build', 'Turn a call into an email', 'Update the update', 'Explain it to the printer', 'Water the office plant, remotely', 'Fix the bug from Friday', 'Read the logs. All of them']
/** What needs the internet, and what it says for as long as the router is down. */
const OFFLINE: Partial<Record<string, [string, string]>> = { Work: ['Work can’t be reached', 'Work will cope. It always says so'], Shop: ['The Heap can’t be reached', 'You were fine without it'] }
const online = () => connected(story())
/** What is on it. The shop is always open: see heap.ts. */
const icons = () => ['Work', 'Bricks', 'Shop', 'Get up']
/** Everybody who had one of these as a child knows it by heart. */
const CODE = 'ArrowUp ArrowUp ArrowDown ArrowDown ArrowLeft ArrowRight ArrowLeft ArrowRight KeyB KeyA'
const ROWS = ['#e4573d', '#f0943c', '#f2c94a', '#5bb673', '#4a90c9']
const [NIGHT, INK, PAPER, TEAL, GOLD] = ['#20304a', '#1d1b22', '#f6eedf', '#2fb3a5', '#f2c94a']

export function startDesk(w: number, h: number, sound: ReturnType<typeof startSound>, say: (text: string, key?: string) => void, /** A cabinet with nothing else on it. */ only = false) {
  const canvas = document.createElement('canvas')
  canvas.width = 768
  canvas.height = Math.round((768 * h) / w)
  const [W, H] = [canvas.width, canvas.height]
  const c = canvas.getContext('2d')!
  const font = getComputedStyle(document.body).fontFamily
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  const mesh = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map }))
  let on: 'home' | 'work' | 'game' | 'shop' | 'lost' = only ? 'game' : 'home'
  const heap = startHeap(c, W, H, font, sound, say, PAY)
  let [pick, typed, task, sent, old] = [0, 0, Math.floor(Math.random() * TASKS.length), 0, true]
  let [wait, tap, tries, there] = [0, 0, 0, online()]
  let keys: string[] = []
  let game = bricks()
  const best = () => purse().feats.bricks ?? 0

  const text = (s: string, x: number, y: number, size: number, color: string, align: CanvasTextAlign = 'center') => {
    c.font = `700 ${size}px ${font}`
    c.textAlign = align
    c.textBaseline = 'middle'
    c.fillStyle = color
    c.fillText(s, x, y)
  }
  const card = (x: number, y: number, a: number, b: number, color: string, line = 5) => {
    c.fillStyle = color
    c.fillRect(x, y, a, b)
    c.lineWidth = line
    c.strokeStyle = INK
    c.strokeRect(x, y, a, b)
  }
  /** The bars of a wireless network, and a stroke through them while there is none. */
  function bars(x: number, y: number, size: number, up: boolean, color: string, behind: string) {
    c.lineCap = 'round'
    c.fillStyle = c.strokeStyle = color
    c.beginPath(); c.arc(x, y, size * 0.11, 0, 7); c.fill()
    c.lineWidth = size * 0.13
    for (const r of [0.36, 0.64, 0.92]) { c.beginPath(); c.arc(x, y, size * r, -Math.PI * 0.76, -Math.PI * 0.24); c.stroke() }
    if (!up) for (const [wide, tone] of [[0.36, behind], [0.14, '#ff6a5a']] as const) { c.lineWidth = size * wide; c.strokeStyle = tone; c.beginPath(); c.moveTo(x - size * 0.6, y - size * 0.98); c.lineTo(x + size * 0.6, y + size * 0.12); c.stroke() }
    c.lineCap = 'butt'
  }
  function draw() {
    c.fillStyle = NIGHT
    c.fillRect(0, 0, W, H)
    if (on === 'home') {
      c.fillStyle = '#2b4568'
      c.beginPath(); c.arc(W * 0.78, H * 1.05, H * 0.62, 0, 7); c.fill()
      const all = icons()
      all.forEach((name, i) => {
        const [size, x] = all.length > 3 ? [W * 0.17, W * (0.16 + i * 0.227)] : [W * 0.2, W * (0.2 + i * 0.3)]
        const y = H * 0.44 - (pick === i ? 10 : 0)
        card(x - size / 2, y - size / 2, size, size, pick === i ? GOLD : PAPER, pick === i ? 9 : 5)
        if (i === 0) [0, 1, 2].forEach((k) => { c.fillStyle = INK; c.fillRect(x - size * 0.28, y - size * 0.2 + k * size * 0.18, size * (k === 2 ? 0.34 : 0.56), size * 0.07) })
        if (i === 1) {
          ROWS.slice(0, 3).forEach((color, k) => [0, 1, 2].forEach((m) => { c.fillStyle = color; c.fillRect(x - size * 0.3 + m * size * 0.21, y - size * 0.3 + k * size * 0.12, size * 0.18, size * 0.09) }))
          c.fillStyle = INK; c.fillRect(x - size * 0.16, y + size * 0.26, size * 0.32, size * 0.07)
          c.beginPath(); c.arc(x + size * 0.1, y + size * 0.14, size * 0.05, 0, 7); c.fill()
        }
        if (name === 'Shop') {
          card(x - size * 0.26, y - size * 0.16, size * 0.52, size * 0.4, '#c98f52', 4)
          c.fillStyle = PAPER; c.fillRect(x - size * 0.05, y - size * 0.14, size * 0.1, size * 0.36)
        }
        if (name === 'Get up') { c.strokeStyle = INK; c.lineWidth = size * 0.08; c.beginPath(); c.moveTo(x, y + size * 0.24); c.lineTo(x, y - size * 0.2); c.moveTo(x - size * 0.18, y - size * 0.02); c.lineTo(x, y - size * 0.22); c.lineTo(x + size * 0.18, y - size * 0.02); c.stroke() }
        text(name, x, y + size / 2 + H * 0.075, 30, pick === i ? GOLD : PAPER)
        if (!there && OFFLINE[name]) text('No internet', x, y + size / 2 + H * 0.145, 20, '#ff8a7a')
        else if (name === 'Shop') text(heap.sign(), x, y + size / 2 + H * 0.145, 20, shopping(story()) ? GOLD : '#a9b0bd')
      })
      text(`$${purse().cash}`, W - 78, 34, 28, PAPER, 'right')
      bars(W - 40, 46, 30, there, PAPER, NIGHT)
    }
    if (on === 'lost') {
      const [what, comfort] = OFFLINE[icons()[pick]]!
      card(W * 0.08, H * 0.08, W * 0.84, H * 0.84, PAPER, 6)
      bars(W / 2, H * 0.42, H * 0.2, false, '#8d8898', PAPER)
      text(what, W / 2, H * 0.56, 38, INK)
      text(comfort, W / 2, H * 0.65, 24, '#5b5866')
      text(tries ? `Tried again. Still no internet (${tries})` : 'No internet. Has anybody looked at the router?', W / 2, H * 0.79, 24, '#c23f2c')
    }
    if (on === 'shop') heap.draw()
    if (on === 'work') {
      card(W * 0.08, H * 0.08, W * 0.84, H * 0.84, PAPER, 6)
      c.fillStyle = TEAL
      c.fillRect(W * 0.08, H * 0.08, W * 0.84, H * 0.13)
      c.strokeRect(W * 0.08, H * 0.08, W * 0.84, H * 0.13)
      text(TASKS[task], W * 0.12, H * 0.147, 30, '#fff', 'left')
      // the words of it, as strokes that get written one after another
      const all = 26
      const upTo = (typed / LONG) * all
      let [x, y] = [W * 0.13, H * 0.3]
      for (let i = 0; i < all; i++) {
        const long = W * (0.05 + ((i * 7 + task * 3) % 5) * 0.022)
        if (x + long > W * 0.87) { x = W * 0.13; y += H * 0.095 }
        if (i < upTo) { c.fillStyle = '#5b5866'; c.fillRect(x, y, long * Math.min(1, upTo - i), 13) }
        x += long + 14
      }
      const ready = typed >= LONG
      card(W * 0.66, H * 0.78, W * 0.22, H * 0.1, ready ? GOLD : '#ddd3c0')
      text(ready ? `Send  +$${PAY}` : `${Math.floor((typed / LONG) * 100)}%`, W * 0.77, H * 0.832, 25, INK)
      text(sent ? `${sent} sent today` : 'Nothing sent yet', W * 0.12, H * 0.832, 24, '#5b5866', 'left')
    }
    if (on === 'game') {
      const [kx, ky] = [W / FIELD.w, H / FIELD.h]
      game.wall.forEach((up, i) => {
        if (!up) return
        const q = brickAt(i)
        c.fillStyle = ROWS[Math.floor(i / FIELD.cols)]
        c.fillRect(q.x * kx + 2, H - (q.y + q.h) * ky + 2, q.w * kx - 4, q.h * ky - 4)
        c.lineWidth = 3
        c.strokeStyle = INK
        c.strokeRect(q.x * kx + 2, H - (q.y + q.h) * ky + 2, q.w * kx - 4, q.h * ky - 4)
      })
      const half = wide(game) / 2
      card((game.bat - half) * kx, H - FIELD.bat * ky, half * 2 * kx, 3 * ky, PAPER, 4)
      c.fillStyle = GOLD
      c.beginPath(); c.arc(game.ball.x * kx, H - game.ball.y * ky, FIELD.r * kx, 0, 7); c.fill()
      c.lineWidth = 4
      c.stroke()
      text(`${game.score}`, 18, 24, 28, PAPER, 'left')
      text('●'.repeat(game.left), W - 18, 24, 24, GOLD, 'right')
      if (!game.left) {
        card(W * 0.25, H * 0.34, W * 0.5, H * 0.32, PAPER, 7)
        text('Game over', W / 2, H * 0.43, 46, INK)
        text(`${game.score} points, best ${best()}`, W / 2, H * 0.55, 28, '#5b5866')
      } else if (game.held) text(game.level > 1 && game.wall.every(Boolean) ? `Wall ${game.level}` : 'Ready?', W / 2, H * 0.62, 40, PAPER)
    }
    map.needsUpdate = true
  }

  return {
    mesh,
    /** Answers whether one gets up. */
    key(code: string): boolean {
      const [left, right, go, back] = [['KeyA', 'ArrowLeft'], ['KeyD', 'ArrowRight'], ['KeyE', 'Space'], ['KeyX', 'KeyF', 'KeyQ']].map((l) => l.includes(code))
      old = true
      keys = [...keys, code].slice(-10)
      if (keys.join(' ') === CODE && (on === 'home' || on === 'game')) {
        on = 'game'; game = bricks(); game.left = 30; keys = []
        sound.chime(true); say('Thirty balls. Your thumbs still knew it')
        return false
      }
      if (on === 'home') {
        const all = icons()
        pick = Math.min(pick, all.length - 1)
        if (back || (go && all[pick] === 'Get up')) return true
        if (left || right) { pick = (pick + (left ? all.length - 1 : 1)) % all.length; sound.click() }
        if (go && !there && OFFLINE[all[pick]]) { on = 'lost'; tries = 0; sound.beep(false); return false }
        if (go && all[pick] === 'Shop') { on = 'shop'; heap.open(); sound.click(); return false }
        if (go) { on = pick ? 'game' : 'work'; sound.click(); if (on === 'game') game = bricks() }
        return false
      }
      if (back && only) return true
      if (back) { on = 'home'; sound.click(); return false }
      if (on === 'shop') return heap.key(code), false
      if (!go) return false
      if (on === 'lost') { tries++; sound.beep(false) }
      if (on === 'work' && typed >= LONG) {
        if (!earn('letter', PAY)) return false
        feat('sent', 1)
        sound.coin()
        say(`Sent  +$${PAY}`, 'desk')
        sent++
        typed = 0
        task = (task + 1 + Math.floor(Math.random() * (TASKS.length - 1))) % TASKS.length
      }
      if (on === 'game') game.left ? launch(game, game.bat < FIELD.w / 2 ? 1 : -1) : (game = bricks())
      return false
    },
    hint: () => on === 'home' ? { say: 'Computer', hint: 'A and D to choose, E to open, X to get up' } : on === 'lost' ? { say: 'No internet', hint: 'E to try again, X to go back' } : on === 'shop' ? heap.hint() : on === 'work' ? { say: 'At work', hint: `${typed >= LONG ? 'E to send it, ' : ''}X to stop` } : { say: 'Bricks', hint: `A and D to move, ${game.left ? (game.held ? 'E to start, ' : '') : 'E for another go, '}X to stop` },
    tick(seconds: number, steer: number) {
      if (on === 'game' && game.left) {
        for (const b of play(game, Math.min(seconds, 0.05), steer)) {
          if (b === 'brick' || b === 'bat' || b === 'side') sound.tock(b === 'brick' ? 0.7 : 0.25)
          if (b === 'lost') sound.beep(false)
          if (b === 'cleared') sound.chime(true)
          if (b === 'over') feat('bricks', game.score, true)
        }
        old = true
      }
      if (on === 'work' && typed < LONG) {
        typed = Math.min(LONG, typed + seconds)
        if ((tap -= seconds) < 0) { tap = 0.09 + Math.random() * 0.16; sound.click() }
        if (typed >= LONG) old = true
        if ((wait -= seconds) < 0) { wait = 0.08; old = true }
      }
      if (on === 'shop' && heap.stale(seconds)) old = true
      if (there !== online()) { there = !there; old = true; if (on === 'lost') on = 'home' }
      if (old) draw()
      old = false
    },
    dispose() { map.dispose(); mesh.geometry.dispose(); mesh.material.dispose() },
  }
}
