/** What a cartoonist adds by hand: puffs of dust, stars where things hit, the words they make, and the marks tires leave. */
import * as T from 'three'
import type { Point } from '@/rules/home/plan'
import { mix, type Theme, WORLD } from '@/engine/paint/solid'
import { OUTSIDE } from '@/engine/paint/tints'

const PUFFS = 90
const MARKS = 700 // pieces of tire mark, the oldest of which give way
type Puff = { o: T.Sprite; x: number; y: number; z: number; vx: number; vy: number; vz: number; age: number; life: number; size: number; star: boolean }

/** A drawing of a puff or a star, on a page of its own. */
function drawing(fill: string, ink: string, path: (c: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 128
  const c = canvas.getContext('2d')!
  c.translate(64, 64)
  c.lineJoin = c.lineCap = 'round'
  c.beginPath()
  path(c)
  c.lineWidth = 6
  c.strokeStyle = ink
  c.stroke()
  c.fillStyle = fill
  c.fill()
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  return new T.SpriteMaterial({ map, alphaTest: 0.4, transparent: false })
}
const cloud = (seed: number) => (c: CanvasRenderingContext2D) => {
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + seed
    const r = 19 + ((i * 7 + seed * 5) % 3) * 4
    c.moveTo(Math.cos(a) * 26 + r, Math.sin(a) * 24)
    c.arc(Math.cos(a) * 26, Math.sin(a) * 24, r, 0, Math.PI * 2)
  }
}
const star = (c: CanvasRenderingContext2D) => {
  for (let i = 0; i < 16; i++) {
    const [a, r] = [(i / 16) * Math.PI * 2, i % 2 ? 24 : 46 + (i % 3) * 5]
    c.lineTo(Math.cos(a) * r, Math.sin(a) * r)
  }
  c.closePath()
}

const WORDS = { crash: ['KRONCH!', 'SKRANG!', 'BADOOM!'], bump: ['BONK!', 'DUNT!', 'CLONK!'], land: ['WHUMP!', 'FLOMP!', 'KA-DUNK!'], knock: ['PTANG!', 'CLATTER!', 'TOK!'] }
const FILLS = ['#ff785c', '#ffd16b', '#35b3a8']
/** A word in big letters on a burst, the way a comic book makes noise. */
function lettering(word: string, fill: string) {
  const canvas = document.createElement('canvas')
  ;[canvas.width, canvas.height] = [512, 320]
  const c = canvas.getContext('2d')!
  c.translate(256, 160)
  c.lineJoin = 'round'
  const burst = (k: number) => {
    c.beginPath()
    for (let i = 0; i < 30; i++) {
      const [a, r] = [(i / 30) * Math.PI * 2, (i % 2 ? 0.7 : 0.9 + ((i * 7) % 5) * 0.022) * k]
      c.lineTo(Math.cos(a) * 246 * r, Math.sin(a) * 150 * r)
    }
    c.closePath()
  }
  const ink = '#1d1526'
  burst(1)
  c.fillStyle = '#fffaf0'
  c.fill()
  c.lineWidth = 9
  c.strokeStyle = ink
  c.stroke()
  burst(0.84)
  c.save()
  c.clip()
  c.fillStyle = fill
  c.globalAlpha = 0.55
  for (let y = -150; y < 150; y += 15) for (let x = -250; x < 250; x += 15) {
    c.beginPath()
    c.arc(x + (Math.round(y / 15) % 2 ? 7.5 : 0), y, 2 + 5 * Math.hypot(x / 250, y / 150), 0, Math.PI * 2)
    c.fill()
  }
  c.restore()
  c.rotate(-0.09)
  c.transform(1, 0, -0.16, 1, 0, 0)
  const family = getComputedStyle(document.body).fontFamily
  let size = 120
  do c.font = `900 ${(size -= 4)}px ${family}`
  while (c.measureText(word).width > 372)
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.lineWidth = 22
  c.strokeText(word, 5, 7)
  c.strokeText(word, 0, 0)
  c.fillStyle = fill
  c.fillText(word, 0, 0)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  return new T.SpriteMaterial({ map, alphaTest: 0.4, transparent: false, fog: false, depthFunc: T.AlwaysDepth })
}

export function startEffects(scene: T.Object3D, theme: Theme) {
  const p = WORLD[theme]
  const [paper, ink] = [new T.Color(p.paper), new T.Color(p.ink)]
  const css = (c: T.Color) => `#${c.getHexString()}`
  const puffs = [1, 2.4, 4].map((k) => drawing(css(mix(new T.Color('#ffffff'), ink, theme === 'dark' ? 0.4 : 0.04)), css(mix(paper, ink, 0.75)), cloud(k)))
  const stars = [drawing(theme === 'dark' ? '#e8c25a' : '#ffd75e', css(ink), star), drawing(theme === 'dark' ? '#f0e6cf' : '#ffffff', css(ink), star)]
  const root = new T.Group()
  scene.add(root)
  const all: Puff[] = []
  let next = 0
  // drawn when it is first heard
  const letters = new Map<string, T.SpriteMaterial>()
  const loud = { o: new T.Sprite(), age: 1, size: 1, last: -9 }
  loud.o.visible = false
  loud.o.renderOrder = 40
  let clock = 0
  const add = (star: boolean, x: number, y: number, z: number, vx: number, vy: number, vz: number, size: number, life: number) => {
    let q = all[next % PUFFS]
    if (!q) all.push((q = { o: new T.Sprite() } as Puff))
    next++
    q.o.material = star ? stars[next % 2] : puffs[next % 3]
    Object.assign(q, { x, y, z, vx, vy, vz, size, life, star, age: 0 })
    root.add(q.o)
  }

  // ---------- tire marks ----------
  const corners = new T.BufferAttribute(new Float32Array(MARKS * 12), 3)
  corners.setUsage(T.DynamicDrawUsage)
  const g = new T.BufferGeometry().setAttribute('position', corners)
  g.setIndex(Array.from({ length: MARKS }, (_, i) => [0, 1, 2, 2, 1, 3].map((k) => i * 4 + k)).flat())
  const rubber = new T.MeshBasicMaterial({ color: mix(new T.Color(OUTSIDE.light.road), ink, 0.5), side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -30, depthWrite: false })
  const marks = new T.Mesh(g, rubber)
  marks.frustumCulled = false
  marks.renderOrder = -16
  root.add(marks)
  let mark = 0
  /** Where each wheel left off. */
  let ends: [Point, Point][] = []

  return {
    /** Dust thrown up around a spot, the harder the more of it. */
    dust(x: number, y: number, z: number, force: number, vx = 0, vz = 0) {
      const n = Math.min(12, 2 + Math.round(force * 5))
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + Math.random()
        const v = 2 + force * 5 * Math.random()
        add(false, x + Math.cos(a) * 0.8, y + 0.4, z + Math.sin(a) * 0.8, Math.cos(a) * v + vx, 1 + Math.random() * 2, Math.sin(a) * v + vz, 0.7 + force * (0.6 + Math.random()), 0.45 + Math.random() * 0.4)
      }
    },
    /** One puff, out of an exhaust or from under a shoe. */
    puff(x: number, y: number, z: number, size: number, vx = 0, vy = 1.5, vz = 0) {
      add(false, x, y, z, vx + Math.random() - 0.5, vy, vz + Math.random() - 0.5, size * (0.7 + Math.random() * 0.6), 0.4 + Math.random() * 0.35)
    },
    /** Stars, where something hit something. */
    pow(x: number, y: number, z: number, force: number) {
      const n = Math.min(9, 2 + Math.round(force * 4))
      add(true, x, y, z, 0, 0, 0, 2 + force * 2.4, 0.26)
      for (let i = 1; i < n; i++) {
        const a = Math.random() * Math.PI * 2
        add(true, x, y, z, Math.cos(a) * (5 + force * 9), 4 + Math.random() * 7, Math.sin(a) * (5 + force * 9), 0.5 + Math.random() * 0.7, 0.4 + Math.random() * 0.3)
      }
    },
    /** The noise it makes, in letters; one at a time, and not all the time. */
    word(kind: keyof typeof WORDS, x: number, y: number, z: number, size: number) {
      if (clock - loud.last < 1.2) return
      loud.last = clock
      const i = Math.floor(Math.random() * 3)
      const word = WORDS[kind][i]
      let m = letters.get(word)
      if (!m) letters.set(word, (m = lettering(word, FILLS[(i + kind.length) % 3])))
      Object.assign(loud, { age: 0, size: size * 6 })
      loud.o.material = m
      loud.o.position.set(x, y, z)
      if (!loud.o.parent) root.add(loud.o)
    },
    /** Draws on from where the wheels were; nothing lets them off the road. */
    skid(wheels: Point[] | null, wide = 0.75) {
      if (!wheels) return void (ends = [])
      const from = ends
      ends = wheels.map(([x, z], i) => {
        const last = from[i]
        const middle: Point = last ? [(last[0][0] + last[1][0]) / 2, (last[0][1] + last[1][1]) / 2] : [x, z]
        const [dx, dz] = [x - middle[0], z - middle[1]]
        const l = Math.hypot(dx, dz)
        if (last && l < 0.7) return last
        const [ux, uz] = l ? [(-dz / l) * wide * 0.5, (dx / l) * wide * 0.5] : [0, 0]
        const now: [Point, Point] = [[x + ux, z + uz], [x - ux, z - uz]]
        if (last && l < 14) {
          const k = (mark++ % MARKS) * 4
          ;[last[0], last[1], now[0], now[1]].forEach(([a, b], j) => corners.setXYZ(k + j, a, 0.06, b))
          corners.needsUpdate = true
        }
        return now
      })
    },
    tick(seconds: number) {
      clock += seconds
      loud.age += seconds
      if ((loud.o.visible = loud.age < 0.75)) {
        const k = loud.age / 0.75
        const size = loud.size * (k < 0.16 ? 0.3 + k * 5.6 : k < 0.3 ? 1.2 - (k - 0.16) * 1.4 : k < 0.85 ? 1 : 1 - (k - 0.85) * 6)
        loud.o.scale.set(size * 1.6, size, 1)
        loud.o.position.y += seconds * 1.6
      }
      for (const q of all) {
        if (q.age >= q.life) continue
        q.age += seconds
        const k = q.age / q.life
        q.o.visible = k < 1
        if (k >= 1) continue
        const drag = Math.exp(-(q.star ? 1.5 : 4) * seconds)
        q.vx *= drag
        q.vz *= drag
        if (q.star) q.vy -= 26 * seconds
        q.x += q.vx * seconds
        q.y = Math.max(0.2, q.y + (q.star && q.life < 0.3 ? 0 : q.vy) * seconds)
        q.z += q.vz * seconds
        q.o.position.set(q.x, q.y, q.z)
        // it pops up, swells and is gone; nothing in a drawing fades
        const size = q.size * (k < 0.25 ? 0.4 + k * 3.2 : k < 0.55 ? 1.2 : 1.2 * (1 - (k - 0.55) / 0.45))
        q.o.scale.set(size, size, 1)
      }
    },
    shift([x, z]: Point) {
      for (const q of all) {
        q.x -= x
        q.z -= z
      }
      loud.o.position.x -= x
      loud.o.position.z -= z
      for (let i = 0; i < corners.count; i++) corners.setXYZ(i, corners.getX(i) - x, corners.getY(i), corners.getZ(i) - z)
      corners.needsUpdate = true
      ends = []
    },
    dispose() {
      root.removeFromParent()
      g.dispose()
      rubber.dispose()
      for (const m of [...puffs, ...stars, ...letters.values()]) {
        m.map?.dispose()
        m.dispose()
      }
    },
  }
}
