/** Globes with a drawing on them: flat colors with an ink line around every shore, and bands, spots and craters in the same hand. */
import { ARC, flames, SPIN, SUNFIRE, TONGUE, TURN } from '@/scene/space/sunfire'
import * as T from 'three'
import { air, EARTH, landColor, seaColor } from '@/rules/earth/climate'
import { type Body, body, type BodyId, onGlobe, SITES } from '@/rules/space/planets'
import { dice } from '@/rules/base/rough'
import { still } from './land'
import { lookOf } from '@/scene/space/surface'

type Paint = CanvasRenderingContext2D
const sheet = (w: number, h: number): [HTMLCanvasElement, Paint] => {
  const c = Object.assign(document.createElement('canvas'), { width: w, height: h })
  return [c, c.getContext('2d')!]
}
const textureOf = (c: HTMLCanvasElement) => {
  const t = new T.CanvasTexture(c)
  t.colorSpace = T.SRGBColorSpace
  t.wrapS = T.RepeatWrapping
  t.anisotropy = 8
  return t
}
const INK = '#1d1526'

/** The earth from its real heights: a second of work, done a few milliseconds at a time so that nobody notices. */
export async function paintEarth(heights: Int16Array, W = 1024, H = 512): Promise<HTMLCanvasElement> {
  let since = performance.now()
  const breathe = async () => {
    if (performance.now() - since < 4) return
    await new Promise((r) => setTimeout(r, 8))
    since = performance.now()
  }
  const [w, h] = [2048, 1024]
  const [c, p] = sheet(w, h)
  const picture = p.createImageData(w, h)
  const ink = [29, 21, 38]
  const at = (x: number, y: number) => heights[Math.max(0, Math.min(H - 1, y)) * W + (((x % W) + W) % W)]
  const high = (x: number, y: number) => {
    const [u, v] = [(x + 0.5) / 2 - 0.5, (y + 0.5) / 2 - 0.5]
    const [i, j] = [Math.floor(u), Math.floor(v)]
    const [a, b] = [u - i, v - j]
    return (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b
  }
  const row = Array.from({ length: h }, () => new Float32Array(w))
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) row[y][x] = high(x, y)
    await breathe()
  }
  for (let y = 0; y < h; y++) {
    const lat = 90 - ((y + 0.5) / h) * 180
    for (let x = 0; x < w; x++) {
      const lon = ((x + 0.5) / w) * 360 - 180
      const m = row[y][x]
      const here = air(lat, lon)
      const land = m > 0 || (lat < -78 && m > -500)
      const color = land ? landColor(here, m) : seaColor(m)
      const [right, down] = [row[y][(x + 1) % w], row[Math.min(h - 1, y + 1)][x]]
      const line = Math.abs(lat) < 84 && (m > 0 !== right > 0 || m > 0 !== down > 0)
      const near = land && m < 24 && here.desert > 1 && here.cold < 60 && !here.ice ? EARTH.shore : color
      const k = (y * w + x) * 4
      const paint = line ? ink : near
      for (let i = 0; i < 3; i++) picture.data[k + i] = paint[i]
      picture.data[k + 3] = 255
    }
    await breathe()
  }
  p.putImageData(picture, 0, 0)
  return c
}

/** Worlds that nobody has seen from close by: what is under everything, the patches on it, how many craters, and how much ink. */
const WORLDS: Partial<Record<BodyId, [base: string, patches: string[], craters: number, ink: number]>> = {
  proximab: ['#a8523c', ['#87402f', '#c46a4a', '#6f3a3a'], 60, 0],
  trappiste: ['#c9b79a', ['#a98d74', '#e8e0d0', '#8f9a7c'], 0, 1.2],
  twindunes: ['#e8b56a', ['#d79c50', '#f4cd88', '#c98744'], 24, 0],
  thursday: ['#6d8f78', ['#557a6a', '#8fb088', '#b98a72', '#7a6a9c'], 6, 1.2],
  diner: ['#6f6a86', ['#59546f', '#86809e'], 160, 0],
  plaza: ['#4a2a7a', ['#3a1f64', '#6a3aa0', '#2f8f9a'], 20, 0],
  exo: ['#3f9a7c', ['#2f7f68', '#6fc28f', '#3a6f9a'], 0, 2],
  candy: ['#ff9ecb', ['#ffc3df', '#fff3f8', '#ff7ab5', '#a8f0dc'], 0, 2],
  draft: ['#f3ecda', ['#f3ecda', '#e9e0ca'], 40, 2.4],
  offkey: ['#b78f86', ['#94706f', '#cfaa9c', '#e8c35a'], 12, 1.6],
  checkout: ['#7f8794', ['#626b7c', '#9aa3ae', '#e8c35a'], 12, 1.6],
  onfoot: ['#7fa07a', ['#a9a08c', '#5f8fae', '#e8c35a'], 8, 1.6],
  yours: ['#d4d0c6', ['#dedacf', '#c4c0b6'], 6, 1.6],
}
/** Everything else, by what is known of how it looks. */
function paint(id: BodyId): HTMLCanvasElement {
  const made = body(id).world
  const [w, h] = made || WORLDS[id] || id === 'keplerb' ? [1024, 512] : [1536, 768]
  const [c, p] = sheet(w, h)
  const roll = dice([...id].reduce((a, l) => a * 31 + l.charCodeAt(0), 7) % 99_991)
  const x = (lon: number) => ((lon + 180) / 360) * w
  const y = (lat: number) => ((90 - lat) / 180) * h
  const fill = (color: string) => { p.fillStyle = color; p.fillRect(0, 0, w, h) }
  /** A blob with a hand-drawn rim; wider towards the poles, where the drawing is squeezed. */
  const blob = (lat: number, lon: number, r: number, tall: number, color: string | null, ink = 0, rough = 0.12) => {
    const wide = r / Math.max(0.25, Math.cos((lat * Math.PI) / 180))
    const [a, b] = [roll() * 6, roll() * 6]
    for (const by of [-360, 0, 360]) {
      p.beginPath()
      for (let i = 0; i <= 40; i++) {
        const g = (i / 40) * Math.PI * 2
        const k = 1 + rough * (Math.sin(g * 3 + a) * 0.6 + Math.sin(g * 5 + b) * 0.4)
        p.lineTo(x(lon + by + Math.cos(g) * wide * k), y(lat + Math.sin(g) * tall * k))
      }
      if (color) { p.fillStyle = color; p.fill() }
      if (ink) { p.lineWidth = ink; p.strokeStyle = INK; p.stroke() }
    }
  }
  const crater = (lat: number, lon: number, r: number, low: string, light: string) => {
    blob(lat, lon, r * 1.18, r * 1.18, light, 0, 0.06)
    blob(lat, lon, r, r, low, Math.max(1, r * 0.7), 0.06)
    blob(lat - r * 0.18, lon + r * 0.2, r * 0.66, r * 0.62, light, 0, 0.08)
  }
  const craters = (n: number, low: string, light: string, most = 4.5) => {
    for (let i = 0; i < n; i++) crater(Math.asin(roll() * 1.9 - 0.95) * 57.3, roll() * 360 - 180, 0.5 + roll() ** 4 * most, low, light)
  }
  /** Stripes around the whole globe that waver a little, with a line of ink here and there. */
  const bands = (all: [til: number, color: string][], waver: number, ink = 1.4) => {
    let from = 90
    all.forEach(([til, color], n) => {
      const edge = (lat: number, k: number, i: number) => lat + (Math.abs(lat) > 89 ? 0 : waver * (Math.sin((i / 96) * Math.PI * 2 * (3 + (k % 4))) * 0.6 + Math.sin((i / 96) * Math.PI * 2 * (7 + (k % 3)) + k) * 0.4))
      p.beginPath()
      for (let i = 0; i <= 96; i++) p.lineTo((i / 96) * w, y(edge(from, n, i)))
      for (let i = 96; i >= 0; i--) p.lineTo((i / 96) * w, y(edge(til, n + 1, i)))
      p.fillStyle = color
      p.fill()
      if (ink) {
        p.beginPath()
        for (let i = 0; i <= 96; i++) p.lineTo((i / 96) * w, y(edge(til, n + 1, i)))
        Object.assign(p, { lineWidth: ink, strokeStyle: INK, globalAlpha: 0.7 })
        p.stroke()
        p.globalAlpha = 1
      }
      from = til
    })
  }
  if (made) {
    const { base, patches, craters: pocked, sea, caps } = made.paint
    if (body(id).gas) {
      const n = 6 + Math.floor(roll() * 6)
      bands(Array.from({ length: n }, (_, i) => [i === n - 1 ? -90 : 90 - (180 * (i + 0.6 + roll() * 0.8)) / n, patches[i % patches.length]]), 0.8 + roll() * 2, 1.4)
      if (roll() < 0.7) { const [lat, lon] = [roll() * 60 - 30, roll() * 360 - 180]; blob(lat, lon, 13, 7, patches[2], 1.6, 0.05); blob(lat, lon, 8, 4, patches[4], 2, 0.05) }
      for (let i = 0; i < 30; i++) blob(roll() * 110 - 55, roll() * 360, 4 + roll() * 11, 0.7 + roll(), patches[(i % 2) + 1], 0, 0.3)
      return c
    }
    fill(base)
    for (let i = 0; i < 46; i++) blob(roll() * 150 - 75, roll() * 360, 7 + roll() * 24, 4 + roll() * 12, patches[i % patches.length], 0, 0.32)
    if (pocked) craters(pocked, patches[0], patches[1], 2)
    if (sea) for (let i = 0; i < 9; i++) blob(roll() * 120 - 60, i * 40 + roll() * 20, 12 + roll() * 22, 9 + roll() * 17, sea, 2.2, 0.26)
    if (made.kind === 'ocean') for (let i = 0; i < 26; i++) { const [lat, lon, r] = [roll() * 120 - 60, roll() * 360, 1.5 + roll() ** 2 * 7]; blob(lat, lon, r * 1.3, r * 1.2, patches[1], 0, 0.25); blob(lat, lon, r, r * 0.9, patches[2], 1.6, 0.25) }
    if (caps) for (const s of [-1, 1]) { p.beginPath(); for (let i = 0; i <= 60; i++) p.lineTo((i / 60) * w, y(s * (72 + Math.sin((i / 60) * Math.PI * 6) * 3 + Math.sin((i / 60) * Math.PI * 14) * 1.6))); p.lineTo(w, y(s * 90)); p.lineTo(0, y(s * 90)); p.fillStyle = caps; p.fill() }
    return c
  }
  if (id === 'moon') {
    fill('#d9d6cd')
    craters(60, '#b9b6b0', '#efece2')
    // the seas, where they are: the face everybody knows
    const sea = '#8f909b'
    for (const [lat, lon, tall, wide] of [[33, -16, 17, 18], [28, 17.5, 10, 10.5], [8.5, 31, 11, 13], [17, 59, 7, 9], [-8, 51, 13, 10], [-15, 35, 6, 6.5], [18, -57, 27, 18], [0, -45, 16, 17], [-21, -17, 11, 12], [-24, -39, 6.5, 6.5], [13, 4, 4, 4], [57, 0, 4.5, 30], [-10, -23, 6, 9], [7, -31, 9, 10]]) blob(lat, lon, wide, tall, sea, 0, 0.16)
    blob(18, -57, 20, 24, null, 0)
    craters(150, '#aeabab', '#eae7dd', 2.2)
    for (const [lat, lon, r] of [[-43, -11, 2.8], [10, -20, 3], [8, -38, 1.4], [51, -9, 3], [-58, -14, 5], [24, -47, 1.3], [-9, 61, 4], [-11.5, 26, 3.2]]) {
      for (let i = 0; i < 14 && r < 3.1 && lat !== 51; i++) { const a = roll() * 6.28; p.strokeStyle = '#f6f3ea'; p.lineWidth = 2.4; p.beginPath(); p.moveTo(x(lon), y(lat)); p.lineTo(x(lon + (Math.cos(a) * r * (3 + roll() * 6)) / Math.cos(lat / 57.3)), y(lat + Math.sin(a) * r * (3 + roll() * 6))); p.stroke() }
      crater(lat, lon, r, '#a5a3a8', '#f6f3ea')
    }
  } else if (id === 'mercury') {
    fill('#b5a494')
    for (let i = 0; i < 26; i++) blob(roll() * 140 - 70, roll() * 360, 8 + roll() * 20, 5 + roll() * 10, roll() < 0.5 ? '#a08f82' : '#c6b7a4')
    craters(230, '#877a74', '#d9ccb8')
  } else if (id === 'venus') {
    bands([[62, '#f3dc9c'], [38, '#eac877'], [18, '#f6e2a8'], [-6, '#e5b961'], [-26, '#f3d891'], [-50, '#dfae58'], [-90, '#f0d08a']], 6)
    for (let i = 0; i < 26; i++) blob(roll() * 120 - 60, roll() * 360, 14 + roll() * 26, 1.6 + roll() * 3, roll() < 0.5 ? '#fbeec6' : '#d9a350', 0, 0.3)
  } else if (id === 'mars') {
    fill('#d9713c')
    for (let i = 0; i < 40; i++) blob(roll() * 130 - 65, roll() * 360, 10 + roll() * 30, 4 + roll() * 12, roll() < 0.5 ? '#e58c52' : '#c75f31', 0, 0.3)
    for (const [lat, lon, wide, tall] of [[8, 70, 9, 15], [-25, 20, 30, 7], [-22, 95, 22, 7], [-35, -160, 40, 7], [45, 10, 26, 7], [-40, 60, 17, 9], [-8, -10, 14, 5]]) blob(lat, lon, wide, tall, '#8d4630', 0, 0.35)
    blob(-42, 70, 20, 14, '#efa56a', 1.6)
    craters(110, '#a8502d', '#eda06a', 2.2)
    // four volcanoes, and a canyon as long as a continent
    for (const [lat, lon, r] of [[18.6, -133.8, 6], [1, -113, 4], [11, -104.5, 4], [-8, -120.5, 4]]) { blob(lat, lon, r * 1.5, r * 1.5, '#eb9a60', 2); blob(lat, lon, r * 0.9, r * 0.9, '#f3b27a', 1.4); blob(lat, lon, r * 0.3, r * 0.3, '#8d4630', 1.2) }
    p.lineCap = 'round'
    for (const [width, color] of [[17, INK], [12, '#7a3826']] as const) { p.beginPath(); Object.assign(p, { lineWidth: width, strokeStyle: color }); for (let i = 0; i <= 24; i++) p.lineTo(x(-95 + i * 2.4), y(-7 - i * 0.28 + Math.sin(i * 1.3) * 1.3)); p.stroke() }
    for (const s of [-1, 1]) { p.beginPath(); for (let i = 0; i <= 60; i++) p.lineTo((i / 60) * w, y(s * (80 + Math.sin(i * 0.9) * 2 + Math.sin(i * 2.1)))); p.lineTo(w, y(s * 90)); p.lineTo(0, y(s * 90)); p.fillStyle = '#fbf8f2'; p.fill(); p.lineWidth = 2; p.strokeStyle = INK; p.stroke() }
  } else if (id === 'jupiter') {
    bands([[66, '#b58f72'], [50, '#d9b893'], [38, '#c08c62'], [26, '#f0dcb8'], [9, '#b8683e'], [-6, '#f8ecd2'], [-19, '#c47746'], [-31, '#efd6ad'], [-41, '#d1a074'], [-54, '#e6caa0'], [-90, '#a98468']], 1.7)
    for (let i = 0; i < 60; i++) blob([17, -13, 45, -36, 2][i % 5] + roll() * 6 - 3, roll() * 360, 4 + roll() * 12, 0.7 + roll() * 1.1, roll() < 0.6 ? '#fbf1dc' : '#9c5836', 0, 0.3)
    blob(-22, -60, 15, 8, '#f6e3c2', 1.6, 0.04)
    blob(-22, -60, 11.5, 5.8, '#cf4f2e', 2.6, 0.04)
    blob(-22, -60, 7, 3, '#e4754a', 1.2, 0.06)
    for (let i = 0; i < 6; i++) blob(-33, 20 + i * 17, 2.6, 1.8, '#fff8e8', 1.4, 0.05)
  } else if (id === 'saturn') {
    bands([[70, '#a89a72'], [54, '#d4bd85'], [40, '#e8d49c'], [24, '#d9bd7c'], [8, '#f3e3b2'], [-9, '#e9cf90'], [-28, '#f0dcA4'], [-46, '#d3b87c'], [-90, '#b9a272']], 0.8, 1)
  } else if (id === 'uranus') {
    bands([[50, '#a9e6e6'], [15, '#8fd9df'], [-20, '#a2e2e4'], [-90, '#7fcdd8']], 0.8, 0)
  } else if (id === 'neptune') {
    bands([[55, '#2f55c4'], [25, '#3f6fe0'], [-5, '#3562d2'], [-35, '#4a80ea'], [-90, '#2a4cb4']], 1.6, 1)
    blob(-20, 30, 13, 6, '#22379a', 2, 0.06)
    for (let i = 0; i < 14; i++) blob(roll() * 90 - 50, roll() * 360, 5 + roll() * 13, 0.7, '#e8f2ff', 0, 0.3)
  } else if (id === 'pluto') {
    fill('#cdb096')
    for (let i = 0; i < 20; i++) blob(roll() * 60 - 45, roll() * 360, 10 + roll() * 22, 5 + roll() * 9, '#8f5f49', 0, 0.3)
    craters(60, '#a98a74', '#e6d2ba', 2)
    // its heart
    blob(18, 172, 21, 21, '#faf1df', 0, 0.08)
    blob(18, 205, 19, 17, '#f6ead6', 0, 0.1)
    p.beginPath()
    p.moveTo(x(152), y(10)); p.lineTo(x(180), y(-34)); p.lineTo(x(180), y(20)); p.fillStyle = '#faf1df'; p.fill()
    p.beginPath()
    p.moveTo(x(-180), y(-34)); p.lineTo(x(-136), y(10)); p.lineTo(x(-180), y(20)); p.fill()
  } else if (id === 'keplerb') {
    bands([[58, '#8f7fa8'], [40, '#b59ac0'], [22, '#dcb7b4'], [4, '#f0d3b4'], [-14, '#c99a98'], [-34, '#e6c0ae'], [-55, '#a288b4'], [-90, '#7d7199']], 1.4)
  } else {
    const [base, patches, rough, ink] = WORLDS[id] ?? ['#9a93a8', ['#857e95'], 80, 0]
    fill(base)
    for (let i = 0; i < 44; i++) blob(roll() * 150 - 75, roll() * 360, 8 + roll() * 26, 4 + roll() * 13, patches[i % patches.length], ink, 0.32)
    if (rough) craters(rough, patches[0], base, 1.8)
    if (id === 'trappiste' || id === 'proximab') blob(id === 'trappiste' ? 0 : 6, 0, id === 'trappiste' ? 52 : 34, id === 'trappiste' ? 48 : 30, id === 'trappiste' ? '#3f7fae' : '#4a6a86', 2.4, 0.14)
    if (id === 'plaza') for (let i = 0; i < 260; i++) blob(roll() * 110 - 55, roll() * 360, 0.6, 0.6, ['#ffe45c', '#5cf5ff', '#ff6fd0'][i % 3])
    if (id === 'candy') for (let i = 0; i < 9; i++) blob(roll() * 90 - 45, i * 40, 11, 9, null, 5, 0.03)
  }
  return c
}

const VERTEX = 'varying vec2 at; varying vec3 side; varying vec3 own; varying vec3 eye; void main() { at = uv; own = position; side = normalize(mat3(modelMatrix) * normal); eye = cameraPosition - (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }'
const WASH = /* glsl */ `
  float grain(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
  float wash(vec3 p) {
    vec3 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    vec2 e = vec2(0.0, 1.0);
    return mix(mix(mix(grain(i), grain(i + e.yxx), f.x), mix(grain(i + e.xyx), grain(i + e.yyx), f.x), f.y), mix(mix(grain(i + e.xxy), grain(i + e.yxy), f.x), mix(grain(i + e.xyy), grain(i + e.yyy), f.x), f.y), f.z);
  }`
/** The same fire in the color of another star: just as light and dark, from its own deep shade up to nearly white. */
const HUE = 'float l = dot(c, vec3(0.3, 0.59, 0.11)); c = mix(c, mix(hue.rgb * (0.22 + l * 1.05), vec3(1.0), smoothstep(0.62, 1.05, l) * 0.75), hue.a);'
/** The ball of a star. From close by it gives way to fire that has finer strokes the closer one comes. */
const SUN = /* glsl */ `
  uniform float time; uniform vec4 hue; uniform vec3 eyes; uniform vec2 big;
  varying vec3 own;
  ${SUNFIRE}
  ${TURN}
  void main() {
    vec3 n = normalize(own), v = normalize(eyes - own), right = normalize(cross(vec3(0.0, 1.0, 0.0), v));
    vec3 up = cross(v, right) * 0.7 - right * 0.75;
    float each = length(fwidth(own));
    vec3 c = big.y < 1.0 ? ball(turned(n, -time * ${SPIN}), turned(normalize(up - n * dot(up, n)), -time * ${SPIN}), n, v, each, time) : vec3(0.0);
    if (big.y > 0.0) c = mix(c, ground(n, each, time), big.y);
    c = min(c, 1.0);
    ${HUE}
    gl_FragColor = vec4(c, 1.0);
  }`
/** What shines behind it: glow and rays. */
const CORONA = /* glsl */ `
  uniform float time; uniform vec4 hue; uniform vec3 ax; uniform vec3 ay; uniform vec2 big;
  varying vec3 eye;
  ${SUNFIRE}
  void main() {
    vec2 q = spotOf(-normalize(eye), ax, ay, big.x);
    float w = length(fwidth(q)) * 0.6;
    if (dot(q, q) < 0.985 || dot(q, q) > 24.0) discard;
    vec4 o = around(q, w, time);
    vec3 c = min(o.rgb, 1.0);
    ${HUE}
    gl_FragColor = vec4(c, o.a);
  }`
/** Where the tongues of flame stand on a star: all over it, and not in rows. Then the arcs. */
const [TONGUES, ARCS] = [190, 12]
const scattered = (many: number, seed: number) => {
  const roll = dice(seed)
  return Array.from({ length: many }, (_, i) => {
    const [y, a] = [Math.max(-0.97, Math.min(0.97, 1 - (2 * (i + 0.5)) / many + (roll() - 0.5) * 0.08)), i * 2.39996 + roll() * 0.5]
    const r = Math.sqrt(1 - y * y)
    return [Math.cos(a) * r, y, Math.sin(a) * r, 1 + roll() * 60] as const
  })
}
/** A net of so many steps along and around, and where its points go. */
function net(along: number, around: number, at: (i: number, j: number) => [number, number, number], many: readonly (readonly number[])[]) {
  const g = new T.InstancedBufferGeometry()
  const [points, faces] = [[] as number[], [] as number[]]
  for (let i = 0; i <= along; i++) for (let j = 0; j <= around; j++) points.push(...at(i, j))
  for (let i = 0; i < along; i++) for (let j = 0; j < around; j++) { const a = i * (around + 1) + j, b = a + around + 1; faces.push(a, b, a + 1, b, b + 1, a + 1) }
  g.setAttribute('position', new T.Float32BufferAttribute(points, 3)).setIndex(faces)
  g.setAttribute('own', new T.InstancedBufferAttribute(new Float32Array(many.flat()), 4))
  g.instanceCount = many.length
  return g
}
/** What stands on the ball of a star, in the round. The last one is drawn over the others, so they go in from the farthest to the nearest. */
function fireOn(uniforms: Record<string, T.IUniform>) {
  const [stand, wide] = [scattered(TONGUES, 7), [1.25, 1.06, 1, 0.96, 0.9, 0.8, 0.67, 0.52, 0.35, 0.18, 0]]
  const tongues = net(10, 9, (i, j) => { const a = (j / 9) * Math.PI * 2; return [Math.cos(a) * wide[i], i / 10, Math.sin(a) * wide[i]] }, stand)
  const arcs = net(36, 7, (i, j) => [i / 36, (j / 7) * Math.PI * 2, 0], scattered(ARCS, 31))
  const all = [tongues, arcs].map((g, i) => {
    const m = new T.Mesh(g, still(new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.BackSide, uniforms, vertexShader: i ? ARC : TONGUE, fragmentShader: flames(HUE) })))
    m.frustumCulled = false
    m.renderOrder = -57 + i * 0.1
    return m
  })
  const own = tongues.getAttribute('own') as T.InstancedBufferAttribute
  const order = stand.map((s) => ({ s, near: 0 }))
  return { all, sort(eyes: T.Vector3, turned: number) {
    const [c, s] = [Math.cos(turned), Math.sin(turned)]
    for (const o of order) { const [x, y, z] = o.s; o.near = (x * c + z * s) * eyes.x + y * eyes.y + (z * c - x * s) * eyes.z }
    order.sort((a, b) => a.near - b.near)
    order.forEach((o, i) => own.setXYZW(i, ...o.s))
    own.needsUpdate = true
  } }
}
/** Lit in steps like everything else, and the night is hatched with a pen rather than black. */
const FRAGMENT = /* glsl */ `
  uniform sampler2D drawing; uniform vec3 sun; uniform float lit; uniform vec3 shade;
  varying vec2 at; varying vec3 side; varying vec3 own; varying vec3 eye;
  #ifdef GAS
    uniform float time; uniform float wind; uniform vec4 spot; uniform vec3 glow; uniform vec3 ownSun; uniform vec2 rings;
    ${WASH}
    /** How fast the clouds go east or west there: a jet along the middle, and others to and fro up to the poles. */
    float jet(float v) { float l = (v - 0.5) * 3.14159; return wind * (exp(-l * l * 26.0) * 1.5 + 0.75 * sin(l * 15.0 * sign(l) - 1.2) * cos(l)); }
    /** Billows of any size, so that there is always something to see however close one comes: -1 dark, 1 light. */
    float billows(vec3 p, float each) {
      float level = log2(1.0 / max(each * 150.0, 1e-9)), low = floor(level), part = level - low;
      float sum = 0.0;
      for (int i = 0; i < 3; i++) {
        float n = low - float(i);
        if (n < 1.0) continue;
        float s = exp2(n), w = i == 0 ? part : i == 1 ? 1.0 : 1.0 - part;
        // drawn out along the wind, and slowly churning
        vec3 q = vec3(p.x * s, p.y * s * 2.6, p.z * s) + time * 0.02 * vec3(1.0, 0.3, -1.0);
        float v = wash(q + 1.3 * wash(q * 0.5 + 7.0));
        float soft = 0.02;
        sum += w * (smoothstep(0.58 - soft, 0.58 + soft, v) - 1.0 + smoothstep(0.42 - soft, 0.42 + soft, v)) * smoothstep(1.0, 3.5, n);
      }
      return sum * 0.5;
    }
    vec3 clouds(vec2 q) {
      // they curl where one jet rubs against the next
      float a = q.x * 6.2831853;
      q.y += (sin(a * 13.0 + time * 0.31 + q.y * 90.0) * 0.55 + sin(a * 29.0 - time * 0.47 + q.y * 160.0) * 0.3 + sin(a * 5.0 + time * 0.12) * 0.5) * 0.0042 * cos((q.y - 0.5) * 3.14159);
      vec2 d = vec2(fract(q.x - spot.x + 0.5) - 0.5, q.y - spot.y) / max(spot.zw, vec2(1e-4));
      float r = length(d);
      float in_ = 1.0 - smoothstep(0.85, 2.1, r);
      if (spot.z <= 0.0) in_ = 0.0;
      // nothing is blown further than it can come back from: two drawings take turns, each starting over while one sees the other
      float t = time / 46.0;
      vec2 k = fract(vec2(t, t + 0.5));
      float go = jet(q.y) * (1.0 - in_);
      vec3 c = mix(texture2D(drawing, q + vec2(go * (k.x - 0.5), 0.0)).rgb, texture2D(drawing, q + vec2(go * (k.y - 0.5), 0.0)).rgb, abs(k.x - 0.5) * 2.0);
      // the great storm goes around by itself
      if (in_ > 0.0) {
        float curl = sin(atan(d.y, d.x) * 2.0 + r * 8.0 + time * 0.55);
        float w = fwidth(curl) + 0.02;
        c = mix(c, c * 0.72, smoothstep(0.72 - w, 0.72 + w, curl) * smoothstep(0.12, 0.3, r) * (1.0 - smoothstep(0.86, 1.02, r)));
        c = mix(c, c * 1.25, smoothstep(0.8 - w, 0.8 + w, -curl) * smoothstep(0.12, 0.3, r) * (1.0 - smoothstep(0.86, 1.02, r)));
      }
      return c;
    }
  #endif
  #ifdef SOLID
    uniform float pocked; uniform vec4 sky; uniform vec3 ownSun;
    ${WASH}
    /** Patches with a pen line around them, and craters where there are any, in five sizes at a time: as one comes closer the largest fade and smaller ones come. each: how much of the globe is under a pixel. */
    vec3 relief(vec3 c, vec3 p, float each) {
      float level = log2(1.0 / max(each * 24.0, 1e-9)), low = floor(level), part = level - low;
      for (int i = 0; i < 5; i++) {
        float n = low - float(i), s = exp2(n);
        // the drawing itself shows whatever is larger than this
        float much = (i == 0 ? part : i == 4 ? 1.0 - part : 1.0) * smoothstep(2.5, 5.0, n);
        if (much <= 0.0) continue;
        float soft = clamp(s * each * 1.2, 0.004, 0.2);
        vec3 q = p * s + n * 17.31;
        float v = wash(q + 1.2 * wash(q * 0.5 + 7.0));
        c *= 1.0 + much * (0.13 * smoothstep(0.62 - soft, 0.62 + soft, v) - 0.14 * smoothstep(0.38 + soft, 0.38 - soft, v));
        c *= 1.0 - much * 0.24 * (1.0 - smoothstep(soft * 0.5, soft * 1.5, abs(v - 0.38)));
        if (pocked > 0.0) {
          vec3 at_ = p * s * 0.55 + n * 5.7, cell = floor(at_), f = fract(at_) - 0.5;
          vec3 h = vec3(grain(cell + 3.0), grain(cell + 11.0), grain(cell + 23.0));
          float r = 0.13 + 0.2 * h.x * h.y;
          vec3 out_ = f - (h - 0.5) * (0.96 - r * 2.0);
          float d = length(out_) / r, w = soft * 0.6 / r;
          float there = much * step(1.0 - pocked * 0.55, grain(cell + 41.0));
          float lit_ = dot(out_ / max(length(out_), 1e-5), normalize(ownSun));
          c *= 1.0 - there * 0.16 * (1.0 - smoothstep(0.86 - w, 0.86 + w, d));
          c *= 1.0 + there * 0.2 * sign(lit_) * smoothstep(0.62 - w, 0.62 + w, d) * (1.0 - smoothstep(1.0 - w, 1.0 + w, d)) * -1.0;
          c *= 1.0 + there * 0.16 * smoothstep(1.0 - w, 1.0 + w, d) * (1.0 - smoothstep(1.16 - w, 1.16 + w, d));
          c *= 1.0 - there * 0.5 * (1.0 - smoothstep(w * 0.6, w * 1.6, abs(d - 1.0)));
        }
      }
      return c;
    }
  #endif
  void main() {
    float day = dot(normalize(side), sun);
    #ifdef GAS
      vec3 c = clouds(at);
      c *= 1.0 + 0.2 * billows(normalize(own), length(fwidth(own)));
      if (rings.y > 0.0 && ownSun.y * own.y < 0.0) {
        // the rings throw their shadow on it
        float r = length(own.xz - ownSun.xz * (own.y / ownSun.y));
        float k = (r - rings.x) / (rings.y - rings.x);
        c *= 1.0 - 0.5 * step(0.0, k) * step(k, 1.0) * (1.0 - step(0.66, k) * step(k, 0.7));
      }
    #else
      vec3 c = texture2D(drawing, at).rgb;
    #endif
    float k = smoothstep(-0.02, 0.0, day) * 0.55 + smoothstep(0.32, 0.34, day) * 0.45;
    vec3 night = c * shade;
    vec3 p = normalize(own);
    float turn = (atan(p.z, p.x) + p.y * 1.6) * 60.0;
    float wide = fwidth(turn);
    float pen = (1.0 - smoothstep(0.28, 0.28 + wide, abs(fract(turn) - 0.5))) * (1.0 - smoothstep(0.25, 0.6, wide)) * smoothstep(0.93, 0.8, abs(p.y));
    float dusk = smoothstep(-0.42, -0.05, day) * step(day, 0.33);
    #ifdef SOLID
      // up close there is always something smaller than what one just saw
      c = relief(c, p, length(fwidth(own)));
      night = c * shade;
    #endif
    vec3 done = mix(night, c, max(k, 0.0));
    done = mix(done, done * 0.45, pen * dusk * 0.8 * (1.0 - k * 0.7));
    // the night has an edge of cool light, or a world would sink into the sky
    float limb = 1.0 - clamp(dot(normalize(eye), normalize(side)), 0.0, 1.0);
    float thin = fwidth(limb) + 0.004;
    done += vec3(0.02, 0.16, 0.26) * (smoothstep(0.78 - thin, 0.78 + thin, limb) * 0.45 + smoothstep(0.9 - thin, 0.9 + thin, limb)) * smoothstep(0.12, -0.1, day);
    #ifdef SOLID
      if (sky.a > 0.0) {
        // its air lies over it, more of it the flatter one looks along the ground
        float rim = 1.0 - clamp(dot(normalize(eye), normalize(side)), 0.0, 1.0);
        float w = fwidth(rim) + 0.004;
        done = mix(done, sky.rgb, sky.a * (smoothstep(0.62 - w, 0.62 + w, rim) * 0.16 + smoothstep(0.8 - w, 0.8 + w, rim) * 0.2 + smoothstep(0.9, 1.0, rim) * 0.4) * smoothstep(-0.25, 0.25, day));
      }
    #endif
    #ifdef GAS
      // a rim of thin air that the sun shines through
      float rim = 1.0 - clamp(dot(normalize(eye), normalize(side)), 0.0, 1.0);
      float w = fwidth(rim) + 0.004;
      done = mix(done, glow, (smoothstep(0.72 - w, 0.72 + w, rim) * 0.22 + smoothstep(0.87 - w, 0.87 + w, rim) * 0.3) * smoothstep(-0.25, 0.25, day));
      // and on its night side there are lights around the poles, and lightning under the clouds
      float dark = smoothstep(0.08, -0.1, day);
      float curtain = abs(abs(p.y) - 0.955 - (wash(vec3(p.xz * 9.0, time * 0.25)) - 0.5) * 0.024);
      done += dark * vec3(0.16, 0.5, 0.85) * ((1.0 - smoothstep(0.004, 0.007, curtain)) + 0.35 * (1.0 - smoothstep(0.012, 0.018, curtain)));
      vec3 cell = floor(p * 9.0);
      float beat = floor(time * 5.0);
      float bolt = step(0.985, grain(cell + beat * 3.7)) * step(0.5, wash(p * 30.0 + beat)) * (1.0 - smoothstep(0.2, 0.42, length(fract(p * 9.0) - 0.5)));
      done += dark * bolt * vec3(0.8, 0.75, 1.0);
    #endif
    gl_FragColor = vec4(mix(done, c * 1.5, lit), 1.0);
  }`
/** The drawing on a world, for whoever has another use for it than a globe. */
export const pictureOf = (id: BodyId) => paint(id)
let earth: Promise<HTMLCanvasElement> | null = null
/** That on the earth: asked for and drawn once. */
export const earthSheet = () => (earth ??= fetch('/api/world/globe').then(async (r) => {
  if (!r.ok) throw new Error(`the globe answered ${r.status}`)
  return paintEarth(new Int16Array(await r.arrayBuffer()))
}).catch((e: Error) => { earth = null; throw e }))
const [front, spin] = [new T.Vector3(0, 0, 1), new T.Quaternion()]
const kept = new Map<BodyId, Globe>()
/** A globe that is drawn once and kept, since painting one takes a moment. */
export function globeOf(b: Body): Globe {
  if (!kept.has(b.id)) kept.set(b.id, buildGlobe(b))
  return kept.get(b.id)!
}
/** Paints one more of the globes there will be, for whoever is on the way up. Says whether there is another. */
export function warmGlobe(all: Body[], ready: (t: T.Texture) => void) {
  const next = all.find((b) => !b.craft && !kept.has(b.id))
  if (next) ready(globeOf(next).drawing())
  return !!next
}
/** Rings are lit like the rest, and lie in the shadow of their planet where that is in the way. */
const RINGS = /* glsl */ `
  uniform sampler2D drawing; uniform vec3 ownSun; uniform vec2 rings; uniform float squash;
  varying vec3 own;
  void main() {
    float r = length(own.xz);
    vec4 c = texture2D(drawing, vec2((r - rings.x) / (rings.y - rings.x), 0.5));
    if (c.a < 0.3) discard;
    // as if the planet were round again
    vec3 s = normalize(vec3(ownSun.x, ownSun.y / squash, ownSun.z));
    float along = dot(own, s);
    float miss = length(own - s * along);
    float w = fwidth(miss) + 0.002;
    c.rgb *= mix(1.0, 0.16, step(along, 0.0) * (1.0 - smoothstep(1.0 - w, 1.0 + w, miss)));
    // fine grooves, for as long as there is room for them
    float groove = r * 95.0;
    c.rgb *= 1.0 - 0.16 * step(0.5, fract(groove)) * (1.0 - smoothstep(0.2, 0.5, fwidth(groove)));
    gl_FragColor = vec4(c.rgb, 1.0);
  }`
/** The storms that have a name: where they are on the drawing, and how wide and tall. */
const STORMS: Partial<Record<BodyId, [number, number, number, number]>> = { jupiter: [0.3333, 0.3778, 0.0345, 0.0322], neptune: [0.5833, 0.3889, 0.0384, 0.0333] }
/** The same ball for whichever globe somebody is close to. */
let fine: T.SphereGeometry | null = null
export type Globe = { /** angle: how much of the view it fills, in radians to its edge. */ near: (angle: number) => void; /** Lets whatever moves on it move. eyes: from where it is seen. */ live: (seconds: number, eyes: T.Vector3) => void; drawing: () => T.Texture; /** How much there is of its clouds. */ clouds: (k: number) => void; mesh: T.Mesh; root: T.Group; light: (sun: T.Vector3) => void; redraw: (c: HTMLCanvasElement) => void; dispose: () => void }
/** A globe with a radius of 1, whose poles are up and down. */
export function buildGlobe(b: Body): Globe {
  const solid = !b.gas && !b.star && !b.dark && b.id !== 'earth'
  const look = solid && b.gravity ? lookOf(b.id) : null
  const drawing = textureOf(b.id === 'earth' || b.star || b.dark || b.mist ? sheet(4, 4)[0] : paint(b.id))
  const [time, ownSun] = [{ value: 0 }, { value: new T.Vector3(1, 0, 0) }]
  const [ax, ay] = [{ value: new T.Vector3(1, 0, 0) }, { value: new T.Vector3(0, 1, 0) }]
  /** How large it looks, from its middle to its edge in radians, and how much one is close to its ground. */
  const big = { value: new T.Vector2(0.1, 0) }
  const facing = new T.Quaternion()
  /** From where a star is seen, in its own measure, and how far its flames stand up. */
  const [eyes_, tall] = [{ value: new T.Vector3(0, 0, 9) }, { value: 1 }]
  const hue = { value: new T.Vector4(...new T.Color(b.star ?? '#ffffff').toArray(), b.id === 'sun' ? 0 : 1) }
  const material = still(new T.ShaderMaterial({ vertexShader: VERTEX, fragmentShader: b.star ? SUN : FRAGMENT, defines: b.gas ? { GAS: '' } : solid ? { SOLID: '' } : {}, uniforms: {
    pocked: { value: Math.min(1, look?.craters ?? 1) }, sky: { value: new T.Vector4(...new T.Color(look?.sky ?? '#000000').toArray(), look?.haze ? 1 : 0) },
    time, hue, ax, ay, big, eyes: eyes_, ownSun, wind: { value: b.id === 'uranus' ? 0.03 : b.id === 'saturn' ? 0.07 : 0.055 }, spot: { value: new T.Vector4(...(STORMS[b.id] ?? [0, 0, 0, 0])) }, glow: { value: new T.Color(b.id === 'neptune' ? '#9cc4ff' : b.id === 'uranus' ? '#dcffff' : '#fff0d0') }, rings: { value: new T.Vector2(...(b.id === 'saturn' || b.world ? (b.rings ?? [0, 0]) : [0, 0])) },
    drawing: { value: drawing }, sun: { value: new T.Vector3(1, 0, 0) }, lit: { value: b.star ? 1 : 0 }, shade: { value: new T.Color(b.id === 'earth' ? '#3a4a78' : '#4a4189') } } }))
  const g = b.star || b.dark || b.at || b.round ? new T.SphereGeometry(1, 64, 40) : new T.SphereGeometry(1, 128, 72)
  const mesh = new T.Mesh(g, material)
  if (b.gas) mesh.scale.y = b.gas
  // before the ship and whatever else is close, so that its clouds can close around that
  if (b.gas) mesh.renderOrder = -60
  // a star leaves no mark in the depth, or the pen would draw a line around the fire. Whatever is behind it is left out in voyage.ts
  if (b.star) { mesh.renderOrder = -58; material.depthWrite = false }
  const root = new T.Group().add(mesh)
  const made: { dispose: () => void }[] = [g, material]
  if (b.rings) {
    const [c, p] = sheet(512, 1)
    const thin = b.id === 'uranus'
    for (let i = 0; i < 512; i++) {
      const k = i / 511
      const gap = !thin && ((k > 0.66 && k < 0.7) || (k > 0.93 && k < 0.945))
      p.fillStyle = gap ? 'rgba(0,0,0,0)' : thin ? '#c9eef0' : (b.world?.look ? [b.world.look.ground, b.world.look.light, b.world.look.low, b.world.look.light, b.world.look.rocks] : ['#cdb584', '#efdcae', '#b79c6c', '#e2cc98', '#d6bf8c'])[Math.floor(k * 23 + Math.sin(k * 40)) % 5]
      if (!thin && k < 0.16) p.globalAlpha = 0.45
      p.fillRect(i, 0, 1, 1)
      p.globalAlpha = 1
    }
    const rings = new T.RingGeometry(b.rings[0], b.rings[1], 160, 1).rotateX(-Math.PI / 2)
    const [q, uv] = [rings.getAttribute('position'), rings.getAttribute('uv')]
    for (let i = 0; i < q.count; i++) uv.setXY(i, (Math.hypot(q.getX(i), q.getZ(i)) - b.rings[0]) / (b.rings[1] - b.rings[0]), 0.5)
    const map = textureOf(c)
    map.wrapS = T.ClampToEdgeWrapping
    const m = still(new T.ShaderMaterial({ side: T.DoubleSide, vertexShader: 'varying vec3 own; void main() { own = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: RINGS, uniforms: { drawing: { value: map }, ownSun, rings: { value: new T.Vector2(...b.rings) }, squash: { value: b.gas ?? 1 } } }))
    const o = new T.Mesh(rings, m)
    o.renderOrder = -59
    root.add(o)
    made.push(rings, m, map)
  }
  const fire = b.star ? new T.Mesh(new T.SphereGeometry(5.4, 48, 32), still(new T.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, side: T.BackSide, uniforms: { time, hue, ax, ay, big }, vertexShader: 'varying vec3 eye; void main() { eye = cameraPosition - (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position.z = 0.0; }', fragmentShader: CORONA }))) : null
  const flaming = b.star ? fireOn({ time, hue, eyes: eyes_, tall }) : null
  if (fire && flaming) {
    // the glow lies behind whatever stands on the ball
    fire.renderOrder = -57.8
    root.add(fire, ...flaming.all)
    for (const m of [fire, ...flaming.all]) made.push(m.geometry, m.material)
  }
  // a sunspot, for every place on it where somebody lives: ragged, with a dark middle
  for (const s of b.star ? SITES.filter((s) => s.on === b.id) : []) {
    const roll = dice(11)
    const out = new T.Vector3(...onGlobe(s.lat, s.lon))
    const [u, w] = [new T.Vector3(0, 1, 0).cross(out).normalize(), new T.Vector3()]
    w.crossVectors(out, u)
    ;[[0.085, '#d9480f'], [0.066, '#8a2412'], [0.04, '#2c0b14']].forEach(([wide, color], i) => {
      const n = 44
      const edge = Array.from({ length: n }, (_, k) => { const [a, r] = [(k / n) * Math.PI * 2, (wide as number) * (k % 2 ? 1 : 0.8 + roll() * 0.12) * (1 + 0.16 * Math.sin(k * 0.43 + i))]; return out.clone().addScaledVector(u, Math.cos(a) * r * 1.25).addScaledVector(w, Math.sin(a) * r).normalize() })
      const g = new T.BufferGeometry().setFromPoints(edge.flatMap((p, k) => [out, p, edge[(k + 1) % n]]))
      const m = still(new T.MeshBasicMaterial({ color: color as string, transparent: true, depthWrite: false }))
      const o = new T.Mesh(g, m)
      o.renderOrder = -57.5 + i * 0.1
      mesh.add(o)
      made.push(g, m)
    })
  }
  const to = new T.Vector3()
  if (b.id === 'earth') {
    // clouds, in heaps of a few puffs, more of them where it rains
    const roll = dice(5)
    const [puff, spots] = [new T.IcosahedronGeometry(1, 1), [] as T.Matrix4[]]
    for (let i = 0; i < 46; i++) {
      const [lat, lon] = [(roll() < 0.4 ? roll() * 16 - 8 : (30 + roll() * 32) * (roll() < 0.5 ? -1 : 1)), roll() * 360]
      const [n, lean] = [4 + Math.floor(roll() * 6), roll() * 0.8 - 0.4]
      for (let j = 0; j < n; j++) {
        const [a, o] = [((lat + (j - n / 2) * 2.4 * lean + roll() * 1.6) * Math.PI) / 180, ((lon + ((j - n / 2) * 3.4 + roll()) / Math.cos((lat * Math.PI) / 180)) * Math.PI) / 180]
        const up = new T.Vector3(Math.cos(a) * Math.cos(o), Math.sin(a), -Math.cos(a) * Math.sin(o))
        const r = 0.018 + Math.sin(((j + 0.5) / n) * Math.PI) * 0.026 + roll() * 0.008
        spots.push(new T.Matrix4().compose(up.clone().multiplyScalar(1.02), new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), up), new T.Vector3(r * 1.25, r * 0.34, r)))
      }
    }
    const m = still(new T.MeshLambertMaterial({ color: '#ffffff', flatShading: true }))
    const all = new T.InstancedMesh(puff, m, spots.length)
    spots.forEach((s, i) => all.setMatrixAt(i, s))
    all.name = 'clouds'
    root.add(all)
    made.push(puff, m, all)
  }
  const plain = !b.star && !b.dark
  const puffs = root.children.find((o) => o.name === 'clouds') as T.InstancedMesh | undefined
  return {
    mesh,
    root,
    live(seconds, eyes) {
      time.value = (time.value + seconds) % 20_000
      if (!fire || !flaming) return
      const far = to.copy(eyes).sub(root.position).length() / root.scale.x
      big.value.set(Math.asin(Math.min(1, 1 / Math.max(1.0001, far))), 1 - Math.max(0, Math.min(1, (far - 1.7) / 1.5)))
      eyes_.value.copy(eyes).sub(root.position).divideScalar(root.scale.x).applyQuaternion(spin.copy(root.quaternion).invert())
      tall.value = 1 - big.value.y
      // from far off nobody can tell them apart, and on the ground they would be mountains
      const seen = big.value.x > 0.015 && tall.value > 0.02
      for (const m of flaming.all) m.visible = seen
      if (seen) flaming.sort(eyes_.value, time.value * SPIN)
      // what shines faces whoever looks, and comes along with them by the shortest way: turned from the front anew each time, it would whirl around behind the star
      facing.premultiply(spin.setFromUnitVectors(front.set(0, 0, 1).applyQuaternion(facing), to.normalize())).normalize()
      ax.value.set(1, 0, 0).applyQuaternion(facing)
      ay.value.set(0, 1, 0).applyQuaternion(facing)
    },
    near(angle) {
      // it is a ball from afar, but from low over it one would see its corners
      const next = plain && angle > 0.3 ? (fine ??= new T.SphereGeometry(1, 512, 320)) : g
      if (mesh.geometry !== next) mesh.geometry = next
    },
    drawing: () => material.uniforms.drawing.value as T.Texture,
    clouds(k) {
      if (!puffs) return
      puffs.visible = k > 0.01
      const m = puffs.material as T.MeshLambertMaterial
      if (m.transparent !== k < 1) Object.assign(m, { transparent: k < 1, blending: T.CustomBlending, blendSrc: T.SrcAlphaFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.OneFactor, blendDstAlpha: T.OneMinusSrcAlphaFactor, needsUpdate: true })
      m.opacity = k
    },
    light(sun) {
      material.uniforms.sun?.value.copy(sun)
      ownSun.value.copy(sun).applyQuaternion(spin.copy(root.quaternion).invert())
    },
    redraw(c) {
      material.uniforms.drawing.value.dispose()
      material.uniforms.drawing.value = textureOf(c)
    },
    dispose() {
      material.uniforms.drawing.value.dispose()
      for (const m of made) m.dispose()
    },
  }
}
