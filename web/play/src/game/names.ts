/** What is written on the map: names of towns and quarters, and of streets along them. On a sheet of its own over the picture, so that no letter is ever slanted out of reading, and none lies on another. */
import { type PerspectiveCamera, Vector3 } from 'three'
import type { Name } from '@/scene/earth/square'

type Said = Name & { key: string }
type Put = { n: Said; seen: number; want: boolean; x: number; y: number; turn: number; gone: boolean }
const SIZES = { town: 24, quarter: 13, water: 14, street: 12.5 }
const MOST = 90
const [END, AHEAD, SPOT] = [new Vector3(), new Vector3(), new Vector3()]

export function startNames(over: HTMLElement) {
  const sheet = document.createElement('canvas')
  sheet.className = 'names'
  sheet.ariaHidden = 'true'
  over.after(sheet)
  const g = sheet.getContext('2d')!
  const css = getComputedStyle(document.documentElement)
  const [display, body] = [css.getPropertyValue('--display').trim() || 'sans-serif', css.getPropertyValue('--font').trim() || 'sans-serif']
  const fontOf = (n: Name) => `${n.kind === 'street' ? 600 : 700} ${n.kind === 'town' ? (n.rank > 700 ? 34 : n.rank > 400 ? 22 : n.rank > 250 ? 30 : n.rank > 150 ? 24 : 19) : SIZES[n.kind]}px ${n.kind === 'street' ? body : display}`
  const wides = new Map<string, number>()
  const wideOf = (n: Said) => {
    let w = wides.get(n.key)
    if (w === undefined) { g.font = fontOf(n); wides.set(n.key, (w = g.measureText(textOf(n)).width)) }
    return w
  }
  const textOf = (n: Name) => (n.kind === 'quarter' ? n.name.toUpperCase() : n.name)
  const shown = new Map<string, Put>()
  /** Whether it says anything to somebody who is that far off: a street to whoever is close, a town to whoever isn't, and a country to whoever sees all of it. */
  const fits = (n: Name, far: number) => {
    if (n.kind === 'street') return far < (n.rank > 60 ? 16_000 : n.rank > 40 ? 9000 : n.rank > 20 ? 4600 : 2400)
    if (n.kind === 'quarter') return far > 1500 && far < 30_000
    if (n.kind === 'water') return far < 60_000
    if (n.rank > 700) return far > 2.5e6
    if (n.rank > 400) return far > 5e5 && far < 9e6
    return far > 2600 && far < (n.rank > 250 ? 1.2e7 : n.rank > 150 ? 6e5 : 1.2e5)
  }
  let [w, h, since] = [0, 0, 1]

  return {
    /** at: from where a name is on the earth to where it is in the scene. hides: whether a building stands between a spot on the ground and the eyes. A name on top of a tower would read as the name of the tower. */
    tick(seconds: number, names: () => Said[], at: (n: Name, along: number, out: Vector3) => Vector3, camera: PerspectiveCamera, far: number, free: { left: number }, hides: (spot: Vector3, eye: Vector3) => boolean) {
      const el = over as HTMLCanvasElement
      if (w !== el.clientWidth || h !== el.clientHeight) {
        ;[w, h] = [el.clientWidth, el.clientHeight]
        const sharp = Math.min(2, devicePixelRatio)
        Object.assign(sheet, { width: w * sharp, height: h * sharp })
        g.scale(sharp, sharp)
        shown.clear()
      }
      const place = (p: Put) => {
        at(p.n, 0, END)
        const d = END.distanceTo(camera.position)
        END.project(camera)
        ;[p.x, p.y] = [(END.x + 1) * w * 0.5, (1 - END.y) * h * 0.5]
        p.gone = END.z > 1 || END.z < 0 || p.x < free.left - 60 || p.x > w + 60 || p.y < -20 || p.y > h + 20
        if (p.gone || p.n.kind !== 'street') return d
        at(p.n, Math.min(p.n.long / 2, d * 0.04), AHEAD)
        AHEAD.project(camera)
        const [dx, dy] = [(AHEAD.x + 1) * w * 0.5 - p.x, (1 - AHEAD.y) * h * 0.5 - p.y]
        p.turn = Math.atan2(dy, dx)
        if (Math.abs(p.turn) > Math.PI / 2) p.turn -= Math.sign(p.turn) * Math.PI
        return d
      }
      since += seconds
      if (since > 0.22) {
        since = 0
        const all: { p: Put; first: number }[] = []
        for (const n of names()) {
          if (!fits(n, far)) continue
          const p = shown.get(n.key) ?? { n, seen: 0, want: false, x: 0, y: 0, turn: 0, gone: false }
          const d = place(p)
          if (p.gone || (n.kind !== 'town' && hides(at(n, 0, SPOT), camera.position)) || d > far * (n.kind === 'town' ? 12 : 3.4)) continue
          all.push({ p, first: n.rank + (n.kind === 'town' ? 1000 : n.kind === 'street' ? 0 : 34) - (d / far) * 14 + (p.want ? 18 : 0) })
        }
        all.sort((a, b) => b.first - a.first)
        for (const p of shown.values()) p.want = false
        const taken: { x: number; y: number; r: number; name: string }[] = []
        let many = 0
        for (const { p } of all) {
          if (many >= MOST) break
          const half = wideOf(p.n) / 2
          // a chain of balls along it is close enough to how much room it takes, whichever way it lies
          const [r, n] = [p.n.kind === 'town' ? 17 : 10, Math.max(1, Math.ceil(half / 9))]
          const balls = Array.from({ length: n * 2 + 1 }, (_, i) => ({ x: p.x + (Math.cos(p.turn) * half * (i - n)) / n, y: p.y + (Math.sin(p.turn) * half * (i - n)) / n, r, name: p.n.name }))
          if (taken.some((t) => (t.name === p.n.name && Math.hypot(t.x - p.x, t.y - p.y) < 420) || balls.some((b) => Math.hypot(t.x - b.x, t.y - b.y) < t.r + b.r))) continue
          taken.push(...balls)
          p.want = true
          shown.set(p.n.key, p)
          many++
        }
      }
      g.clearRect(0, 0, w, h)
      Object.assign(g, { textAlign: 'center', textBaseline: 'middle', lineJoin: 'round' })
      for (const [key, p] of shown) {
        p.seen = Math.max(0, Math.min(1, p.seen + (p.want ? seconds : -seconds) / 0.22))
        // whoever goes up fast would see all of them run together into one spot before they have faded
        if ((!p.want && !p.seen) || !fits(p.n, far)) { shown.delete(key); continue }
        place(p)
        if (p.gone) continue
        g.save()
        g.globalAlpha = p.seen
        g.translate(p.x, p.y)
        g.rotate(p.n.kind === 'street' ? p.turn : 0)
        g.font = fontOf(p.n)
        g.strokeStyle = p.n.kind === 'street' ? 'rgba(255,253,246,0.94)' : '#1d1526'
        g.lineWidth = p.n.kind === 'town' ? 6 : 4
        g.fillStyle = p.n.kind === 'street' ? '#2a2036' : p.n.kind === 'water' ? '#bfeaf6' : '#fffdf6'
        g.strokeText(textOf(p.n), 0, 0)
        g.fillText(textOf(p.n), 0, 0)
        g.restore()
      }
    },
    clear() { shown.clear(); since = 1; g.clearRect(0, 0, w, h) },
    stop() { sheet.remove() },
  }
}
