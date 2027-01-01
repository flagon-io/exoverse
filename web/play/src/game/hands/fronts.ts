/**
 * Doors of fridges and dishwashers that really open. The furniture of a room is one mesh, so the door that swings is drawn again over the
 * one that is part of it, and between the two comes what is inside.
 */
import * as T from 'three'
import type { Solid } from '@/engine/paint/solid'
import { fabric } from '@/engine/paint/tints'
import { type Part, parts } from '@/rules/home/furniture'
import type { Thing } from './using'

type Draw = (name: string, draw: (s: Solid, tone: (k: number) => T.Color) => void) => T.Group
type Span = [number, number]
export const hasFront = (kind: string) => kind === 'fridge' || kind === 'dishwasher'

const box = (x: Span, y: Span, z: Span, tone: string): Part => ({ form: 'box', x, y, z, tone: tone as Part['tone'] })
const ball = (x: number, y: number, z: Span, w: number, h: number, tone: string): Part => ({ form: 'ball', x: [x - w / 2, x + w / 2], y: [y, y + h], z, tone: tone as Part['tone'] })
const [OUT, FILL] = [0.33, 0.17] // feet: the door in front of everything inside, and that in front of every handle

/** Cold light, four shelves, and what a family keeps on them. */
function chilled([x0, x1]: Span, [y0, y1]: Span): Part[] {
  const [wide, high] = [x1 - x0, y1 - y0]
  const out: Part[] = [box([x0, x1], [y0, y1], [0, 0.02], '#dff3f6'), ...([[[x0, x0 + 0.07], [y0, y1]], [[x1 - 0.07, x1], [y0, y1]], [[x0, x1], [y0, y0 + 0.07]], [[x0, x1], [y1 - 0.07, y1]]] as [Span, Span][]).map(([x, y]) => box(x, y, [-FILL, 0.13], '#f7fbfb'))]
  const rows = Math.max(2, Math.round(high / 0.85))
  const at = (k: number) => x0 + 0.1 + (wide - 0.2) * k
  for (let i = 0; i < rows; i++) {
    const y = y0 + 0.07 + ((high - 0.14) * i) / rows
    const room = (high - 0.14) / rows - 0.1
    if (i) out.push(box([x0 + 0.07, x1 - 0.07], [y - 0.04, y], [0, 0.13], '#a9cdd6'))
    const put = (k: number, w: number, h: number, tone: string) => out.push(box([at(k) - w / 2, at(k) + w / 2], [y, y + Math.min(h, room)], [0.02, 0.11], tone))
    if (i === 0) { for (const k of [0.27, 0.73]) { put(k, wide * 0.4, 0.55, '#c3e2ea'); for (const u of [-0.16, 0, 0.16]) out.push(ball(at(k) + u * wide, y + 0.08, [0.08, 0.125], 0.24, 0.24, k < 0.5 ? '#7fb24e' : '#e0703c')) } }
    else if (i % 3 === 1) { put(0.12, 0.3, 0.62, '#fdfdf8'); put(0.12, 0.3, 0.2, '#4f86c9'); put(0.28, 0.24, 0.55, '#f2a93a'); put(0.58, 0.72, 0.24, '#d8b27a'); put(0.9, 0.2, 0.4, '#c9543c') }
    else if (i % 3 === 2) { put(0.2, 0.7, 0.16, '#f4c54f'); put(0.5, 0.3, 0.34, '#8fbf6a'); put(0.68, 0.22, 0.42, '#b5496a'); put(0.86, 0.34, 0.28, '#cfd6da') }
    else { put(0.15, 0.24, 0.36, '#5f8f4a'); put(0.3, 0.24, 0.36, '#e9dcb8'); put(0.66, 0.9, 0.2, '#b9c2c8') }
  }
  return out
}
/** Two racks: glasses above, plates below. */
function racked([x0, x1]: Span, [y0, y1]: Span): Part[] {
  const [wide, mid] = [x1 - x0, y0 + (y1 - y0) * 0.56]
  const rod = (y: number) => box([x0 + 0.08, x1 - 0.08], [y, y + 0.035], [0.02, 0.13], '#eef2f4')
  const n = Math.max(3, Math.round(wide / 0.3))
  return [
    box([x0, x1], [y0, y1], [-FILL, 0.02], '#7f8b92'), rod(y0 + 0.12), rod(y0 + 0.5), rod(mid), rod(mid + 0.3),
    ...Array.from({ length: n }, (_, i) => ball(x0 + (wide * (i + 0.5)) / n, y0 + 0.17, [0.04, 0.1], 0.5, 0.62, i % 3 === 1 ? '#8cc4d2' : '#fdfbf4')),
    ...Array.from({ length: n }, (_, i): Part => ({ ...box([x0 + (wide * (i + 0.5)) / n - 0.09, x0 + (wide * (i + 0.5)) / n + 0.09], [mid + 0.05, mid + 0.42], [0.03, 0.11], i % 2 ? '#bfe3ee' : '#f0b94a') })),
  ]
}

export function buildFront(t: Thing, thing: Draw): { root: T.Group; open: (k: number) => void } {
  const { kind, w, h, d } = t
  const all = parts(kind, w, h, d, t.look, undefined, t.as)
  const name = `front ${kind} ${w} ${h} ${d} ${t.look ?? 0}`
  const z = d / 2
  const root = new T.Group()
  /** Parts, with the spot at [x, y] as the middle of what is drawn. */
  const draw = (what: string, list: Part[], x = 0, y = 0, from = 0) => thing(`${name} ${what}`, (s, tone) => {
    for (const p of list) if (p.tone !== 'none') s.part({ ...p, z: [p.z[0] - from, p.z[1] - from], ...(p.form === 'side' && { side: p.side?.map(([a, b]) => [a - from, b]) }) } as Part, -x, -y, 0, 0, fabric('light', '', p.tone, (k) => (typeof k === 'number' ? tone(k) : new T.Color('#22252b'))))
  })
  const upright = kind === 'fridge'
  const [low, high]: Span = upright ? (t.look ? [0.34, h * 0.68 - 0.05] : [2.38, h - 0.04]) : [0.36, h - 0.04]
  const inside = draw('inside', upright ? chilled([-w / 2 + 0.05, w / 2 - 0.05], [low, high]) : racked([-w / 2 + 0.06, w / 2 - 0.06], [low, high]))
  root.add(inside)
  const mine = all.filter((p) => p.z[1] > z - 0.02 && (p.y[0] + p.y[1]) / 2 > low && (p.y[0] + p.y[1]) / 2 < high + 0.04 && p.y[0] > low - 0.3)
    // what reaches all the way back is only as thick as a door here
    .map((p): Part => (p.form === 'box' && p.z[0] < z - 0.22 ? { ...p, z: [Math.max(p.z[0], z - 0.14), p.z[1]] } : p))
  const middle = (p: Part) => (p.x[0] + p.x[1]) / 2
  const leaves = (upright ? (t.look ? [{ x: w / 2, turn: 1, list: mine }] : [-1, 1].map((side) => ({ x: (side * w) / 2, turn: side, list: mine.filter((p) => middle(p) * side > 0) }))) : [{ x: 0, turn: 0, list: mine }])
    .map(({ x, turn, list }, i) => { const o = draw(`leaf ${i}`, list, x, turn ? 0 : low, z); root.add(o); return { o, x, turn } })
  return { root, open(k) {
    root.visible = k > 0
    const e = k * k * (3 - 2 * k)
    const out = OUT * Math.min(1, k * 7)
    inside.position.z = z - 0.16 + out
    for (const { o, x, turn } of leaves) {
      o.position.set(x, turn ? 0 : low, z + out)
      if (turn) o.rotation.y = turn * e * 1.95
      else o.rotation.x = e * 1.45
    }
  } }
}
