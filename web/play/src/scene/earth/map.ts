/** The map of what is loaded around the player, drawn with the same few pens as everything else. */
import { WAY } from '../things/trail'
import { HOME, turned } from '@/rules/home/house'
import type { Point } from '@/rules/home/plan'
import { PARTY } from '@/rules/play/party'
import { drivable, type Piece } from '@/rules/earth/roads'
import type { Game } from '@/state/game'
import type { Chart } from './neighborhood'
import { SHIP } from '@/state/moored'
import { stepsAt } from '@/rules/space/flight'
import { layWorld } from './sheets'
import type { Pins } from './pins'
import { PALETTE, type Theme } from '@/engine/paint/solid'
import { LOTS } from '@/engine/paint/tints'

/** The spot in the middle, pixels to a foot, and how far it is turned, in radians. */
export type Frame = { x: number; z: number; scale: number; turn: number; /** A lot to point out. */ lot?: Point[] | null; /** With the rest of the world around what is loaded. */ world?: boolean; /** What has a dot of its own, for the map one opens: see pins.ts. Those say what they are, so whatever can't is left out then. */ pins?: Pick<Pins, 'look' | 'boxes' | 'draw'>; /** The one of them that is pointed at. */ over?: string | null; /** Told which towns there are names for. */ towns?: (all: ReturnType<typeof layWorld>) => void }
/** One's own ship, around the middle of where the pen is. edge: what lies around it, so that it stands out. */
export function saucer(ctx: CanvasRenderingContext2D, edge: string, ink: string, glass: string) {
  Object.assign(ctx, { lineWidth: 5.5, strokeStyle: edge, lineJoin: 'round' })
  const [dome, deck] = [new Path2D('M-4.600 0.500A4.600 5 0 0 1 4.600 0.500Z'), new Path2D('M-9.500 2A9.500 3.600 0 0 0 9.500 2A9.500 3.600 0 0 0 -9.500 2Z')]
  ctx.stroke(dome); ctx.stroke(deck)
  Object.assign(ctx, { lineWidth: 1.6, strokeStyle: ink, fillStyle: glass })
  ctx.fill(dome); ctx.stroke(dome)
  ctx.fillStyle = SHIP
  ctx.fill(deck); ctx.stroke(deck)
}
type Paths = { roads: { path: Path2D; width: number; walk: boolean }[]; houses: Path2D; water: Path2D; lots: Path2D[] }
const drawn = new WeakMap<Piece, Paths>()

function pathsOf(c: Chart): Paths {
  const known = drawn.get(c.roads)
  if (known) return known
  const outline = (path: Path2D, q: Point[]) => {
    q.forEach(([x, z], i) => (i ? path.lineTo(x, z) : path.moveTo(x, z)))
    path.closePath()
  }
  const widths = new Map<string, { path: Path2D; width: number; walk: boolean }>()
  for (const { line, width, kind } of c.roads.roads) {
    const name = `${width} ${kind === 'walk'}`
    const r = widths.get(name) ?? { path: new Path2D(), width, walk: !drivable(kind) && kind === 'walk' }
    widths.set(name, r)
    line.forEach(([x, z], i) => (i ? r.path.lineTo(x, z) : r.path.moveTo(x, z)))
  }
  const [houses, water] = [new Path2D(), new Path2D()]
  for (const b of c.buildings) outline(houses, b.outline)
  for (const a of c.areas) if (a.kind === 'water' || a.kind === 'pool') outline(water, a.outline)
  // lots side by side never have the same color
  const lots = LOTS.map(() => new Path2D())
  c.plots.forEach((p, i) => outline(lots[c.tones[i]], p.outline))
  const made = { roads: [...widths.values()], houses, water, lots }
  drawn.set(c.roads, made)
  return made
}
/** A corner of the screen on the map, and back. */
export function spotAt({ x, z, scale, turn }: Frame, u: number, v: number): Point {
  const [c, s] = [Math.cos(turn), Math.sin(turn)]
  return [x + (u * c + v * s) / scale, z + (v * c - u * s) / scale]
}

export function drawMap(ctx: CanvasRenderingContext2D, game: Game, frame: Frame, w: number, h: number, theme: Theme) {
  const { paper, soft, glass, main, up } = PALETTE[theme]
  const night = theme === 'dark'
  const [leaf, ink] = night ? ['#2c3a33', '#f6eede'] : ['#cfe3b8', '#231c30']
  const line = night ? '#0d0b16' : '#231c30'
  const { x, z, scale, turn } = frame
  const px = 1 / scale
  const ratio = ctx.canvas.width / w
  const reach = Math.hypot(w, h) / 2 / scale
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
  ctx.fillStyle = frame.world ? '#d9e2e2' : leaf
  ctx.fillRect(0, 0, w, h)
  ctx.translate(w / 2, h / 2)
  ctx.rotate(turn)
  ctx.scale(scale, scale)
  ctx.translate(-x, -z)
  ctx.lineCap = ctx.lineJoin = 'round'
  // where no streets are loaded, there is still the map of the world
  const towns = layWorld(ctx, game.hood, frame, w, h)
  // tiles are turned like the home's plan, so the rest of one can lie on any side of its corner
  const each = frame.world && scale < 0.05 ? [] : game.hood.charts().filter((c) => Math.hypot(c.at[0] - x, c.at[1] - z) < reach + 2600)
  const on = (draw: (p: Paths) => void) => {
    for (const c of each) {
      ctx.save()
      ctx.translate(...c.at)
      draw(pathsOf(c))
      ctx.restore()
    }
  }
  if (each.length) {
    const [a, b] = game.hood.sides()
    ctx.fillStyle = leaf
    for (const { at: [u, v] } of each) {
      ctx.beginPath()
      ctx.moveTo(u, v)
      ctx.lineTo(u + a[0], v + a[1])
      ctx.lineTo(u + a[0] + b[0], v + a[1] + b[1])
      ctx.lineTo(u + b[0], v + b[1])
      ctx.fill()
    }
  }
  on((p) => {
    ctx.strokeStyle = line
    ctx.lineWidth = Math.min(1.6, scale * 9) * px
    p.lots.forEach((path, i) => {
      ctx.globalAlpha = night ? 0.42 : 0.62
      ctx.fillStyle = LOTS[i]
      ctx.fill(path)
      ctx.globalAlpha = 1
      ctx.stroke(path)
    })
  })
  on((p) => {
    ctx.fillStyle = glass
    ctx.fill(p.water)
  })
  // streets keep a width that can be seen, however far out the map is
  const wide = (width: number, walk: boolean) => Math.max(width, (walk ? 0.8 : 2.5) * px)
  on((p) => {
    ctx.strokeStyle = line
    for (const r of p.roads) {
      ctx.lineWidth = wide(r.width, r.walk) + 4 * px
      if (!r.walk) ctx.stroke(r.path)
    }
  })
  on((p) => {
    ctx.strokeStyle = paper
    for (const r of p.roads) {
      ctx.lineWidth = wide(r.width, r.walk)
      ctx.stroke(r.path)
    }
  })
  const way = game.way()
  if (way.length > 1) {
    ctx.beginPath()
    way.forEach((p, i) => (i ? ctx.lineTo(...p) : ctx.moveTo(...p)))
    ctx.strokeStyle = WAY
    ctx.lineWidth = 4 * px
    ctx.stroke()
  }
  ctx.lineWidth = Math.min(2, scale * 8) * px
  ctx.strokeStyle = line
  ctx.fillStyle = paper
  on((p) => {
    ctx.fill(p.houses)
    ctx.stroke(p.houses)
  })
  if (frame.lot) {
    ctx.beginPath()
    frame.lot.forEach((p, i) => (i ? ctx.lineTo(...p) : ctx.moveTo(...p)))
    ctx.closePath()
    ctx.strokeStyle = line
    ctx.lineWidth = 7 * px
    ctx.stroke()
    ctx.strokeStyle = main
    ctx.lineWidth = 3.5 * px
    ctx.stroke()
  }
  const home = game.hood.home()
  ctx.beginPath()
  HOME.plan.site.house.forEach((p, i) => {
    const q = turned(home.x, home.z, home.turn, p)
    if (i) ctx.lineTo(...q)
    else ctx.moveTo(...q)
  })
  ctx.closePath()
  ctx.fillStyle = ink
  ctx.fill()
  const dot = ([u, v]: Point, r: number, color: string) => {
    ctx.beginPath()
    ctx.arc(u, v, r * px, 0, Math.PI * 2)
    ctx.fillStyle = color
    ctx.fill()
    ctx.strokeStyle = paper
    ctx.lineWidth = 1.5 * px
    ctx.stroke()
  }
  if (frame.pins) frame.pins.look(ctx, frame, w, h)
  if (scale > 0.02) for (const s of game.spots()) if (s.kind !== 'mate' && (!frame.pins || s.kind === 'player')) dot([s.x, s.z], s.kind === 'person' ? 2.5 : s.kind === 'car' ? 3.5 : 5, s.kind === 'player' ? up : s.kind === 'mine' ? ink : soft)
  /** Drawn at the edge when the place itself is further out. */
  const held = ([u, v]: Point): Point => {
    const far = Math.hypot(u - x, v - z)
    const most = (Math.min(w, h) / 2 - 9) * px
    return !frame.world && turn && far > most ? [x + ((u - x) / far) * most, z + ((v - z) / far) * most] : [u, v]
  }
  // one's party is there however far off. The large map has them by name
  if (!frame.pins) for (const s of game.spots()) if (s.kind === 'mate') dot(held([s.x, s.z]), 5.5, PARTY)
  if (frame.world) {
    // names on the map, the great ones first, and none over another
    const taken: [number, number, number, number][] = frame.pins?.boxes() ?? []
    const write = (text: string, [u, v]: Point, size: number, bold: boolean, up_ = 0) => {
      const [cos, sin] = [Math.cos(turn), Math.sin(turn)]
      const [p_, q_] = [(u - x) * scale, (v - z) * scale]
      const [a, b] = [p_ * cos - q_ * sin, p_ * sin + q_ * cos]
      ctx.font = `${bold ? 800 : 700} ${size}px ${getComputedStyle(ctx.canvas).fontFamily}`
      const wide_ = ctx.measureText(text).width / 2
      const box: [number, number, number, number] = [a - wide_ - 5, b - size * 0.7 - up_, a + wide_ + 5, b + size * 0.7 - up_]
      if (Math.abs(a) > w / 2 + 60 || Math.abs(b) > h / 2 + 30 || taken.some((t) => box[0] < t[2] && box[2] > t[0] && box[1] < t[3] && box[3] > t[1])) return
      taken.push(box)
      ctx.save()
      ctx.translate(u, v)
      ctx.rotate(-turn)
      ctx.scale(px, px)
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.strokeStyle = 'rgba(255,252,244,0.92)'
      ctx.lineWidth = 5
      ctx.strokeText(text, 0, -up_)
      ctx.fillStyle = '#231c30'
      ctx.fillText(text, 0, -up_)
      ctx.restore()
    }
    const stand = game.hood.stand()
    const spot = (lat: number, lon: number): Point => {
      const [e, s] = stepsAt(stand!, lat, lon)
      return game.hood.scene({ e, s, x: 0, z: 0 })
    }
    if (stand) {
      frame.towns?.(towns)
      if (scale < 0.09) for (const t of [...towns].sort((p, q) => q.size - p.size).slice(0, 60)) write(t.name, spot(t.lat, t.lon), t.size > 240 ? 19 : t.size > 150 ? 16 : 14, t.size > 240)
    }
  }
  const ship = game.ship()
  if (ship) {
    const at = held([ship.x, ship.z])
    if (ship.to) {
      // the way it still has to go
      const to = held(ship.to)
      ctx.beginPath()
      ctx.moveTo(...at)
      ctx.lineTo(...to)
      ctx.setLineDash([7 * px, 6 * px])
      ctx.strokeStyle = SHIP
      ctx.lineWidth = 2.5 * px
      ctx.stroke()
      ctx.setLineDash([])
    }
    // a deck with a dome on it, which stays upright however the map is turned
    if (!frame.pins) {
      ctx.save()
      ctx.translate(...at)
      ctx.rotate(-turn)
      ctx.scale(px * 1.25, px * 1.25)
      saucer(ctx, paper, ink, glass)
      ctx.restore()
    }
  }
  const [pin, target] = [game.pin(), game.target()]
  if (pin && !frame.pins) dot(held(pin), 7, up)
  if (target && !frame.pins) dot(held(target), 7, main)
  if (frame.pins) {
    ctx.save()
    ctx.translate(x, z)
    ctx.rotate(-turn)
    ctx.scale(px, px)
    frame.pins.draw(ctx, frame.over ?? null)
    ctx.restore()
  }
  const me = game.me()
  ctx.save()
  ctx.translate(me.x, me.z)
  ctx.rotate(-me.yaw)
  ctx.scale(px, px)
  ctx.beginPath()
  ctx.moveTo(0, -10)
  ctx.lineTo(7, 8)
  ctx.lineTo(0, 4)
  ctx.lineTo(-7, 8)
  ctx.closePath()
  ctx.fillStyle = main
  ctx.strokeStyle = paper
  ctx.lineWidth = 2
  ctx.stroke()
  ctx.fill()
  ctx.restore()
}
