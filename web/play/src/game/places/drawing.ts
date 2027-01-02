/** Lines drawn by hand, crumb by crumb: the clouds over the Lost and Found, and what else somebody has drawn there so that it looks less like a warehouse. */
import * as T from 'three'
import { dice } from '@/rules/base/rough'
import type { Point } from '@/rules/home/plan'
import { still } from '@/scene/earth/land'

/** Lines on something, dab by dab, as a dry crayon leaves them. They can be drawn a bit at a time. */
function strokes(p: CanvasRenderingContext2D, lines: Point[][], wide: number, color = '#f6f3ea', seed = 5) {
  const roll = dice(seed)
  const dabs: [x: number, y: number, r: number, much: number, way: number][] = []
  for (const line of lines) for (let i = 1; i < line.length; i++) {
    const [[a, b], [c, d]] = [line[i - 1], line[i]]
    const long = Math.hypot(c - a, d - b)
    for (let k = 0; k < long; k += wide * 0.055) {
      // it skips where the wall is rough
      if (Math.sin(k * 0.9 / wide + i * 5) + Math.sin(k * 2.3 / wide) > 1.5 - roll() * 0.4) continue
      const far = Math.sqrt(roll()) * wide * 0.56
      const way = roll() * 6.283
      const [u, v] = [Math.cos(way) * far, Math.sin(way) * far]
      dabs.push([a + ((c - a) * k) / long + u, b + ((d - b) * k) / long + v, wide * (0.06 + roll() * roll() * 0.22), 0.45 + roll() * 0.55, roll() * 6.283])
    }
  }
  let done = 0
  return {
    /** Up to there, from 0 to 1. Says whether there was anything new. */
    to(k: number) {
      const end = Math.min(dabs.length, Math.floor(k * dabs.length))
      if (end <= done) return false
      p.fillStyle = color
      for (; done < end; done++) {
        // a crumb with uneven corners
        const [x, y, r, much, way] = dabs[done]
        p.globalAlpha = much
        p.beginPath()
        for (let i = 0; i < 5; i++) { const l = r * (0.75 + 0.45 * Math.sin(way * 3 + i * 2.4)); p.lineTo(x + Math.cos(way + i * 1.257) * l * 1.35, y + Math.sin(way + i * 1.257) * l) }
        p.fill()
      }
      p.globalAlpha = 1
      return true
    },
    /** Where the hand is right now. */
    tip: (): Point => { const d = dabs[Math.max(0, Math.min(dabs.length, done) - 1)]; return d ? [d[0], d[1]] : [0, 0] },
  }
}
/** Something round, or a part of it. */
export const curl = (x: number, y: number, r: number, from = 0, to = Math.PI * 2, end = r): Point[] => Array.from({ length: 41 }, (_, i) => { const [k, a] = [i / 40, from + ((to - from) * i) / 40]; const l = r + (end - r) * k; return [x + Math.cos(a) * l, y + Math.sin(a) * l] })
/** A picture drawn by hand, as wide and high as said, that hangs in the air. */
export function drawing(wide: number, high: number, dots: number, lines: Point[][], thick: number, color?: string, seed?: number) {
  const c = document.createElement('canvas')
  ;[c.width, c.height] = [Math.round(dots), Math.round((dots * high) / wide)]
  const drawn = strokes(c.getContext('2d')!, lines, thick, color, seed)
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  const m = still(new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }))
  const mesh = new T.Mesh(new T.PlaneGeometry(wide, high), m)
  // whoever clears away a scene lets go of the material, and the picture goes with it
  m.addEventListener('dispose', () => map.dispose())
  return { mesh, material: m, ...drawn, to(k: number) { if (drawn.to(k)) map.needsUpdate = true } }
}
