/**
 * Chalk: how it looks on a wall and in the sky of the Lost and Found, and the one door that a player has drawn at home. The door is
 * wherever they wanted it, on any bare wall, and only they see it.
 */
import * as T from 'three'
import { doorsOf, fit, HIGH, roomy, seeking, type Spot, WIDE } from '@/rules/things/barewall'
import { LOST, wants } from '@/rules/story/story'
import { HOME, turned } from '@/rules/home/house'
import type { Item } from '@/rules/home/layout'
import type { Point } from '@/rules/home/plan'
import { dice } from '@/rules/base/rough'
import { support } from '@/rules/play/walk'
import { nest } from '@/state/me'
import { type Eyes, homeSpot, lookedAt, stuffOf } from '@/scene/homes/around'
import { lift, still } from '@/scene/earth/land'
import type { Neighborhood } from '@/scene/earth/neighborhood'
import type { startSound } from '@/engine/sound/sound'
import { deed, story } from '@/state/story'
import { tools } from '@/game/hands/tools'

/** Lines on something, dab by dab, as chalk leaves them. They can be drawn a bit at a time. */
export function strokes(p: CanvasRenderingContext2D, lines: Point[][], wide: number, color = '#f6f3ea', seed = 5) {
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
    /** Where the chalk is right now. */
    tip: (): Point => { const d = dabs[Math.max(0, Math.min(dabs.length, done) - 1)]; return d ? [d[0], d[1]] : [0, 0] },
  }
}
/** Something round, or a part of it. */
export const curl = (x: number, y: number, r: number, from = 0, to = Math.PI * 2, end = r): Point[] => Array.from({ length: 41 }, (_, i) => { const [k, a] = [i / 40, from + ((to - from) * i) / 40]; const l = r + (end - r) * k; return [x + Math.cos(a) * l, y + Math.sin(a) * l] })
/** A picture in chalk, as wide and high as said, that hangs in the air. */
export function chalked(wide: number, high: number, dots: number, lines: Point[][], thick: number, color?: string, seed?: number) {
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

// ---------- a door ----------
/** How wide and high it is, in feet. */
const DOTS = 768
const S = DOTS / WIDE
/** In dots, in the order a hand would do it: up, across, down, and then what makes it a door. */
const DOOR: Point[][] = [
  [[0.25, 7.3], [0.32, 4], [0.22, 0.4], [2.2, 0.3], [4.38, 0.42], [4.3, 3.8], [4.4, 7.3]],
  [[0.62, 7.3], [0.66, 0.85], [3.98, 0.8], [3.95, 7.3]],
  curl(3.45, 4.1, 0.16), curl(3.45, 4.1, 0.07),
  // it shines a little, as doors do in drawings
  [[-0.02, 0.05], [0.2, 0.25]], [[4.62, 0.02], [4.45, 0.22]], [[2.3, 0], [2.3, 0.14]],
].map((l) => (l as Point[]).map(([x, y]): Point => [x * S, y * S]))
const BEHIND = /* glsl */ `
  uniform float time, wide; varying vec2 at;
  float dust(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  float rough(vec2 p) { vec2 i = floor(p), f = fract(p); f *= f * (3.0 - 2.0 * f); return mix(mix(dust(i), dust(i + vec2(1.0, 0.0)), f.x), mix(dust(i + vec2(0.0, 1.0)), dust(i + 1.0), f.x), f.y); }
  void main() {
    if (max(abs(at.x), abs(at.y)) > wide) discard;
    vec2 p = vec2(at.x * 0.62, at.y);
    float r = length(p) + 0.015;
    float a = atan(p.y, p.x);
    float grain = rough(at * vec2(85.0, 166.0)) * 0.6 + rough(at * vec2(31.0, 60.0) + 7.0) * 0.4;
    float way = sin(a * 3.0 + log(r) * 6.5 + time * 1.3);
    float line = smoothstep(0.6, 0.7, way + (grain - 0.5) * 1.5) * smoothstep(1.25, 0.2, r);
    line = max(line, smoothstep(0.1, 0.03, r));
    vec3 c = mix(vec3(0.075, 0.125, 0.15), vec3(0.93, 0.91, 0.86), line * (0.72 + grain * 0.28));
    gl_FragColor = vec4(pow(c, vec3(0.85)), 1.0);
  }`
/** Its foot is at the origin, and it looks to +z. */
export function buildChalkDoor() {
  const front = chalked(WIDE, HIGH, DOTS, DOOR, 0.12 * S)
  front.mesh.position.set(0, HIGH / 2, 0.05)
  front.mesh.renderOrder = 3
  const uniforms = { time: { value: 0 }, wide: { value: 0 } }
  const inner = new T.Mesh(new T.PlaneGeometry(3.3, 6.45), still(new T.ShaderMaterial({ uniforms, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, vertexShader: 'varying vec2 at; void main() { at = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: BEHIND })))
  inner.position.set(0, 3.32, 0.03)
  inner.visible = false
  const root = new T.Group().add(inner, front.mesh)
  let to = 0
  return {
    root,
    draw: front.to,
    /** Where the chalk is, from the middle of its foot. */
    tip: (): Point => { const [x, y] = front.tip(); return [x / S - WIDE / 2, HIGH - y / S] },
    open: (on: boolean) => void (to = +on),
    tick(seconds: number) {
      uniforms.time.value += seconds
      const { wide } = uniforms
      wide.value += (to * 1.02 - wide.value) * (1 - Math.exp(-(to ? 5 : 9) * seconds))
      inner.visible = wide.value > 0.02
    },
    dispose() {
      root.removeFromParent()
      for (const m of [front.mesh, inner]) { m.geometry.dispose(); (m.material as T.Material).dispose() }
    },
  }
}

// ---------- the one at home ----------
/** Whether somebody is on the way home through it, and has to come out of the wall. */
let coming = false
export const comeBack = () => void (coming = true)
const TAKES = 2.3 // seconds to draw it

export function startChalk(scene: T.Scene, hood: Neighborhood, items: Item[], sound: ReturnType<typeof startSound>, leave: (to: { space: string; site: string }, name: string) => void) {
  const root = new T.Group()
  scene.add(root)
  let home = homeSpot(hood)
  let door: { at: Spot; o: ReturnType<typeof buildChalkDoor> } | null = null
  let shown = ''
  let drawing = 0
  let scratch = 0
  let look = 0
  let wall: { at: Spot | null; why: string } = { at: null, why: '' }
  let aim = false
  let going = false
  let time = 0
  let guide: Spot | null = null
  let sought = ''
  let again = 0
  let search: ReturnType<typeof seeking> | null = null
  const cross = chalked(1.5, 1.5, 200, [[[30, 35], [170, 165]], [[165, 30], [35, 172]]], 13)
  cross.to(1)
  cross.mesh.position.set(0, 4.6, 0.05)
  const mark = new T.Group().add(cross.mesh)
  mark.visible = false
  root.add(mark)
  const outOf = (at: Spot): Point => turned(0, 0, at.turn, [0, 1])
  const place = (o: T.Object3D, at: Spot) => { o.position.set(at.x, at.y + lift(at.x, at.z), at.z); o.rotation.y = (-at.turn * Math.PI) / 180 }
  const inScene = (): Spot | null => { const c = story().chalk; if (!c) return null; const [x, z] = turned(home.x, home.z, home.turn, [c.x, c.z]); return { x, y: c.y, z, turn: home.turn + c.turn } }

  function hang(at: Spot | null, drawn: boolean) {
    door?.o.dispose()
    door = at && { at, o: buildChalkDoor() }
    if (!door || !at) return
    root.add(door.o.root)
    place(door.o.root, at)
    if (drawn) door.o.draw(1)
  }
  function refresh() {
    home = homeSpot(hood)
    if (drawing) return
    const now = JSON.stringify([story().chalk, home])
    if (now === shown) return
    shown = now
    hang(inScene(), true)
  }
  function begin(at: Spot) {
    hang(at, false)
    drawing = 0.001
    wall = { at: null, why: '' }
  }
  function finish() {
    const { at, o } = door!
    drawing = 0
    const [x, z] = turned(0, 0, -home.turn, [at.x - home.x, at.z - home.z])
    const two = (n: number) => Math.round(n * 100) / 100
    if (!deed({ do: 'chalk', x: two(x), y: two(at.y), z: two(z), turn: two(((at.turn - home.turn) % 360 + 360) % 360) })) return hang(null, true)
    shown = JSON.stringify([story().chalk, home])
    o.open(true)
    sound.warp('drop')
  }
  const wanting = () => wants(story(), 'drawn')
  const ready = () => story().kit.includes('chalk') && (tools().hand === 'chalk' || (tools().hand === 'hands' && wanting()))
  return {
    where: (): Point[] => { const s = story(); return drawing ? [] : wanting() ? (guide ? [[guide.x, guide.z]] : []) : door && ['lost:ask', 'sock', 'lost:sign', `land:${LOST.site}`].some((o) => wants(s, o)) ? [[door.at.x, door.at.z]] : [] },
    /** Whether somebody is about to come out of it. */
    expected: () => coming,
    /** Out of the wall and into the room, for whoever comes home that way. */
    comeOut(): { at: { x: number; y: number; z: number }; turn: number } | null {
      if (!coming) return null
      coming = false
      refresh()
      if (!door) return null
      const [u, v] = outOf(door.at)
      door.o.open(true)
      return { at: { x: door.at.x + u * 2.4, y: door.at.y, z: door.at.z + v * 2.4 }, turn: Math.atan2(-u, -v) }
    },
    key(code: string): boolean {
      if (code !== 'KeyE') return false
      if (drawing) return true
      if (aim) {
        if (!going) { going = true; setTimeout(() => (going = false), 4000); leave(LOST, 'The Lost and Found') }
        return true
      }
      if (!wall.at) return false
      begin(wall.at)
      return true
    },
    hint(): { say: string; hint: string } | null {
      if (drawing) return { say: 'A door', hint: 'nearly' }
      if (aim) return { say: 'Your chalk door', hint: 'E to step through. It leads to the Lost and Found' }
      if (wall.at) return { say: 'A bare wall', hint: door ? 'E to draw your door here instead' : 'E to draw a door on it' }
      return wall.why ? { say: 'Chalk', hint: wall.why } : null
    },
    /** What is found for whoever looks after it while this is being built. */
    state: () => ({ door: door?.at, guide, wall, drawing }),
    tick(eyes: Eyes, seconds: number) {
      time += seconds
      const onWalls = () => [...stuffOf(hood, items), ...(nest() ? [] : doorsOf(HOME, hood.home()))]
      if ((look -= seconds) < 0) {
        look = 0.3
        refresh()
        const floor = support(eyes.x, eyes.z, eyes.y - 4)
        const at_home = Math.hypot(eyes.x - home.x, eyes.z - home.z) < 110
        wall = ready() && !drawing && eyes.afoot && at_home && Math.abs(eyes.pitch) < 0.7 ? fit(eyes.x, eyes.z, floor, eyes.yaw, onWalls(), home.turn) : { at: null, why: '' }
        const key = `${home.x} ${home.z} ${wanting()}`
        // somebody may have parked in front of it since
        if (at_home && (key !== sought || (wanting() && !search && time > again && !(guide && roomy(guide))))) { sought = key; again = time + 4; search = wanting() ? seeking(onWalls(), home.turn) : null; if (!search) guide = null }
        mark.visible = !!guide && !drawing
        if (guide) place(mark, guide)
      }
      // three thousandths of a second of every picture, until it is found
      for (const end = performance.now() + 3; search && performance.now() < end;) { const { done, value } = search.next(); if (done) { search = null; guide = value; look = 0 } }
      if (drawing && door) {
        drawing += seconds
        door.o.draw(drawing / TAKES)
        if ((scratch -= seconds) < 0) { scratch = 0.11 + Math.random() * 0.12; sound.scratch() }
        if (drawing > TAKES) finish()
      }
      if (door && !drawing) {
        const far = Math.hypot(eyes.x - door.at.x, eyes.z - door.at.z) + Math.abs(eyes.y - 5 - door.at.y) * 2
        door.o.open(far < 16)
        const [u, v] = outOf(door.at)
        aim = !!lookedAt(eyes, [{ x: door.at.x + u * 0.5, y: door.at.y, z: door.at.z + v * 0.5, mid: 3.8 }], 7.5, undefined, 0.8)
      } else aim = false
      door?.o.tick(seconds)
      if (mark.visible) cross.material.opacity = 0.7 + Math.sin(time * 3) * 0.3
    },
    shift([x, z]: readonly [number, number]) {
      home = { ...home, x: home.x - x, z: home.z - z }
      if (search) { search = null; sought = '' }
      for (const at of [door?.at, guide]) if (at) { at.x -= x; at.z -= z }
      if (door) place(door.o.root, door.at)
      shown = drawing ? shown : JSON.stringify([story().chalk, home])
    },
    dispose() { door?.o.dispose(); cross.mesh.geometry.dispose(); cross.material.dispose(); root.removeFromParent() },
  }
}
