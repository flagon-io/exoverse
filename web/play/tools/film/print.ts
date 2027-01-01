/**
 * How a picture of a comic is printed: a bold line around whoever matters, stronger blacks, and dots in the shade that grow with the dark.
 * The dots are worked out once for each picture and stay where they are, so nothing shimmers while it moves. None lie on whoever matters.
 */
import * as T from 'three'
import type { Shot, Studio } from './studio'

export type Printed = Shot & { /** Whoever matters in it. */ who?: T.Object3D[]; /** What also comes by itself, with nothing behind it, as <name>-out: it reaches over the edge of its panel. */ out?: T.Object3D[]; /** Light and dark that is put over all of it. */ paint?: (p: OffscreenCanvasRenderingContext2D, w: number, h: number) => void; /** Somebody has rubbed it out: how much of the pencil is gone, from 0 to 1. */ rubbed?: number }
type Page = OffscreenCanvas
const sheet = (w: number, h: number) => { const c = new OffscreenCanvas(w, h); const p = c.getContext('2d')!; p.imageSmoothingQuality = 'high'; return { c, p } }

/** What the comics are printed on. */
const PAPER = '#f6ebcf'
const HIDES = new T.MeshBasicMaterial({ colorWrite: false, side: T.DoubleSide })
/** Only some of a scene, as it was drawn, and a bold line around it. */
function alone(own: Studio, s: Printed, some: T.Object3D[], drawn: Page, bold: number, whole = false) {
  const { width: w, height: h } = drawn
  const [mask, line, out] = [sheet(w, h), sheet(w, h), sheet(w, h)]
  const keep = new Set<T.Object3D>()
  for (const o of some) { o.traverse((x) => keep.add(x)); o.traverseAncestors((x) => keep.add(x)) }
  const hidden: T.Object3D[] = []
  const front: [T.Mesh, T.Material | T.Material[]][] = []
  // whatever stands in front of them hides them, unless they come out of their panel
  if (!whole) s.scene.traverseVisible((o) => { if (o instanceof T.Mesh && !keep.has(o) && !(o.material as T.Material).transparent && !o.geometry.getAttribute('who')) front.push([o, o.material]) })
  for (const [o] of front) { o.material = HIDES; o.renderOrder -= 1000 }
  for (const [o] of front) for (let x: T.Object3D | null = o; x; x = x.parent) keep.add(x)
  s.scene.traverse((o) => { if (!keep.has(o) && !(o instanceof T.Light) && ((o as T.Mesh).isMesh || (o as T.Line).isLine || (o as T.Points).isPoints || (o as T.Sprite).isSprite) && o.visible) { o.visible = false; hidden.push(o) } })
  // a line goes around whoever is in the glass, and one still sees through it
  for (const o of some) o.traverse((x) => { if (x instanceof T.Mesh && x.visible && (x.material as T.Material).transparent) { x.visible = false; hidden.push(x) } })
  const behind = s.scene.background
  s.scene.background = null
  own.renderer.setClearColor(0x000000, 0)
  own.renderer.render(s.scene, s.camera)
  s.scene.background = behind
  for (const o of hidden) o.visible = true
  for (const [o, material] of front) { o.material = material; o.renderOrder += 1000 }
  mask.p.drawImage(own.canvas, 0, 0, w, h)
  for (let i = 0; i < 28; i++) { const a = (i / 28) * Math.PI * 2; line.p.drawImage(mask.c, Math.cos(a) * bold, Math.sin(a) * bold) }
  line.p.globalCompositeOperation = 'source-in'
  line.p.fillStyle = '#120d20'
  line.p.fillRect(0, 0, w, h)
  out.p.drawImage(drawn, 0, 0)
  out.p.globalCompositeOperation = 'destination-in'
  out.p.drawImage(mask.c, 0, 0)
  out.p.globalCompositeOperation = 'destination-over'
  out.p.drawImage(line.c, 0, 0)
  return out.c
}
/** share: how much of a page the picture goes across, so that dots are as large on every one of them. */
function shade(from: Page, share: number) {
  const { width: w, height: h } = from
  const step = w / (share * 185)
  const [sw, sh] = [Math.ceil(w / 10), Math.ceil(h / 10)]
  const small = sheet(sw, sh)
  small.p.filter = 'blur(1px)'
  small.p.drawImage(from, 0, 0, sw, sh)
  const d = small.p.getImageData(0, 0, sw, sh).data
  const f = sheet(w, h)
  f.p.drawImage(from, 0, 0)
  const fine = f.p.getImageData(0, 0, w, h).data
  const bright = (a: Uint8ClampedArray, k: number) => (a[k] * 0.3 + a[k + 1] * 0.59 + a[k + 2] * 0.11) / 255
  const { c, p } = sheet(w, h)
  p.fillStyle = '#1a0f3c'
  const many = Math.ceil((w + h) / step)
  for (let i = -many; i < many; i++) for (let j = 0; j < many * 2; j++) {
    const [x, y] = [(i + j) * step * 0.7071, (j - i) * step * 0.7071]
    if (x < 0 || y < 0 || x > w || y > h) continue
    const k = (Math.min(sh - 1, Math.floor(y / 10)) * sw + Math.min(sw - 1, Math.floor(x / 10))) * 4
    // none reaches out of the shade into a lit window
    let light = bright(d, k)
    for (const [a, b] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) light = Math.max(light, bright(fine, (Math.min(h - 1, Math.max(0, Math.round(y + b * step * 0.45))) * w + Math.min(w - 1, Math.max(0, Math.round(x + a * step * 0.45)))) * 4))
    const r = step * 0.5 * Math.min(1, Math.max(0, (0.58 - light) / 0.4))
    if (r < step * 0.1) continue
    p.beginPath()
    p.arc(x, y, r, 0, 7)
    p.fill()
  }
  return c
}
/** The drawing as it was before there was any color, and then somebody went over it with an eraser. */
function rub(from: Page, share: number, much: number) {
  const { width: w, height: h } = from
  const unit = w / (share * 160)
  const f = sheet(w, h)
  f.p.filter = `blur(${unit * 0.12}px)`
  f.p.drawImage(from, 0, 0)
  const d = f.p.getImageData(0, 0, w, h).data
  const light = (x: number, y: number) => { const k = (Math.min(h - 1, Math.max(0, y)) * w + Math.min(w - 1, Math.max(0, x))) * 4; return d[k] * 0.3 + d[k + 1] * 0.59 + d[k + 2] * 0.11 + d[k] * 0.12 - d[k + 2] * 0.12 }
  const far = Math.max(1, Math.round(unit * 0.16))
  const lines = sheet(w, h)
  const all = lines.p.createImageData(w, h)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const edge = Math.hypot(light(x + far, y) - light(x - far, y), light(x, y + far) - light(x, y - far))
    const k = (y * w + x) * 4
    all.data[k] = 74; all.data[k + 1] = 66; all.data[k + 2] = 88
    // a pencil has a grain
    all.data[k + 3] = Math.min(1, Math.max(0, (edge - 16) / 70)) * 255 * (0.72 + 0.28 * Math.abs(Math.sin(x * 12.9898 + y * 78.233)))
  }
  lines.p.putImageData(all, 0, 0)
  // back and forth over all of it, and harder in some places than in others
  const chance = (i: number) => { const v = Math.sin(i * 91.7 + w * 0.13 + h * 0.31) * 43758.5; return v - Math.floor(v) }
  lines.p.globalCompositeOperation = 'destination-out'
  lines.p.lineCap = 'round'
  lines.p.lineJoin = 'round'
  for (let n = 0; n < 12; n++) {
    const [cx, cy, wide, high] = [w * (0.08 + chance(n) * 0.84), h * (0.12 + chance(n + 40) * 0.76), unit * (7 + chance(n + 80) * 8), unit * (5 + chance(n + 120) * 6)]
    lines.p.globalAlpha = Math.min(1, much * (0.8 + chance(n + 160) * 0.6))
    lines.p.lineWidth = unit * 1.7
    lines.p.beginPath()
    for (let i = 0; i <= 9; i++) lines.p.lineTo(cx + (i % 2 ? 1 : -1) * wide * (0.8 + chance(n * 11 + i) * 0.3) + (i - 4.5) * unit * 0.4, cy + ((i - 4.5) / 4.5) * high)
    lines.p.stroke()
  }
  const { c, p } = sheet(w, h)
  p.fillStyle = PAPER
  p.fillRect(0, 0, w, h)
  // what the eraser has smeared
  p.filter = `blur(${unit * 0.9}px)`
  p.globalAlpha = 0.3
  p.drawImage(lines.c, 0, 0)
  p.filter = 'none'
  p.globalAlpha = 1 - much * 0.4
  p.drawImage(lines.c, 0, 0)
  // and what comes off it
  p.globalAlpha = 0.6
  p.strokeStyle = '#8d8494'
  p.lineCap = 'round'
  for (let i = 0; i < 16; i++) {
    const [x, y, a, long] = [w * chance(i + 200), h * (0.7 + chance(i + 240) * 0.27), chance(i + 280) * 6.3, unit * (0.35 + chance(i + 320) * 0.6)]
    p.lineWidth = unit * 0.2
    p.beginPath()
    p.moveTo(x, y)
    p.quadraticCurveTo(x + Math.cos(a) * long, y + Math.sin(a) * long, x + Math.cos(a + 0.8) * long * 1.5, y + Math.sin(a + 0.8) * long)
    p.stroke()
  }
  p.globalAlpha = 1
  return c
}
/** size: of what comes out of it. dots: false leaves them out. */
export function press(own: Studio, s: Printed, size: [number, number], share: number, dots = true) {
  const bold = Math.max(3, (size[0] / share) * 0.0021)
  let lies: Page | null = null
  const draw = (at: number, step: number) => {
    own.draw(s, at, step)
    const { c, p } = sheet(...size)
    p.filter = 'contrast(1.1) saturate(1.14)'
    p.drawImage(own.canvas, 0, 0, ...size)
    p.filter = 'none'
    s.paint?.(p, ...size)
    return { c, p }
  }
  return {
    frame(at: number, step: number) {
      const { c, p } = draw(at, step)
      if (s.rubbed) return rub(c, share, s.rubbed)
      const who = s.who?.length ? alone(own, s, s.who, c, bold) : null
      if (dots) {
        lies ??= shade(c, share)
        p.globalCompositeOperation = 'multiply'
        p.globalAlpha = 0.34
        p.drawImage(lies, 0, 0)
        p.globalCompositeOperation = 'source-over'
        p.globalAlpha = 1
      }
      if (who) p.drawImage(who, 0, 0)
      return c
    },
    out: () => (s.out?.length ? alone(own, s, s.out, draw(0, 0).c, bold, true) : null),
  }
}
