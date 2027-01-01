/** Everything that a surface can be made of, on a wall, around a corner, a tower and a slope, near and far: to look at, and not for the site. */
import * as T from 'three'
import { rect } from '@/rules/home/house'
import { still } from '@/scene/earth/land'
import { type Finish, FINISHES, made } from '@/engine/paint/finishes'
import { drawCapitol } from '@/scene/earth/capitols'
import { drawLandmark } from '@/scene/earth/landmarks'
import { drawTile } from '@/scene/earth/sketch'
import { meshOf, pen, Solid } from '@/engine/paint/solid'
import type { WorldTile } from '@/rules/base/answers'
import type { Building as House } from '@/rules/earth/capitals'
import type { Mark } from '@/rules/earth/landmarks'
import type { Building } from '@/rules/earth/tile'
import { ease, lens, type Shot, type Studio, type V } from './stage'

const COLORS: Record<Finish, string> = {
  brick: '#b5694c', ashlar: '#a8937c', rubble: '#9a9188', cobbles: '#8d8a92', planks: '#a96a42', clapboard: '#b4d0dc', shingles: '#6d5a5a', scales: '#5b6f8f', tiles: '#c4643c', plaster: '#f0dcb4', checker: '#efe4d0', hex: '#e4eceb',
  plates: '#8b98a5', corrugated: '#9fb0b4', bark: '#7d5a40', thatch: '#c9a35a', strata: '#d28a58', tile: '#a9d4cf', concrete: '#b7b2a8', wood: '#8a5636', paper: '#cfe0d8',
}
/** worn: how old all of it is. */
export const swatches = ({ scene, sky }: { scene: T.Scene; sky: { tick: (p: T.Vector3, s: number) => void } }, worn: 0 | 1 | 2 | 3, only?: Finish) => async (): Promise<Shot> => {
  const s = new Solid()
  const all = (Object.keys(FINISHES) as Finish[])
  const at = (i: number) => [(i % 5) * 17 - 34, Math.floor(i / 5) * -26] as const
  all.forEach((name, i) => {
    const [x, z] = at(i)
    const c = made(name, COLORS[name], { wear: worn, moss: worn > 1 && i % 2 === 0 })
    s.prism(rect(x - 5, z, 8, 5), 0, 8, c)
    s.add(new T.CylinderGeometry(1.7, 1.9, 9, 18).translate(x + 5.6, 4.5, z + 3), c, 40)
    s.add(new T.ConeGeometry(2.3, 4, 18).translate(x + 5.6, 11, z + 3), c, 40)
    // a slope, and what lies in front of it
    s.flat([[x - 5.6, z + 5.8], [x + 3.6, z + 5.8], [x + 3.6, z - 0.8], [x - 5.6, z - 0.8]], (_, v) => 7.6 + (z + 5.8 - v) * 0.62, c)
    s.flat(rect(x - 5, z + 6.4, 12, 6), () => 0.05, c)
  })
  scene.add(...meshOf(s.arrays(), still(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })), still(pen(0.8))))
  const camera = lens(50, 0.3, 40_000)
  const [ox, oz] = only ? at(all.indexOf(only)) : [0, 0]
  return { scene, camera, dark: 0, reach: 120, tick(t, dt) {
    const k = ease(t / 6)
    if (only) camera.position.set(ox - 9 + 6 * k, 6 + k, oz + 19 - 5 * k), camera.lookAt(ox, 4.6, oz + 2)
    else camera.position.set(-26 + 40 * k, 15 + 12 * k, 40 - 6 * k), camera.lookAt(-6 + 12 * k, 1, -22)
    camera.updateMatrixWorld()
    sky.tick(camera.position, dt)
  } }
}

type Set = { scene: T.Scene; sky: { tick: (p: T.Vector3, s: number) => void } }
const show = (scene: T.Scene, mesh: Parameters<typeof meshOf>[0], x = 0) => {
  const both = meshOf(mesh, still(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })), still(pen(0.8)))
  for (const m of both) { m.position.x = x; if (m instanceof T.Mesh) m.castShadow = m.receiveShadow = true }
  scene.add(...both)
}
const going = ({ scene, sky }: Set, from: V, to: V, look: V, reach: number): Shot => {
  const camera = lens(40, 0.3, 90_000)
  return { scene, camera, dark: 0, reach, tick(t, dt) { camera.position.lerpVectors(new T.Vector3(...from), new T.Vector3(...to), ease(t / 6)); camera.lookAt(...look); camera.updateMatrixWorld(); sky.tick(camera.position, dt) } }
}
/** Two rows of houses as the map draws them, in a street that is nowhere. */
export const rows = (set: Set) => async (): Promise<Shot> => {
  const [kinds, trades] = [['house', 'house', 'house', 'hall', 'house', 'house', 'house', 'house'], ['coffee', 'burger']] as const
  const buildings = Array.from({ length: 16 }, (_, i): Building => {
    const [x, back] = [(i % 8) * 62 - 217, i > 7]
    const hall = kinds[i % 8] === 'hall'
    return { id: 41 + i * 7, kind: kinds[i % 8], levels: hall ? 2 : 1 + (i % 3 === 0 ? 1 : 0), outline: rect(x, back ? 58 : -62, hall ? 48 : 36 + (i % 4) * 3, 30), ...(hall ? { trade: trades[+back] } : {}) } as Building
  })
  const map = { buildings, roads: [{ line: [[-700, 0], [700, 0]], width: 30, kind: 'street', name: 'Nowhere Street' }], areas: [], channels: [], trees: [], lots: [], grown: [], plots: [], held: [], more: false, east: [3000, 0], south: [0, 3000] } as unknown as WorldTile
  for (const b of drawTile({ e: 0, s: 0, map, theme: 'light', yard: null, lattice: [0, 0] }).blocks) show(set.scene, b)
  return going(set, [-60, 9, 26], [-20, 8, 20], [-120, 9, -46], 200)
}
/** Something famous, from as far away as it is high. */
export const mark = (set: Set, what: Mark | House, from: V, to: V, look: V) => async (): Promise<Shot> => {
  show(set.scene, (typeof what === 'string' ? await drawLandmark(what) : drawCapitol(what)).mesh)
  return going(set, from, to, look, Math.hypot(...from) * 3)
}

type Page = { cam: Studio; shot: (name: string) => Promise<Shot>; upTo: (name: string, at: number) => Promise<void> }
const page = () => window as unknown as Page
const still_ = () => { const { cam } = page(); const c = new OffscreenCanvas(cam.wide, cam.high); const p = c.getContext('2d', { willReadFrequently: true })!; p.drawImage(cam.canvas, 0, 0); return p }
/** For the console, to judge surfaces by. */
const proof = {
  /** Moments of scenes in full size, below each other. from, look: a camera of one's own. cut: a piece of the picture, as x, y, width and height. */
  async view(all: [name: string, at: number, from?: V, look?: V, fov?: number][], cut?: [number, number, number, number]) {
    const { cam, shot, upTo } = page()
    const sheet = document.getElementById('sheet')!
    sheet.replaceChildren()
    sheet.style.display = 'block'
    for (const [name, at, from, look, fov] of all) {
      await upTo(name, at)
      const s = await shot(name)
      if (from && look) {
        const was = s.camera.fov
        const own: Shot = { ...s, tick(t, dt) { s.tick(t, dt); s.camera.fov = fov ?? was; s.camera.position.set(...from); s.camera.lookAt(...look) } }
        cam.draw(own, at, 0); cam.draw(own, at, 0)
        s.camera.fov = was
      }
      const [x, y, w, h] = cut ?? [0, 0, cam.wide, cam.high]
      const c = Object.assign(document.createElement('canvas'), { width: w, height: h })
      c.style.cssText = `width:${cut ? `${w}px` : '100%'};display:block`
      c.getContext('2d')!.drawImage(cam.canvas, -x, -y)
      sheet.append(c)
    }
    return 'seen'
  },
  /**
   * How restless a slow move is. Of three pictures in a row, the middle one should lie between its neighbors: what doesn't is flicker. Tells how many pixels in ten
   * thousand are off by more than a tenth, on average and at worst.
   */
  async flicker(name: string, from = 1, to = 5, many = 24, step = 1 / 60) {
    const { cam, shot } = page()
    const s = await shot(name)
    const all: number[] = []
    for (let i = 0; i < many; i++) {
      const t = from + ((to - from) * i) / many
      const [a, b, c] = [0, 1, 2].map((k) => { cam.draw(s, t + k * step, 0); return still_().getImageData(0, 0, cam.wide, cam.high).data })
      let off = 0
      for (let p = 0; p < a.length; p += 4) { const [u, v, w] = [a, b, c].map((d) => d[p] * 0.3 + d[p + 1] * 0.59 + d[p + 2] * 0.11); if (Math.max(v - Math.max(u, w), Math.min(u, w) - v) > 26) off++ }
      all.push((off / (cam.wide * cam.high)) * 1e4)
    }
    return { mean: +(all.reduce((a, b) => a + b, 0) / many).toFixed(2), worst: +Math.max(...all).toFixed(2) }
  },
  /** The same scene with everything in one flat color, or as it was: to tell what comes of the finishes, and what was there before. */
  async plain(name: string, on: boolean) {
    (await page().shot(name)).scene.traverse((o) => {
      if (!(o instanceof T.Mesh)) return
      const g = o.geometry as T.BufferGeometry
      if (!g.userData.rich && g.attributes.grain) {
        const [c, n] = [g.attributes.color, g.attributes.color.count]
        const flat = new Float32Array(n * 3)
        for (let k = 0; k < n; k++) flat.set([c.getX(k), c.getY(k), c.getZ(k)], k * 3)
        g.userData.rich = c
        g.userData.flat = new T.BufferAttribute(flat, 3)
      }
      if (g.userData.rich) g.setAttribute('color', on ? g.userData.flat : g.userData.rich)
    })
  },
  /** What a picture takes, in milliseconds, with the graphics card made to finish each: the middle one of many, with finishes and without, in turns. */
  async cost(name: string, at = 3, turns = 8) {
    const { cam, upTo, shot } = page()
    await upTo(name, at)
    const s = await shot(name)
    const gl = cam.renderer.getContext()
    const one = new Uint8Array(4)
    const all: [number[], number[]] = [[], []]
    for (let i = 0; i < turns * 2; i++) {
      await proof.plain(name, i % 2 === 1)
      for (let k = 0; k < 14; k++) { const t = performance.now(); cam.draw(s, at, 0); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, one); if (k > 3) all[i % 2].push(performance.now() - t) }
      await new Promise((go) => setTimeout(go))
    }
    await proof.plain(name, false)
    const [rich, plain] = all.map((l) => +l.sort((a, b) => a - b)[l.length >> 1].toFixed(2))
    return { rich, plain }
  },
}
Object.assign(window, { proof })
