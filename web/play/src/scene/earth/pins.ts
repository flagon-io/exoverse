/** The dots of the map of the earth on their canvas: what rules/earth/atlas.ts has worked out, at the spot where it is right now. */
import { type Box, boxAt, DOT, HIGH, KINDS, layOut, type Node, type Pin, stepOfScale } from '@/rules/earth/atlas'
import type { Frame } from './map'
import { GLYPHS } from '@/ui/glyphs'

const [INK, PAPER] = ['#231c30', '#fffcf4']
const MIXED = '#ded8f5'
const SIZE = 14
/** How long something takes to come, in milliseconds. */
const COMES = 170
export type Seen<P extends Pin> = { node: Node<P>; /** In pixels from the middle of the picture. */ x: number; y: number }

export function startPins<P extends Pin>() {
  let pins: readonly P[] = []
  let chosen: string | null = null
  let [made, nodes] = ['', [] as Node<P>[]]
  let count = 0
  let seen: Seen<P>[] = []
  let font = ''
  const paths = new Map<string, Path2D>()
  const wides = new Map<string, number>()
  /** Since when each of them is there. */
  let born = new Map<string, number>()
  const path = (d: string) => paths.get(d) ?? paths.set(d, new Path2D(d)).get(d)!
  return {
    /** What there is to show. Only call it when that has changed, since all of it is worked out anew. */
    put(all: readonly P[], pick: string | null) { pins = all; chosen = pick; count++ },
    /** Finds out what is in the picture now. To be called before anything of it is drawn. */
    look(ctx: CanvasRenderingContext2D, { x, z, scale, turn }: Frame, w: number, h: number) {
      const step = stepOfScale(scale)
      const key = `${count} ${step.toPrecision(5)} ${Math.round(turn * 57.3)}`
      if (key !== made) {
        font ||= `800 ${SIZE}px ${getComputedStyle(ctx.canvas).fontFamily}`
        ctx.font = font
        made = key
        nodes = layOut(pins, { scale: step, turn, chosen, wide: (t) => wides.get(t) ?? wides.set(t, ctx.measureText(t).width).get(t)! })
        // what was there already stays as it is, and the rest comes in quietly
        const now = performance.now()
        const next = new Map<string, number>()
        for (const n of nodes) for (const k of [n.id, `${n.id} ${n.side}`]) next.set(k, born.get(k) ?? (born.size ? now : now - COMES))
        born = next
      }
      const [c, s] = [Math.cos(turn) * scale, Math.sin(turn) * scale]
      seen = []
      for (const node of nodes) {
        const [a, b] = [node.lead.at[0] - x, node.lead.at[1] - z]
        const [u, v] = [a * c - b * s, a * s + b * c]
        if (Math.abs(u) < w / 2 + 170 && Math.abs(v) < h / 2 + 40) seen.push({ node, x: u, y: v })
      }
    },
    /** What they cover, so that no name of a town is written over them. */
    boxes: (): Box[] => seen.flatMap(({ node: n, x, y }): Box[] => {
      const r = DOT / 2 + 2
      const dot: Box = [x - r, y - r, x + r, y + r]
      if (!n.side) return [dot]
      const [a, b, c, d] = boxAt(n.side, n.wide)
      return [dot, [x + a, y + b, x + c, y + d]]
    }),
    /** over: the one that is pointed at. The context is in pixels, from the middle of the picture. */
    draw(ctx: CanvasRenderingContext2D, over: string | null) {
      const now = performance.now()
      const come = (key: string) => Math.min(1, (now - (born.get(key) ?? 0)) / COMES)
      ctx.font = font
      ctx.lineJoin = 'round'
      ctx.textBaseline = 'middle'
      for (const { node: n, x, y } of seen) {
        if (!n.side) continue
        const [a, b, c] = boxAt(n.side, n.wide)
        ctx.globalAlpha = come(`${n.id} ${n.side}`)
        ctx.textAlign = n.side === 'right' ? 'left' : n.side === 'left' ? 'right' : 'center'
        const [u, v] = [x + (n.side === 'right' ? a : n.side === 'left' ? c : 0), y + b + HIGH / 2]
        ctx.strokeStyle = PAPER
        ctx.lineWidth = 4.5
        ctx.strokeText(n.name, u, v)
        ctx.fillStyle = INK
        ctx.fillText(n.name, u, v)
      }
      ctx.textAlign = 'center'
      // the dearest on top
      for (let i = seen.length - 1; i >= 0; i--) {
        const { node: n, x, y } = seen[i]
        const { color, glyph } = KINDS[n.lead.kind]
        const picked = n.lead.id === chosen
        const big = (picked ? 1.3 : n.id === over ? 1.18 : 1) * (n.lead.kind === 'unknown' ? 0.8 : 1)
        ctx.globalAlpha = come(n.id)
        ctx.save()
        ctx.translate(x, y)
        ctx.scale(big, big)
        const r = DOT / 2
        ctx.beginPath()
        ctx.arc(0, 0, r, 0, 7)
        ctx.fillStyle = PAPER
        ctx.fill()
        ctx.beginPath()
        ctx.arc(0, 0, r - 1.6, 0, 7)
        // a number stands for one kind of place, or for all sorts
        ctx.fillStyle = n.mixed ? MIXED : color
        ctx.fill()
        ctx.lineWidth = 1.8
        ctx.strokeStyle = INK
        ctx.stroke()
        ctx.fillStyle = INK
        if (n.crowd) {
          ctx.font = font.replace(`${SIZE}px`, n.pins.length > 99 ? '10.500px' : '13px')
          ctx.fillText(String(n.pins.length), 0, 0.7)
        } else {
          ctx.save()
          ctx.scale(0.62, 0.62)
          ctx.translate(-12, -12)
          ctx.fill(path(GLYPHS[glyph]), 'evenodd')
          ctx.restore()
          if (n.pins.length > 1) {
            // how many more there are right next to it
            ctx.beginPath()
            ctx.arc(r - 1, 1 - r, 7.5, 0, 7)
            ctx.fillStyle = INK
            ctx.fill()
            ctx.font = font.replace(`${SIZE}px`, n.pins.length > 100 ? '8px' : '10px')
            ctx.fillStyle = PAPER
            ctx.fillText(`+${n.pins.length - 1}`, r - 1, 1.5 - r)
          }
        }
        ctx.restore()
        ctx.font = font
      }
      ctx.globalAlpha = 1
    },
    /** What is at a spot of the picture: a dot, or the name of one. slack: how far beside it still counts. */
    hit(u: number, v: number, slack = 4): Seen<P> | null {
      let [best, least] = [null as Seen<P> | null, DOT / 2 + slack]
      for (const o of seen) { const far = Math.hypot(o.x - u, o.y - v); if (far < least) [best, least] = [o, far] }
      return best ?? seen.find(({ node: n, x, y }) => { if (!n.side) return false; const [a, b, c, d] = boxAt(n.side, n.wide); return u > x + a && u < x + c && v > y + b && v < y + d }) ?? null
    },
    /** One of them, wherever it is now. */
    of: (id: string) => seen.find((o) => o.node.id === id) ?? null,
    seen: () => seen,
  }
}
export type Pins<P extends Pin = Pin> = ReturnType<typeof startPins<P>>
