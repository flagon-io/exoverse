/** The sky, painted: a deep blue that pales towards the land, with clouds, the sun, the moon and the stars where they really are at this hour. Everything in it is flat and far away, and goes along with whoever looks. */
import * as T from 'three'
import { onGlobe } from '@/rules/space/planets'
import { STARS } from '@/rules/space/stars'
import { type Daylight } from '@/scene/light/daylight'
import { travelling } from '@/game/portal'
import { dice } from '@/rules/base/rough'
import { SPACE } from './air'
import { still } from './land'
import { mix } from '@/engine/paint/solid'

export type Sky = { root: T.Group; /** How far out of the air one is, from 0 to 1: what is left is black, with the stars in it. */ space: (k: number) => void; /** What the hour makes of it; to be followed by cover. */ light: (d: Readonly<Daylight>) => void; /** How much there is of the painted mountains; from the air one sees the real ones. */ thin: (k: number, /** How far below one the clouds are by now, from 0 to 1. */ sunk: number) => void; tick: (at: T.Vector3, seconds: number) => void; /** Draws the mountains: thousandths of a radian over the level, clockwise from the back of the plan, the closest band first. */ ridges: (bands: number[][]) => void; /** How much of the sky is covered, from 0 to 1. */ cover: (k: number) => void; dispose: () => void }
const FAR = 1900

/** The sun as it hangs over the land and over the ship alike: a disc in three rings of its own light. The square it is on reaches from -1 to 1. */
export const sunUniforms = () => ({ warm: { value: new T.Color('#fff6d2') }, on: { value: 1 } })
export const SUN_PAINT = `uniform vec3 warm; uniform float on;
    void main() {
      float r = length(at), w = fwidth(r);
      float body = 1.0 - smoothstep(0.235, 0.235 + w, r);
      float rings = (1.0 - smoothstep(0.38, 0.38 + w, r)) * 0.2 + (1.0 - smoothstep(0.6, 0.6 + w, r)) * 0.14 + (1.0 - smoothstep(0.97, 0.97 + w, r)) * 0.1;
      gl_FragColor = vec4(mix(warm, vec3(1.0, 0.98, 0.88), body * 0.7), max(body, rings) * on);
    }`
export function buildSky(): Sky {
  const root = new T.Group()
  const drift = new T.Group()
  root.add(drift)
  const sky = new T.Color('#c4eef6') // what the mountains are mixed with by day
  const roll = dice(11)
  const plain = { fog: false, depthTest: false, depthWrite: false }
  // three.js draws whatever is transparent after everything solid, and so over it; this blends in with its own turn, behind the world
  const sheer = { ...plain, blending: T.CustomBlending, blendSrc: T.SrcAlphaFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.OneFactor, blendDstAlpha: T.OneMinusSrcAlphaFactor } as const
  const made: { dispose: () => void }[] = []
  // the sky itself: from the haze over the land up to its deepest blue, with a flare around the sun when that is low
  const hues = { low: { value: new T.Color() }, mid: { value: new T.Color() }, top: { value: new T.Color() }, flare: { value: new T.Color() }, much: { value: 0 }, sun: { value: new T.Vector3(0, 1, 0) }, dim: { value: 0 } }
  {
    const g = new T.SphereGeometry(FAR * 1.02, 48, 32)
    const m = still(new T.ShaderMaterial({
      uniforms: hues, side: T.BackSide, ...plain,
      vertexShader: 'varying vec3 way; void main() { way = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: /* glsl */ `
        uniform vec3 low; uniform vec3 mid; uniform vec3 top; uniform vec3 flare; uniform float much; uniform vec3 sun; uniform float dim;
        varying vec3 way;
        void main() {
          vec3 w = normalize(way);
          float k = max(0.0, w.y);
          vec3 c = k < 0.3 ? mix(low, mid, pow(k / 0.3, 0.75)) : mix(mid, top, min(1.0, (k - 0.3) / 0.6));
          // in clean bands around the sun, broad along the land and flat over it
          float side = dot(normalize(vec3(w.x, 0.0001, w.z)), normalize(vec3(sun.x, 0.0001, sun.z))) * 0.5 + 0.5;
          float near = pow(side, 3.0) * exp(-k * 4.2) * 0.75 + exp(-acos(clamp(dot(w, sun), -1.0, 1.0)) * 3.4) * 0.55;
          float bands = smoothstep(0.14, 0.17, near) * 0.22 + smoothstep(0.34, 0.37, near) * 0.24 + smoothstep(0.58, 0.61, near) * 0.24 + near * 0.3;
          gl_FragColor = vec4(mix(c, flare, clamp(bands * much * (1.0 - dim), 0.0, 1.0)), 1.0);
        }`,
    }))
    made.push(g, m)
    const dome = new T.Mesh(g, m)
    dome.renderOrder = -101
    root.add(dome)
  }
  // and what clouds make of it when they close
  const veil = still(new T.MeshBasicMaterial({ color: '#cfe4ee', opacity: 0, side: T.BackSide, ...sheer }))
  {
    const g = new T.SphereGeometry(FAR * 1.01, 24, 12)
    made.push(g, veil)
    const m = new T.Mesh(g, veil)
    m.renderOrder = -98.5
    root.add(m)
  }
  // ---------- stars, which go around with the hours: the bright ones are the real ones, each in its place ----------
  const heaven = new T.Group()
  root.add(heaven)
  const starlight: T.PointsMaterial[] = []
  {
    const at = new T.Vector3()
    const groups: [number[], size: number, k: number][] = [[[], 1.7, 0.55], [[], 3.2, 0.85], [[], 4.6, 1], [[], 6, 1]]
    for (let i = 0; i < 1500; i++) groups[0][0].push(...at.setFromSphericalCoords(FAR, Math.acos(roll() * 2 - 1), roll() * Math.PI * 2).toArray())
    for (const [h, up, bright] of STARS) groups[bright > 1.9 ? 1 : bright > 0.7 ? 2 : 3][0].push(...at.set(...onGlobe(up, h * 15)).multiplyScalar(FAR).toArray())
    for (const [points, size, k] of groups) {
      const g = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(points, 3))
      const m = still(new T.PointsMaterial({ color: mix(new T.Color('#3f2f7a'), new T.Color('#fff8e4'), k), size, sizeAttenuation: false, ...sheer }))
      made.push(g, m)
      starlight.push(m)
      const stars = new T.Points(g, m)
      stars.renderOrder = -100
      stars.frustumCulled = false
      heaven.add(stars)
    }
  }
  // ---------- the sun and the moon, both a good deal larger than life ----------
  /** A disc that faces the middle; light says what of it is seen. */
  const disc = (r: number, order: number, uniforms: Record<string, { value: unknown }>, paint: string) => {
    const g = new T.PlaneGeometry(r * 2, r * 2)
    const m = still(new T.ShaderMaterial({
      uniforms, side: T.DoubleSide, ...sheer,
      vertexShader: 'varying vec2 at; void main() { at = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `varying vec2 at; ${paint}`,
    }))
    made.push(g, m)
    const o = new T.Mesh(g, m)
    o.renderOrder = order
    o.frustumCulled = false
    root.add(o)
    return o
  }
  const sunny = sunUniforms()
  const sun = disc(270, -99.4, sunny, SUN_PAINT)
  const moony = { toSun: { value: new T.Vector3(1, 0, 0) }, on: { value: 1 }, dusk: { value: new T.Color() }, day: { value: 0 } }
  const moon = disc(66, -99.2, moony, `uniform vec3 toSun; uniform float on; uniform float day;
    float spot(vec2 c, float r) { return 1.0 - smoothstep(r, r + 0.02, length(at - c)); }
    void main() {
      float r = length(at), w = fwidth(r);
      vec3 n = vec3(at, sqrt(max(0.0, 1.0 - r * r)));
      float edge = dot(n, toSun);
      float lit = smoothstep(-0.02, 0.02 + fwidth(edge), edge);
      // the seas that make its face
      float seas = max(max(max(spot(vec2(-0.32, 0.4), 0.27), spot(vec2(0.2, 0.32), 0.17)), max(spot(vec2(0.42, 0.12), 0.18), spot(vec2(-0.5, -0.02), 0.24))), max(spot(vec2(-0.18, -0.36), 0.16), spot(vec2(0.62, 0.36), 0.1)));
      float small = max(max(spot(vec2(-0.06, -0.72), 0.09), spot(vec2(0.3, -0.42), 0.07)), spot(vec2(0.05, 0.02), 0.06));
      vec3 c = vec3(0.92, 0.9, 0.78) * (1.0 - 0.24 * seas - 0.12 * small);
      float rim = smoothstep(0.93, 0.95, r) * lit;
      vec3 shade = vec3(0.12, 0.1, 0.24);
      float body = 1.0 - smoothstep(1.0 - w, 1.0, r);
      // by day the dark side is as blue as the sky before it
      gl_FragColor = vec4(mix(shade, c * (1.0 - 0.2 * rim), lit), body * on * mix(mix(0.55, 0.0, day), mix(1.0, 0.62, day), lit));
    }`)
  // ---------- clouds: great soft heaps, each puff with a crisp edge on top that fades towards its foot ----------
  const heaps = paintClouds()
  made.push(heaps)
  const white = still(new T.MeshBasicMaterial({ map: heaps, side: T.DoubleSide, ...sheer }))
  made.push(white)
  const clouds: T.Object3D[] = []
  {
    const N = 30
    for (let i = 0; i < N; i++) {
      // towers low over the land, and small flat ones up high
      const low = i % 3 !== 0
      const size = low ? 620 + roll() * 620 : 300 + roll() * 260
      const g = new T.PlaneGeometry(size, size * 0.5).translate(0, size * 0.2, 0)
      const kind = low ? Math.floor(roll() * 4) : 4 + Math.floor(roll() * 2)
      const uv = g.getAttribute('uv')
      const flip = roll() < 0.5
      for (let k = 0; k < 4; k++) uv.setXY(k, ((kind % 2) + (flip ? 1 - uv.getX(k) : uv.getX(k))) / 2, (Math.floor(kind / 2) + 1 - uv.getY(k)) / 3)
      made.push(g)
      const face = new T.Mesh(g, white)
      face.renderOrder = -98 + (low ? 1 : 0) + i * 0.02
      const o = new T.Group().add(face)
      o.position.setFromSphericalCoords(FAR, Math.PI / 2 - (low ? 0.01 + roll() * 0.13 : 0.34 + roll() * 0.6), (i / N) * Math.PI * 2 * 1.618 * 4)
      o.lookAt(0, 0, 0)
      drift.add(o)
      clouds.push(o)
    }
  }
  const shades = { night: ['#4a4f9a', '#33386c'], low: ['#ffc9a8', '#b48aa8'], day: ['#ffffff', '#dfe7f0'] }
  const [bright, heavy] = [new T.Color(), new T.Color()]
  const [veils, rocks] = [{ night: new T.Color('#1a2140'), day: new T.Color('#cfe4ee') }, { night: new T.Color('#3a3f86'), low: new T.Color('#e0a59c') }]
  const tone = new T.Color()
  let night = 0
  let low_ = 0
  let space = 0
  const black = new T.Color(SPACE)
  const facing = new T.Matrix4()
  const ORIGIN = new T.Vector3()
  const range = new T.Group()
  root.add(range)
  const clear = () => {
    range.children.forEach((o) => (o as T.Mesh).geometry.dispose())
    range.clear()
  }
  // the further away, the paler
  const layers = [0.2, 0.12, 0.06].map((k, i) => {
    const line = still(new T.LineBasicMaterial({ color: mix(sky, new T.Color('#2f5580'), 0.6 - i * 0.16), ...plain }))
    made.push(line)
    const color = mix(sky, new T.Color('#3f6fa0'), 0.25 + k * 2.4)
    const face = still(new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, ...sheer }))
    made.push(face)
    return { face, line, color }
  })
  return {
    root,
    thin(k, sunk) {
      // they go down as one climbs, turned to whoever looks, and are gone by the time they would lie on the land
      if (sunk !== low_) for (const c of clouds) {
        c.position.y = (c.userData.y ??= c.position.y) - sunk * 900
        c.quaternion.setFromRotationMatrix(facing.lookAt(ORIGIN, c.position, c.up))
      }
      low_ = sunk
      const left = 1 - Math.max(0, Math.min(1, (sunk - 0.25) / 0.6))
      // they gather and melt away, and never just appear
      for (const c of clouds) {
        const { there, wanted = 1 } = c.userData
        const next = there === undefined || travelling() ? wanted : there + (wanted - there) * 0.012
        c.userData.there = next
        c.scale.setScalar(Math.max(0.001, next * left))
        c.visible = next * left > 0.02
      }
      range.visible = k > 0.02
      for (const l of layers) l.face.opacity = k
      range.children.forEach((o) => { if (o instanceof T.LineSegments) o.visible = k > 0.6 })
    },
    light(d) {
      const low = Math.max(0, 1 - Math.abs(d.up - 1) / 9) // while the sun is close to the horizon
      Object.assign(hues.low, { value: d.hue.low }); Object.assign(hues.mid, { value: d.hue.mid }); Object.assign(hues.top, { value: d.hue.top }); Object.assign(hues.flare, { value: d.hue.flare })
      hues.much.value = d.hue.much * (1 - space)
      if (space) for (const [k, u] of [['low', hues.low], ['mid', hues.mid], ['top', hues.top]] as const) u.value = d.hue[k].clone().lerp(black, space)
      hues.sun.value.copy(d.sun)
      for (const [o, way] of [[sun, d.sun], [moon, d.moon]] as const) { o.position.copy(way).multiplyScalar(FAR); o.lookAt(root.position) }
      sun.visible = d.up > -9
      sunny.warm.value.copy(d.hue.flare)
      moon.visible = d.moonUp > -5
      moony.day.value = d.day
      // which side of it is lit, as it hangs there: it is turned to whoever looks
      moony.toSun.value.copy(d.sun).applyQuaternion(moon.quaternion.clone().invert())
      heaven.quaternion.copy(d.stars)
      night = 1 - Math.max(0, Math.min(1, (d.up + 11) / 8))
      const of = (i: number, out: T.Color) => out.set(shades.night[i]).lerp(tone.set(shades.day[i]), d.day).lerp(tone.set(shades.low[i]), low * 0.8)
      of(0, bright)
      of(1, heavy)
      veil.color.copy(veils.night).lerp(veils.day, d.day)
      tone.copy(rocks.night).lerp(new T.Color('#ffffff'), d.day).lerp(rocks.low, low * 0.6)
    },
    cover(k) {
      const gone = 1 - Math.max(0, Math.min(1, (k - 0.55) * 2.2))
      for (const m of starlight) { m.opacity = Math.max(night * gone, space); m.visible = m.opacity > 0.01 }
      hues.dim.value = (1 - gone) * 0.75
      sunny.on.value = 0.15 + 0.85 * gone
      moony.on.value = 0.2 + 0.8 * gone
      veil.opacity = Math.max(0, Math.min(1, (k - 0.3) * 1.35)) * 0.72
      white.color.copy(bright).lerp(heavy, Math.max(0, Math.min(1, (k - 0.4) * 1.6)))
      for (const l of layers) l.face.color.copy(tone).multiply(new T.Color('#ffffff').lerp(heavy, Math.max(0, Math.min(1, (k - 0.4) * 1.6)) * 0.4))
      // every other one first, so that they stay spread over the whole sky
      clouds.forEach((c, i) => (c.userData.wanted = +(((i * 7) % clouds.length) / clouds.length < 0.35 + k * 0.7)))
    },
    space(k) { space = k },
    ridges(bands) {
      clear()
      bands.forEach((band, b) => {
        const n = band.length
        // a little higher than they are, the way anyone would draw them
        // without the needles that a single wrong height somewhere makes
        const usual = band.map((_, i) => Array.from({ length: 25 }, (_, k) => band[(i + k - 12 + n) % n]).sort((p, q) => p - q)[14])
        const up = band.map((v, i) => (Math.min(v, Math.max(12, usual[i] * 1.6)) / 1000) * 1.7)
        if (Math.max(...up) < 0.006) return
        const at = (i: number, angle: number) => new T.Vector3(Math.sin((i / n) * Math.PI * 2) * FAR, Math.tan(angle) * FAR, -Math.cos((i / n) * Math.PI * 2) * FAR)
        const crest = Math.max(0.05, Math.max(...up) * 0.62)
        const [faces, lines, colors]: [T.Vector3[], T.Vector3[], number[]] = [[], [], []]
        for (let i = 0; i < n; i++) {
          // whatever lies lower than one stands is somewhere in the haze
          const [p, q] = [Math.max(0, up[i]), Math.max(0, up[(i + 1) % n])]
          if (!p && !q) continue
          // lit where it climbs towards the sun and in the shade behind, with snow on the highest of it; the foot is lost in the haze
          const slope = Math.max(-1, Math.min(1, (q - p) * 90))
          const rock = mix(layers[b].color, slope > 0 ? new T.Color('#a9c4dc') : new T.Color('#2b4c78'), Math.abs(slope) * 0.38)
          const snow = mix(rock, new T.Color('#f6fafd'), slope > 0 ? 0.8 : 0.5)
          const ragged = (v: number, j: number) => v * (0.74 + 0.1 * Math.sin(j * 1.9) + 0.06 * Math.sin(j * 4.3))
          const [s, u] = [p > crest ? ragged(p, i) : p, q > crest ? ragged(q, i + 1) : q]
          const band = (y0: number, y1: number, y2: number, y3: number, top: T.Color, low: T.Color, k: number) => {
            faces.push(at(i, y0), at(i + 1, y1), at(i + 1, y2), at(i, y0), at(i + 1, y2), at(i, y3))
            for (const [o, solid] of [[top, 1], [top, 1], [low, k], [top, 1], [low, k], [low, k]] as [T.Color, number][]) colors.push(o.r, o.g, o.b, solid)
          }
          if (s < p || u < q) band(p, q, u, s, snow, snow, 1)
          band(s, u, 0, 0, rock, rock, 0)
          lines.push(at(i, p), at(i + 1, q))
        }
        const [face, line] = [new T.Mesh(new T.BufferGeometry().setFromPoints(faces).setAttribute('color', new T.Float32BufferAttribute(colors, 4)), layers[b].face), new T.LineSegments(new T.BufferGeometry().setFromPoints(lines), layers[b].line)]
        face.renderOrder = -90 - b * 2
        line.renderOrder = face.renderOrder + 1
        face.frustumCulled = line.frustumCulled = false
        range.add(face, line)
      })
    },
    tick(at, seconds) {
      root.position.copy(at)
      drift.rotation.y += seconds * 0.0012
    },
    dispose() {
      root.removeFromParent()
      clear()
      for (const m of made) m.dispose()
    },
  }
}

/** Six clouds on one sheet: four towers and two flat ones. */
function paintClouds() {
  const [W, H] = [1024, 512]
  const canvas = document.createElement('canvas')
  Object.assign(canvas, { width: W * 2, height: H * 3 })
  const page = canvas.getContext('2d')!
  const roll = dice(37)
  for (let n = 0; n < 6; n++) {
    const one = document.createElement('canvas')
    Object.assign(one, { width: W, height: H })
    const p = one.getContext('2d')!
    const flat = n > 3
    const foot = H * (flat ? 0.7 : 0.86)
    const [mid, half] = [W * (0.44 + roll() * 0.12), W * (flat ? 0.27 : 0.24 + roll() * 0.07)]
    const tall = H * (flat ? 0.2 : 0.46 + roll() * 0.14)
    const lean = (roll() - 0.5) * 0.8
    type Puff = { x: number; y: number; r: number }
    const heap: Puff[] = []
    // a few great swellings, one or two of them towering, and small ones all over their edges
    const peaks = Array.from({ length: flat ? 2 : 3 }, (_, i) => ({ u: (i - 1) * 0.55 + (roll() - 0.5) * 0.4, high: i === 1 ? 1 : 0.4 + roll() * 0.35 }))
    for (const { u, high } of peaks) {
      const steps = flat ? 2 : 4
      for (let k = 0; k < steps; k++) {
        const up = k / (steps - 1)
        heap.push({ x: mid + u * half + lean * tall * up * high * 0.5 + (roll() - 0.5) * 34, y: foot - 40 - up * tall * high, r: (flat ? 66 : 104) * (1 - up * 0.42) * (0.85 + roll() * 0.3) })
      }
    }
    for (let i = 0; i < 6; i++) heap.push({ x: mid + ((i / 5) * 2 - 1) * half * 1.12, y: foot - 26 - roll() * 16, r: 44 + roll() * 40 })
    const great = [...heap]
    for (const g of great) for (let i = 0; i < 5; i++) {
      const a = -Math.PI * (0.02 + roll() * 0.96)
      heap.push({ x: g.x + Math.cos(a) * g.r * 0.86, y: g.y + Math.sin(a) * g.r * 0.86, r: g.r * (0.16 + roll() ** 2 * 0.34) })
    }
    const shape = (all: Puff[], dx = 0, dy = 0, k = 1) => {
      const path = new Path2D()
      for (const { x, y, r } of all) { path.moveTo(x + r * dx + r * k, y + r * dy); path.arc(x + r * dx, y + r * dy, r * k, 0, Math.PI * 2) }
      return path
    }
    p.fillStyle = '#ffffff'
    p.fill(shape(heap))
    p.save()
    p.clip(shape(heap))
    // each swelling has a side away from the sun, in one clean tone with a soft inner edge, the ones in front over those behind
    for (const g of [...great].sort((a, b) => a.y - b.y)) {
      p.save()
      p.clip(shape([g]))
      p.fillStyle = '#ffffff'
      p.fill(shape([g], -0.1, -0.12, 1.02))
      const tone = p.createRadialGradient(g.x - g.r * 0.34, g.y - g.r * 0.42, g.r * 0.86, g.x - g.r * 0.34, g.y - g.r * 0.42, g.r * 1.42)
      tone.addColorStop(0, 'rgba(188,222,242,0)')
      tone.addColorStop(0.09, 'rgba(203,230,246,0.95)')
      tone.addColorStop(1, 'rgba(164,206,234,1)')
      p.fillStyle = tone
      p.fillRect(g.x - g.r, g.y - g.r, g.r * 2, g.r * 2)
      p.restore()
    }
    // and all of it stands in its own shade
    const low = heap.filter((q) => q.y > foot - 110).map((q) => ({ x: q.x + 14, y: q.y + q.r * 0.75 + 14, r: q.r * 0.9 }))
    p.fillStyle = 'rgba(172,211,237,0.75)'
    p.fill(shape(low))
    p.restore()
    // wisps to both sides, blown out by the wind
    for (const way of [-1, 1]) for (let i = 0; i < 2; i++) {
      const [from, y] = [mid + way * half * 0.7, foot - 4 - i * 26 - roll() * 10]
      const [long, thick] = [half * (0.7 + roll() * 0.8), 8 + roll() * 8]
      p.fillStyle = i ? '#ffffff' : '#dceffa'
      p.beginPath()
      p.moveTo(from - way * 40, y)
      p.quadraticCurveTo(from + way * long * 0.4, y - thick * 1.6, from + way * long, y - 3)
      p.quadraticCurveTo(from + way * long * 0.4, y + thick, from - way * 40, y)
      p.fill()
    }
    // the foot is lost in the haze
    p.globalCompositeOperation = 'destination-in'
    const fade = p.createLinearGradient(0, foot - 70, 0, foot + 26)
    fade.addColorStop(0, '#000')
    fade.addColorStop(1, 'rgba(0,0,0,0)')
    p.fillStyle = fade
    p.fillRect(0, 0, W, H)
    page.drawImage(one, (n % 2) * W, Math.floor(n / 2) * H)
  }
  // where there is nothing it is white too, or every edge would get a dark rim
  const all = page.getImageData(0, 0, canvas.width, canvas.height)
  for (let i = 0; i < all.data.length; i += 4) if (all.data[i + 3] < 8) all.data[i] = all.data[i + 1] = all.data[i + 2] = 255
  const map = new T.DataTexture(new Uint8Array(all.data.buffer), canvas.width, canvas.height)
  Object.assign(map, { colorSpace: T.SRGBColorSpace, magFilter: T.LinearFilter, minFilter: T.LinearMipmapLinearFilter, generateMipmaps: true, anisotropy: 4, needsUpdate: true })
  return map
}
