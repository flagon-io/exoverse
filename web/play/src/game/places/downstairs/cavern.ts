/** The cavern that Downstairs is in: rock lit from below, a sea of lava that breaks and closes again, falls of it, what burns in the ceiling, and everything that rises. */
import * as T from 'three'
import { dice } from '@/rules/base/rough'
import { COURT, FALLS, GATE, HEART, LAVA, OPEN, PLATEAU, REACH, RINGS, RIVER, spot, STAIRS, STEPS, WELL, WIDE } from '@/rules/places/downstairs'
import { made } from '@/engine/paint/finishes'
import { still } from '@/scene/earth/land'
import type { Corner, Solid } from '@/engine/paint/solid'
import type { Stage } from '@/game/places/towns'
import { paint, Pile, posed, troupe } from '@/scene/kit/kit'

/** What everything down here goes by. stir: how much whoever sleeps down there moves, from 0 to 1. flash: where it lights up over there, and how much. */
export const CLOCK = { time: { value: 0 }, stir: { value: 0 }, flash: { value: new T.Vector4(0, 900, -3000, 0) } }
const HOT_LIGHT = /* glsl */ `
  varying vec3 downAt; uniform vec4 flash; uniform float stir;
  vec3 fromBelow(vec3 paint, vec3 n, float much) {
    vec2 to = vec2(${HEART[0].toFixed(1)}, ${(HEART[1] - 160).toFixed(1)}) - downAt.xz;
    float r = length(downAt.xz - vec2(${HEART[0].toFixed(1)}, ${HEART[1].toFixed(1)}));
    float cold = smoothstep(${(WELL.rim + 6).toFixed(1)}, ${(WELL.rim - 14).toFixed(1)}, r) * smoothstep(${(WELL.y + 130).toFixed(1)}, ${(WELL.y + 10).toFixed(1)}, downAt.y);
    vec3 l = normalize(vec3(to / max(1.0, length(to)) * 0.8, -0.6));
    float e = dot(n, l);
    // three shades and nothing in between, as wide as a pixel
    float w = fwidth(e) + 0.004;
    float k = 0.5 * smoothstep(0.16 - w, 0.16 + w, e) + 0.5 * smoothstep(0.56 - w, 0.56 + w, e);
    float low = clamp(1.0 - (downAt.y - ${LAVA.toFixed(1)}) / 1800.0, 0.16, 1.0);
    vec3 warm = vec3(1.0, 0.30, 0.07) * (k * low * 2.4 + 0.10) * (1.0 + stir * 0.35);
    // right over the lava there is nothing that isn't red
    float close = 1.0 - (downAt.y - ${LAVA.toFixed(1)}) / 46.0;
    warm += vec3(1.0, 0.24, 0.04) * (0.7 * step(0.0, close) + 0.9 * step(0.55, close)) * step(downAt.y, ${(LAVA + 60).toFixed(1)});
    vec3 ice = vec3(0.30, 0.78, 1.15) * (0.55 + 0.9 * smoothstep(-0.1, 0.3, -n.y + 0.3));
    vec3 far = (vec3(downAt) - flash.xyz) / 900.0;
    float bolt = flash.w * exp(-dot(far, far));
    return paint * (mix(warm, ice, cold) * much + vec3(1.0, 0.42, 0.36) * (step(0.12, bolt) * 0.6 + step(0.4, bolt) * 0.9) * flash.w);
  }`
/** For whatever stands down here: its paint, lit by the sea. Goes in as `dress`. */
export const glowing = (much = 1) => <M extends T.MeshLambertMaterial>(m: M): M => {
  const before = m.onBeforeCompile
  const key = m.customProgramCacheKey()
  m.onBeforeCompile = (shader, r) => {
    before.call(m, shader, r)
    Object.assign(shader.uniforms, { flash: CLOCK.flash, stir: CLOCK.stir })
    shader.vertexShader = `varying vec3 downAt;\n${shader.vertexShader.replace('#include <project_vertex>', 'downAt = (modelMatrix * vec4(transformed, 1.0)).xyz;\n#include <project_vertex>')}`
    shader.fragmentShader = `${HOT_LIGHT}\n${shader.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\ntotalEmissiveRadiance += fromBelow(diffuseColor.rgb, inverseTransformDirection(normalize(normal), viewMatrix), ${much.toFixed(3)});`)}`
  }
  m.customProgramCacheKey = () => `${key} below ${much}`
  return m
}

const NOISE = /* glsl */ `
  vec2 h2(vec2 p) { p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3))); return fract(sin(p) * 43758.5453); }
  float h1(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
  float n1(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + vec2(1, 1)), f.x), f.y); }`
/** Swells that take their time: it is stone, after all. */
const SWELL = /* glsl */ `
  float swell(vec2 p, float t, float stir) {
    float a = sin(dot(p, vec2(0.0062, 0.0107)) + t * 0.42) * 5.5 + sin(dot(p, vec2(-0.0131, 0.0072)) + t * 0.55) * 3.0 + sin(dot(p, vec2(0.0236, -0.0181)) - t * 0.8) * 1.2;
    return a * (1.0 + stir * 2.2);
  }`
function sea() {
  // as fine as it has to be close by, and all the way out to where nobody sees an end
  const [around, points, index]: [number, number[], number[]] = [160, [], []]
  const out = [0]
  for (let r = 190; r < 11_000; r *= r < 1500 ? 1.075 : 1.16) out.push(r)
  for (const r of out) for (let i = 0; i < around; i++) { const [x, z] = spot((i / around) * Math.PI * 2, r); points.push(x, 0, z) }
  for (let j = 1; j < out.length - 1; j++) for (let i = 0; i < around; i++) { const [a, b] = [j * around + i, j * around + ((i + 1) % around)]; index.push(a, a + around, b, b, a + around, b + around) }
  const g = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(points, 3)).setIndex(index)
  const m = still(new T.ShaderMaterial({
    fog: true, uniforms: { ...T.UniformsUtils.clone(T.UniformsLib.fog), time: CLOCK.time, stir: CLOCK.stir },
    vertexShader: `uniform float time, stir; varying vec2 at; varying float lift;\n#include <fog_pars_vertex>\n${SWELL}\nvoid main() { at = position.xz; lift = swell(at, time, stir); vec4 mvPosition = modelViewMatrix * vec4(position.x, ${LAVA.toFixed(1)} + lift, position.z, 1.0); gl_Position = projectionMatrix * mvPosition; \n#include <fog_vertex>\n}`,
    fragmentShader: /* glsl */ `uniform float time, stir; varying vec2 at; varying float lift;
      #include <fog_pars_fragment>
      ${NOISE}
      // how far it is to the edge of one's own plate, and whose plate it is
      vec3 plates(vec2 p, float t) {
        vec2 i = floor(p), f = fract(p); float a = 9.0, b = 9.0; vec2 who;
        for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(x, y); vec2 o = h2(i + g); o = 0.5 + 0.36 * sin(t * 0.16 + 6.2831 * o); vec2 d = g + o - f; float l = dot(d, d); if (l < a) { b = a; a = l; who = i + g; } else if (l < b) b = l; }
        return vec3(sqrt(b) - sqrt(a), who);
      }
      void main() {
        float px = max(length(fwidth(at)), 0.001);
        vec2 drift = at + vec2(sin(at.y * 0.004 + time * 0.03), cos(at.x * 0.005 - time * 0.025)) * 34.0 + vec2(0.0, time * 1.6);
        // some of it is always open: there it is as bright as it gets, and slowly somewhere else
        float open = n1(drift / 520.0 + vec2(time * 0.006, 3.0)) * 0.65 + n1(drift / 170.0 - vec2(0.0, time * 0.012)) * 0.35 + stir * 0.12;
        vec3 big = plates(drift / 132.0, time), small = plates(drift / 37.0 + 7.0, time * 1.3);
        float w = px / 132.0, v = px / 37.0;
        float age = h1(big.yz) * 0.6 + open * 0.8;
        float gap = 0.05 + 0.20 * smoothstep(0.55, 1.0, age), crack = 0.02 + 0.10 * smoothstep(0.45, 0.95, age);
        float a = 1.0 - smoothstep(gap - w, gap + w, big.x), b = (1.0 - smoothstep(crack - v, crack + v, small.x)) * step(0.52, age);
        float core = 1.0 - smoothstep(gap * 0.42 - w, gap * 0.42 + w, big.x);
        // too far off to tell one crack from another there is only what they come to
        float blur = smoothstep(0.25, 0.9, v), haze = smoothstep(0.3, 1.0, w);
        b = mix(b, crack * 1.6 * step(0.52, age), blur); a = mix(a, gap * 1.5, haze); core = mix(core, gap * 0.5, haze);
        vec3 crust = mix(vec3(0.105, 0.022, 0.028), vec3(0.20, 0.040, 0.030), step(0.5, h1(big.yz + 4.0)));
        crust = mix(crust, vec3(0.42, 0.075, 0.030), smoothstep(0.70, 0.72, age));
        vec3 c = mix(crust, vec3(0.92, 0.17, 0.018), max(a, b));
        c = mix(c, vec3(1.0, 0.56, 0.08), core);
        float melt = smoothstep(0.71, 0.715 + px * 0.0006, open), white = smoothstep(0.80, 0.805 + px * 0.0006, open);
        float curl = n1(drift / 46.0 + vec2(n1(drift / 60.0) * 3.0, time * 0.05));
        vec3 pool = mix(vec3(0.95, 0.24, 0.02), vec3(1.0, 0.50, 0.05), mix(smoothstep(0.5, 0.5 + px * 0.05 + 0.01, curl), 0.5, smoothstep(6.0, 30.0, px)));
        c = mix(c, mix(pool, vec3(1.0, 0.80, 0.30), white), melt);
        // the crest of a wave is thinner
        c += vec3(0.16, 0.030, 0.0) * step(4.4, lift);
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  }))
  const o = new T.Mesh(g, m)
  o.frustumCulled = false
  return o
}

/** Along the profile of the shaft, over every ring on its way: how far out, and how high. */
function profile(top: number): [r: number, y: number][] {
  const p: [number, number][] = [[1560, top + 60], [1500, top], [1452, top - 60], [1441, RINGS[0].y + 6]]
  for (const [i, o] of RINGS.entries()) p.push([o.to - 1, o.y + 1.4], [o.from, o.y + 1.4], [o.from - 5, o.y - 8], [o.from - 7, (RINGS[i + 1]?.y ?? LAVA) + 5])
  return [...p, [628, LAVA - 6]]
}
function falls(root: T.Object3D) {
  const [points, uv, index]: [number[], number[], number[]] = [[], [], []]
  const strip = (way: Corner[], side: (i: number) => Corner, wide: number[]) => {
    let long = 0
    const from = points.length / 3
    way.forEach((p, i) => {
      if (i) long += Math.hypot(p[0] - way[i - 1][0], p[1] - way[i - 1][1], p[2] - way[i - 1][2])
      const [n, w] = [side(i), wide[i]]
      for (const k of [-1, -0.5, 0, 0.5, 1]) { const b = (1 - k * k) * w * 0.16; points.push(p[0] + n[0] * k * w, p[1] + (i > 1 ? b * 0.2 : 0), p[2] + n[2] * k * w); uv.push(k * w, long) }
      if (i) for (let k = 0; k < 4; k++) { const [a, b] = [from + (i - 1) * 5 + k, from + i * 5 + k]; index.push(a, b, a + 1, a + 1, b, b + 1) }
    })
  }
  const mid = (FALLS.from + FALLS.to) / 2
  for (const [a, top, half] of [[mid, 330, 0], [-mid, 300, 0], [1.14, 520, 46], [-1.2, 480, 52], [1.62, 640, 60], [-1.66, 700, 44], [1.98, 420, 40], [-1.96, 560, 56]]) {
    const p = profile(top)
    strip(p.map(([r, y]): Corner => { const [x, z] = spot(a, r); return [x, y, z] }), () => [Math.cos(a), 0, -Math.sin(a)], p.map(([r]) => (half ? half * (0.7 + r / 4000) : ((FALLS.to - FALLS.from) / 2) * r - 1)))
  }
  // and those out at sea, that come out of the ceiling and never seem to get down
  for (const [x, z, w, top] of [[-2100, -5200, 130, 1500], [1500, -6400, 190, 1500], [3300, -3900, 100, 1300], [-3700, -3300, 90, 1300], [200, -7600, 260, 1600]]) {
    const n = Math.hypot(x, z)
    strip([[x, top, z], [x, top * 0.4, z], [x, -100, z], [x, LAVA - 5, z]], () => [-z / n, 0, x / n], [w * 0.7, w * 0.8, w, w * 1.5])
  }
  const g = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(points, 3)).setAttribute('uv', new T.Float32BufferAttribute(uv, 2)).setIndex(index)
  const m = still(new T.ShaderMaterial({
    fog: true, side: T.DoubleSide, uniforms: { ...T.UniformsUtils.clone(T.UniformsLib.fog), time: CLOCK.time },
    vertexShader: 'varying vec2 at;\n#include <fog_pars_vertex>\nvoid main() { at = uv; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition;\n#include <fog_vertex>\n}',
    fragmentShader: /* glsl */ `uniform float time; varying vec2 at;
      #include <fog_pars_fragment>
      ${NOISE}
      void main() {
        float px = max(fwidth(at.x), 0.001), far = smoothstep(8.0, 60.0, px);
        // long tongues, some faster than others, and dark rags of crust in between
        float lane = floor(at.x / 17.0), run = at.y - time * (52.0 + 26.0 * h1(vec2(lane, 2.0)));
        float n = n1(vec2(at.x / 9.0, run / 74.0)), m = n1(vec2(at.x / 21.0 + 9.0, (at.y - time * 44.0) / 130.0));
        float w = 0.02 + px * 0.012;
        vec3 c = mix(vec3(0.90, 0.16, 0.015), vec3(1.0, 0.40, 0.03), mix(smoothstep(0.42 - w, 0.42 + w, n), 0.6, far));
        c = mix(c, vec3(1.0, 0.76, 0.24), mix(smoothstep(0.66 - w, 0.66 + w, n * 0.7 + m * 0.4), 0.22, far));
        c = mix(c, vec3(0.30, 0.045, 0.02), smoothstep(0.80 - w, 0.80 + w, m) * (1.0 - far));
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  }))
  const o = new T.Mesh(g, m)
  o.frustumCulled = false
  root.add(o)
}

/** All the ink there is, on its way to everybody who has to sign something. */
function inkRiver(root: T.Object3D) {
  const [points, uv, index]: [number[], number[], number[]] = [[], [], []]
  const n = 90
  for (let i = 0; i <= n; i++) for (const r of [RIVER.from - 0.5, RIVER.to + 0.5]) { const a = -OPEN + (i / n) * OPEN * 2; const [x, z] = spot(a, r); points.push(x, RIVER.y, z); uv.push(a * 1097, r) }
  for (let i = 0; i < n; i++) { const o = i * 2; index.push(o, o + 1, o + 2, o + 2, o + 1, o + 3) }
  const g = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(points, 3)).setAttribute('uv', new T.Float32BufferAttribute(uv, 2)).setIndex(index)
  const m = still(new T.ShaderMaterial({
    fog: true, side: T.DoubleSide, uniforms: { ...T.UniformsUtils.clone(T.UniformsLib.fog), time: CLOCK.time },
    vertexShader: 'varying vec2 at;\n#include <fog_pars_vertex>\nvoid main() { at = uv; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition;\n#include <fog_vertex>\n}',
    fragmentShader: /* glsl */ `uniform float time; varying vec2 at;
      #include <fog_pars_fragment>
      ${NOISE}
      void main() {
        float px = max(length(fwidth(at)), 0.001), far = smoothstep(1.5, 7.0, px);
        vec2 p = vec2((at.x - time * 5.5) / 30.0, at.y / 5.2);
        p.y += (n1(vec2(at.x - time * 4.0, at.y) / 17.0) - 0.5) * 2.4;
        float n = n1(p), w = 0.012 + px * 0.05;
        // black, with the fire above it in long thin lines
        vec3 c = mix(vec3(0.012, 0.007, 0.022), vec3(0.055, 0.026, 0.075), smoothstep(0.44 - w, 0.44 + w, n));
        c = mix(c, vec3(0.62, 0.15, 0.05), (1.0 - smoothstep(0.022, 0.022 + w, abs(n - 0.66))) * (1.0 - far));
        c = mix(c, vec3(1.0, 0.52, 0.16), (1.0 - smoothstep(0.008, 0.008 + w, abs(n - 0.80))) * (1.0 - far));
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  }))
  const o = new T.Mesh(g, m)
  o.frustumCulled = false
  root.add(o)
}

export const [BLACK, ROCK, RUSTY, LIP, FAR] = ['#2c171f', '#3b1c22', '#4f2324', '#6a3430', '#321820'].map(paint)
const smooth = (a: number, b: number, v: number) => { const k = Math.max(0, Math.min(1, (v - a) / (b - a))); return k * k * (3 - 2 * k) }
/** What the floor of each ring is of. */
const GROUND = [made('ashlar', '#4a2a30', { size: 5, wear: 3 }), made('strata', '#3a2626', { size: 3, wear: 2 }), made('rubble', '#43303a', { size: 3, wear: 2 }), made('concrete', '#4c3438', { size: 5, wear: 3 }), made('hex', '#5a3030', { size: 8, wear: 2 }), made('plates', '#3c2a34', { size: 5, wear: 1 })]
/** The rock itself: rings with a cliff under each, cut into columns, and a wall behind them that goes up until it is the ceiling. */
export function rock(s: Stage) {
  const roll = dice(66)
  const cliffs = [new Pile(), new Pile(), new Pile(), new Pile()]
  const side = (a: number) => cliffs[Math.min(3, Math.floor(((a + OPEN) / (OPEN * 2)) * 4))]
  const p3 = (a: number, r: number, y: number): Corner => { const [x, z] = spot(a, r); return [x, y, z] }
  const shades = [BLACK, ROCK, ROCK, RUSTY]
  const step = (a: number) => (Math.abs(a) < REACH ? 0.0112 : 0.03)
  const inFall = (a: number, b: number) => Math.max(Math.abs(a), Math.abs(b)) > FALLS.from && Math.min(Math.abs(a), Math.abs(b)) < FALLS.to
  const cuts: number[] = []
  for (let a = -OPEN; a < OPEN; a += step(a)) cuts.push(a)
  cuts.push(OPEN)
  for (const sign of [-1, 1]) for (const f of [FALLS.from, FALLS.to]) { const i = cuts.reduce((best, v, k) => (Math.abs(v - sign * f) < Math.abs(cuts[best] - sign * f) ? k : best), 0); cuts[i] = sign * f }
  for (const pile of cliffs) pile.put((q) => {
    for (let n = 0; n < cuts.length - 1; n++) {
      const [a, b] = [cuts[n], cuts[n + 1]]
      if (side((a + b) / 2) !== pile) continue
      const fall = inFall((a + b) / 2, (a + b) / 2)
      for (const [i, o] of RINGS.entries()) {
        const low = RINGS[i + 1]?.y ?? LAVA - 30
        const near = Math.abs(a) < REACH
        if (!fall) {
          const under = STAIRS[i - 1]
          // the river has a bed of its own
          for (const [r0, r1, y] of i === 2 ? [[o.from, RIVER.from, o.y], [RIVER.to, o.to, o.y]] : [[o.from, o.to, o.y]]) { const m = near ? GROUND[i] : ROCK; /* under the next cliff, but not out over the river */ const r2 = r1 === RIVER.from ? r1 : r1 + 9; q.triangles([p3(a, r0, y), p3(a, r2, y), p3(b, r2, y), p3(a, r0, y), p3(b, r2, y), p3(b, r0, y)], m) }
          if (i === 2) for (const r of [RIVER.from, RIVER.to]) q.triangles([p3(a, r, o.y), p3(b, r, o.y), p3(b, r, o.y - 8), p3(a, r, o.y), p3(b, r, o.y - 8), p3(a, r, o.y - 8)], BLACK)
          void under
          // the lip stands out over everything below it
          q.triangles([p3(a, o.from, o.y), p3(b, o.from, o.y), p3(b, o.from, o.y - 3.4), p3(a, o.from, o.y), p3(b, o.from, o.y - 3.4), p3(a, o.from, o.y - 3.4)], LIP)
          q.triangles([p3(a, o.from, o.y - 3.4), p3(b, o.from, o.y - 3.4), p3(b, o.from + 9, o.y - 3.4), p3(a, o.from, o.y - 3.4), p3(b, o.from + 9, o.y - 3.4), p3(a, o.from + 9, o.y - 3.4)], BLACK)
          q.line(p3(a, o.from, o.y), p3(b, o.from, o.y)); q.line(p3(a, o.from, o.y - 3.4), p3(b, o.from, o.y - 3.4))
        }
        // columns: each stands a little further out or in than the one next to it, and some have lost their top
        const [d, m] = [1.2 + roll() * 7, (a + b) / 2]
        const top = o.y - 3.4 - (roll() < 0.3 ? roll() * 18 : 0)
        const c = shades[Math.floor(roll() * 4)]
        const deep = Math.min(d, 1.2 + roll() * 7)
        const [e, f, g] = [p3(a, o.from + d, 0), p3(m, o.from + deep - 1, 0), p3(b, o.from + d, 0)]
        const up = (p: Corner, y: number): Corner => [p[0], y, p[2]]
        const mid = low + (top - low) * (0.3 + roll() * 0.4)
        for (const [u, v, k] of [[e, f, 1], [f, g, 0.82]] as const) { const t = c.clone().multiplyScalar(k); q.triangles([up(u, top), up(v, top), up(v, mid), up(u, top), up(v, mid), up(u, mid)], t); const w = t.clone().multiplyScalar(0.8); const o_ = near ? 0 : 0; q.triangles([up(u, mid), up(v, mid), up(v, low - o_), up(u, mid), up(v, low), up(u, low)], w) }
        q.line(up(e, top), up(e, low)); if (near) q.line(up(e, top), up(f, top), up(g, top))
        // whatever is behind a column that stands back
        q.triangles([p3(a, o.from + 9, o.y - 3.4), p3(b, o.from + 9, o.y - 3.4), p3(b, o.from + 9, low), p3(a, o.from + 9, o.y - 3.4), p3(b, o.from + 9, low), p3(a, o.from + 9, low)], BLACK)
      }
    }
  })
  // the wall. Where one arrives it stays low, so that there is something to see
  const wall = new Pile()
  wall.put((q) => {
    const rows = (a: number): Corner[] => {
      const k = smooth(0.62, 0.92, Math.abs(a))
      const n = (m: number) => (roll() - 0.5) * m
      const lerp = (p: number, w: number) => p + (w - p) * k
      const court = Math.abs(Math.sin(a) * 1500) < COURT.wide + 4
      const l = court ? -46 : 0
      const col: [number, number][] = [[1441, RINGS[0].y - 1], [1444 + roll() * 9, lerp(-78, 10) + n(20)], [1462 + roll() * 26, lerp(-62, 130) + n(26) + l], [1540 + n(40), lerp(-54, 310) + n(lerp(16, 110)) + l], [1660 + n(40), lerp(-44, 440) + n(lerp(14, 120)) + l], [1786 + n(20), lerp(-26, 620) + n(20) + l * 0.5], [1840 + n(30), lerp(190, 760) + n(120)], [1960 + n(90), lerp(520, 900) + n(180)], [2250 + n(100), 1020 + n(140)], [3000, 1300 + n(160)], [4200, 1520 + n(200)]]
      return col.map(([r, y], i) => p3(a, r, court && i < 5 ? COURT.y - 34 : y))
    }
    const all: Corner[][] = []
    const at: number[] = []
    for (let a = -OPEN; a <= OPEN + 0.001; a += 0.042) { at.push(a); all.push(rows(a)) }
    for (let i = 0; i < all.length - 1; i++) for (let j = 0; j < all[i].length - 1; j++) {
      const [p, r, u, v] = [all[i][j], all[i + 1][j], all[i][j + 1], all[i + 1][j + 1]]
      const c = shades[Math.floor(roll() * 4)]
      q.triangles([p, r, v], c); q.triangles([p, v, u], c.clone().multiplyScalar(0.86))
      if (j < 6 && roll() < 0.5) q.line(p, u)
    }
  })
  for (const c of cliffs) c.build(s.root, { dress: glowing(), strength: 0.8, far: [500, 2600] })
  wall.build(s.root, { dress: glowing(), strength: 0.6, far: [500, 2600] })
}
/** What it is all under: miles of rock with fire in its cracks, and spires hanging out of it that would each be a mountain anywhere else. */
export function ceiling(s: Stage) {
  const roll = dice(13)
  const [stone, fire] = [new Pile(), new Pile()]
  const N = 40
  const high = (i: number, j: number) => { const r = Math.hypot(i, j); return 1180 + 260 * Math.sin(i * 0.9 + 1) * Math.cos(j * 0.7) + ((i * 73 + j * 151) % 17) * 15 - 5 * Math.max(0, r - 12) ** 2 }
  const at = (i: number, j: number): Corner => [(i + ((j * 37 + i * 91) % 7) * 0.07) * 460, high(i, j), HEART[1] + (j + ((i * 53 + j * 29) % 7) * 0.07) * 460]
  stone.put((q) => { for (let i = -N / 2; i < N / 2; i++) for (let j = -N / 2; j < N / 2; j++) { const [a, b, c, d] = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)]; const t = [BLACK, ROCK, FAR][(((i * 7 + j * 3) % 3) + 3) % 3]; q.triangles([a, b, c], t); q.triangles([a, c, d], t.clone().multiplyScalar(0.85)) }
    for (let n = 0; n < 74; n++) {
      const [a, r] = [roll() * Math.PI * 2, 500 + roll() ** 0.7 * 5200]
      const [x, z] = [Math.sin(a) * r, HEART[1] + Math.cos(a) * r]
      if (z > -400 && Math.abs(x) < 900) continue
      const [l, w, top] = [260 + roll() ** 2 * 800, 60 + roll() * 110, 1330]
      const sides = 7
      const [turn, lean] = [roll() * 6, (roll() - 0.5) * 60]
      const rows = [[1, 0], [0.62, 0.3], [0.3, 0.62], [0, 1]].map(([k, u]) => Array.from({ length: sides }, (_, m): Corner => { const b = turn + (m / sides) * Math.PI * 2; const w_ = w * k * (0.8 + ((m * 5 + n) % 4) * 0.13); return [x + Math.cos(b) * w_ + lean * u, top - l * u - (k ? ((m * 3 + n) % 5) * 9 : 0), z + Math.sin(b) * w_] }))
      for (let k = 0; k < 3; k++) for (let m = 0; m < sides; m++) { const o = (m + 1) % sides; const t = [BLACK, ROCK, RUSTY][(m + k + n) % 3]; q.triangles([rows[k][m], rows[k][o], rows[k + 1][o], rows[k][m], rows[k + 1][o], rows[k + 1][m]], t); if (m % 2) q.line(rows[k][m], rows[k + 1][m]) }
    }
  })
  const crack = (q: Solid, x: number, z: number, a: number, w: number, left: number) => {
    const under = (x: number, z: number) => { const [u, v] = [x / 460, (z - HEART[1]) / 460]; const [i, j] = [Math.floor(u), Math.floor(v)]; const [f, g] = [u - i, v - j]; return high(i, j) * (1 - f) * (1 - g) + high(i + 1, j) * f * (1 - g) + high(i, j + 1) * (1 - f) * g + high(i + 1, j + 1) * f * g - 34 }
    for (; left > 0; left--) {
      const b = a + (roll() - 0.5) * 1.1
      const l = 90 + roll() * 150
      const [u, v, t] = [x + Math.cos(b) * l, z + Math.sin(b) * l, Math.max(0, w - 3 - roll() * 3)]
      const o = (px: number, pz: number, k: number): Corner => [px - Math.sin(b) * k, under(px, pz), pz + Math.cos(b) * k]
      const face = (k: number, c: T.Color, y: number) => q.triangles([o(x, z, -w * k), o(x, z, w * k), o(u, v, t * k), o(x, z, -w * k), o(u, v, t * k), o(u, v, -t * k)].map(([p, r, s_]): Corner => [p, r - y, s_]), c)
      face(1, paint('#ff4a12'), 0); face(0.45, paint('#ffc248'), 3)
      if (roll() < 0.3 && left > 2) crack(q, u, v, b + (roll() < 0.5 ? 1 : -1), w * 0.6, left - 2)
      ;[x, z, w] = [u, v, t]
      if (w < 1) return
    }
  }
  fire.put((q) => { for (let i = 0; i < 26; i++) { const [a, r] = [roll() * Math.PI * 2, 300 + roll() * 4300]; crack(q, Math.sin(a) * r, HEART[1] + Math.cos(a) * r, roll() * 6.28, 26 + roll() * 26, 11) } })
  for (const o of [stone.build(s.root, { dress: glowing(1.25), strength: 0.5, far: [1500, 5000], shadow: false }), fire.build(s.root, { lit: true, strength: 0.4 })]) o.traverse((c) => { c.castShadow = c.receiveShadow = false })
}

/** The court, the stairs, and the balcony one arrives on: cut out of the same rock, by somebody who had time. */
export function arrival(s: Stage) {
  const p = new Pile()
  const [slab, tread, edge] = [made('ashlar', '#55303a', { size: 3, wear: 2 }), made('ashlar', '#4c2c34', { size: 2, wear: 2 }), paint('#7a3f38')]
  const face = (q: Solid, a: Corner, b: Corner, low: number, c: T.Color) => { q.triangles([a, b, [b[0], low, b[2]], a, [b[0], low, b[2]], [a[0], low, a[2]]], c); q.line(a, b) }
  const flat = (q: Solid, x0: number, x1: number, z0: number, z1: number, y: number, c: T.Color) => q.flat([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], () => y, c)
  p.put((q, f) => {
    const wallOf = made('ashlar', '#3a1f28', { size: 5, wear: 3 })
    const { wide: W, front, back } = PLATEAU
    const long = STEPS.from - STEPS.to
    flat(q, -W, W, back, front, 0, slab)
    const c = COURT.wide
    // it goes on under the gate until it is the first ring
    q.flat([[-c, STEPS.to], [c, STEPS.to], ...Array.from({ length: 13 }, (_, i): [number, number] => { const x = c - (i / 12) * c * 2; return [x, HEART[1] + Math.sqrt(RINGS[0].to ** 2 - x * x) - 1] })], () => COURT.y + 0.03, slab)
    const n = 64
    for (let i = 0; i < n; i++) { const [z0, z1] = [STEPS.from - (i / n) * long, STEPS.from - ((i + 1) / n) * long]; const y = -((i + 0.5) / n) * 100; flat(q, -STEPS.wide, STEPS.wide, z1, z0, y, tread); face(q, [-STEPS.wide, y, z1], [STEPS.wide, y, z1], y - 1.6, edge) }
    for (const k of [-1, 1]) {
      face(q, [k * STEPS.wide, 0, back], [k * W, 0, back], COURT.y, wallOf)
      // blocks beside the stairs, each a step lower than the last, with a fire on it
      for (let i = 0; i < 5; i++) { const [z, y] = [back - i * (long / 5), 3 - i * 20]; q.prism([[k * STEPS.wide, z], [k * 66, z], [k * 66, z - long / 5], [k * STEPS.wide, z - long / 5]], COURT.y - 4, y, edge, wallOf) }
      face(q, [k * 66, -66, STEPS.to], [k * c, -60, STEPS.to], COURT.y, wallOf); face(q, [k * c, -60, STEPS.to], [k * c, -60, GATE.z - 6], COURT.y, wallOf)
      // a parapet around the balcony, broken where it was leaned on
      for (let z = back + 1; z < front - 4; z += 12.4) q.prism([[k * W, z], [k * (W - 3), z], [k * (W - 3), z + 10.6], [k * W, z + 10.6]], -12, 3.4, edge, wallOf)
      face(q, [k * W, 0, back], [k * W, 0, front], -70, wallOf)
      for (let x = STEPS.wide + 1; x < W - 2; x += 5) q.prism([[k * x, back], [k * (x + 4), back], [k * (x + 4), back + 3], [k * x, back + 3]], 0, 3.4, edge, wallOf)
    }
    void f
  })
  p.build(s.root, { dress: glowing(0.8) })
}
/** Hand rails of iron along every edge, and the stairs down the cliffs. */
export function stairs(s: Stage, build: { p: Pile }) {
  void s
  build.p.put((q) => {
    const [tread, edge, iron] = [made('ashlar', '#5a3436', { size: 1.5, wear: 2 }), paint('#7a3f38'), paint('#2a1a24')]
    const p3 = (a: number, r: number, y: number): Corner => { const [x, z] = spot(a, r); return [x, y, z] }
    for (const o of STAIRS) {
      const at = (u: number) => o.a + o.way * u
      const n = Math.round((o.top - o.low) / 1.5)
      const quad = (a: Corner, b: Corner, c: Corner, d: Corner, m: T.Color) => q.triangles([a, b, c, a, c, d], m)
      quad(p3(at(-o.landing), o.r - WIDE, o.top + 0.04), p3(at(-o.landing), o.r + 1, o.top + 0.04), p3(at(0), o.r + 1, o.top + 0.04), p3(at(0), o.r - WIDE, o.top + 0.04), tread)
      for (let i = 0; i < n; i++) {
        const [u, v, y] = [at((i / n) * o.long), at(((i + 1) / n) * o.long), o.top - ((i + 0.5) / n) * (o.top - o.low)]
        quad(p3(u, o.r - WIDE, y), p3(u, o.r, y), p3(v, o.r, y), p3(v, o.r - WIDE, y), tread)
        quad(p3(v, o.r - WIDE, y), p3(v, o.r, y), p3(v, o.r, y - 1.6), p3(v, o.r - WIDE, y - 1.6), edge); q.line(p3(v, o.r - WIDE, y), p3(v, o.r, y))
      }
      // what it stands on
      const m = made('ashlar', '#40222a', { size: 3, wear: 3 })
      for (let i = -1; i < 10; i++) { const [u, v] = [i < 0 ? -o.landing : (i / 10) * o.long, ((i + 1) / 10) * o.long]; const y = (w: number) => o.top - Math.max(0, w / o.long) * (o.top - o.low); quad(p3(at(u), o.r - WIDE, y(u)), p3(at(v), o.r - WIDE, y(v)), p3(at(v), o.r - WIDE, o.low), p3(at(u), o.r - WIDE, o.low), m) }
      quad(p3(at(-o.landing), o.r, o.top), p3(at(-o.landing), o.r - WIDE, o.top), p3(at(-o.landing), o.r - WIDE, o.low), p3(at(-o.landing), o.r, o.low), m)
      const rail = (u: number): Corner => p3(at(u), o.r - WIDE, o.top - Math.max(0, u / o.long) * (o.top - o.low))
      for (let i = 0; i <= 14; i++) { const u = -o.landing + (i / 14) * (o.long + o.landing); const [a, b] = [rail(u), i < 14 ? rail(-o.landing + ((i + 1) / 14) * (o.long + o.landing)) : null]; beam(q, a, [a[0], a[1] + 4, a[2]], 0.4, iron); if (b) beam(q, [a[0], a[1] + 4, a[2]], [b[0], b[1] + 4, b[2]], 0.5, iron) }
    }
    // along the edges: posts, and one bar that is just high enough
    for (const [i, o] of RINGS.entries()) {
      const s_ = STAIRS[i]
      const n = Math.round((REACH * 2 * o.from) / 15)
      for (let k = 0; k < n; k++) {
        const [a, b] = [-REACH + (k / n) * REACH * 2, -REACH + ((k + 1) / n) * REACH * 2]
        const m = (a + b) / 2
        if (s_ && (m - s_.a) * s_.way < 0.006 && (m - s_.a) * s_.way > -s_.landing - 0.006) continue
        if (i === 5 && Math.abs(m) * o.from < 14) continue
        const [p, r] = [p3(a, o.from + 0.7, o.y), p3(b, o.from + 0.7, o.y)]
        q.add(new T.ConeGeometry(0.8, 6.4, 4).translate(p[0], p[1] + 3.2, p[2]), iron, 30)
        beam(q, [p[0], p[1] + 3.6, p[2]], [r[0], r[1] + 3.6, r[2]], 0.46, iron)
      }
    }
  })
}
const beam = (q: Solid, a: Corner, b: Corner, thick: number, c: T.Color) => { const d = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const l = d.length(); q.add(new T.BoxGeometry(thick, l, thick).applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize())).translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), c, 60) }

/** Something round that is lit as if it were, for smoke. */
export function round(q: Solid, x: number, y: number, z: number, r: number, c: T.Color, grain = 2) {
  const p = new T.IcosahedronGeometry(1, grain).getAttribute('position')
  for (let i = 0; i < p.count; i += 3) { const v = [0, 1, 2].map((k): Corner => [p.getX(i + k), p.getY(i + k), p.getZ(i + k)]); q.painted(v.map(([a, b, d]): Corner => [x + a * r, y + b * r, z + d * r]), [c, c, c], v.flat()) }
}
/** Sparks that go up and ash that comes down, always around whoever looks: two draws, and nothing to work out. */
function drifting(many: number, reach: number, rise: number, size: number, colors: string[]) {
  const roll = dice(many)
  const p = Array.from({ length: many * 3 }, () => roll() * reach)
  const c = Array.from({ length: many }, () => paint(colors[Math.floor(roll() * colors.length)]).toArray()).flat()
  const g = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(p, 3)).setAttribute('color', new T.Float32BufferAttribute(c, 3))
  const m = still(new T.ShaderMaterial({
    fog: true, uniforms: { ...T.UniformsUtils.clone(T.UniformsLib.fog), time: CLOCK.time }, vertexColors: true,
    vertexShader: `uniform float time; varying vec3 tint; varying float spin;\n#include <fog_pars_vertex>\nvoid main() { tint = color; float R = ${reach.toFixed(1)}; vec3 seed = position / R; vec3 p = position + vec3(sin(time * 0.3 + seed.y * 40.0) * 9.0, time * ${rise.toFixed(1)} * (0.6 + seed.x), cos(time * 0.23 + seed.x * 50.0) * 9.0); p = mod(p - cameraPosition, R) - R * 0.5; spin = time * (0.6 + seed.z) + seed.x * 6.0; float edge = 1.0 - smoothstep(0.34, 0.5, max(max(abs(p.x), abs(p.y)), abs(p.z)) / R); vec4 mvPosition = viewMatrix * vec4(p + cameraPosition, 1.0); gl_Position = projectionMatrix * mvPosition; gl_PointSize = clamp(${size.toFixed(1)} * (0.5 + seed.z) * edge * projectionMatrix[1][1] * 520.0 / max(1.0, -mvPosition.z), 0.0, 26.0) * step(2.5, -mvPosition.z);\n#include <fog_vertex>\n}`,
    fragmentShader: 'varying vec3 tint; varying float spin;\n#include <fog_pars_fragment>\nvoid main() { vec2 p = gl_PointCoord - 0.5; float a = cos(spin), b = sin(spin); p = vec2(p.x * a - p.y * b, p.x * b + p.y * a); if (abs(p.x) + abs(p.y) * 1.7 > 0.46) discard; gl_FragColor = vec4(tint, 1.0);\n#include <colorspace_fragment>\n#include <fog_fragment>\n}',
  }))
  const o = new T.Points(g, m)
  o.frustumCulled = false
  return o
}

/** All of it, and what moves in it. */
export function cavern(s: Stage) {
  s.root.add(sea(), drifting(900, 460, 17, 0.55, ['#ff6a1e', '#ffb63a', '#ff3c14']), drifting(520, 380, -5, 0.5, ['#8a5a5e', '#5a3a44', '#b0807a']))
  falls(s.root)
  inkRiver(s.root)
  rock(s)
  ceiling(s)
  arrival(s)
  // smoke: round, flat, and in no hurry
  const smoke = troupe(s.root, 150, { dress: glowing(1.1), near: [300, 1500] })
  const roll = dice(4)
  const puffs = [paint('#4a2832'), paint('#3a2029'), paint('#5c3036')].map((c) => posed((q) => { for (const [x, y, z, r] of [[0, 0, 0, 1], [0.9, 0.25, 0.2, 0.7], [-0.7, 0.45, 0.2, 0.75]]) round(q, x, y, z, r, c) }))
  const vents: Corner[] = [[-560, LAVA, -1640], [560, LAVA, -1720], [-1500, LAVA, -2700], [1500, LAVA, -2900], [-2300, LAVA, -3900], [2500, LAVA, -4300], [600, LAVA, -5400]]
  const all = vents.flatMap((v, k) => Array.from({ length: 10 }, (_, i) => ({ i: smoke.add(puffs[(i + k) % 3]), v, u: (i + roll() * 0.5) / 10, big: (k > 1 ? 118 : 24) * (0.7 + roll() * 0.6), a: roll() * 6 })))
  // geysers: every so often one of them has had enough
  const spray = troupe(s.root, 120, { lit: true, near: [200, 900] })
  const drop = [paint('#ff5a16'), paint('#ffb032'), paint('#ff8420')].map((c) => posed((q) => q.add(new T.IcosahedronGeometry(1, 0), c, 20)))
  const jets = ([[430, -1560], [-470, -1650], [-180, -1290], [250, -1210], [900, -2000], [-1000, -1900]] as const).map(([x, z], k) => ({ x, z, every: 11 + k * 2.7, at: k * 3.1, drops: Array.from({ length: 20 }, () => ({ i: spray.add(drop[Math.floor(roll() * 3)]), a: roll() * 6.28, w: 8 + roll() * 26, v: 90 + roll() * 80, r: 1.6 + roll() ** 2 * 6, t: roll() * 1.3 })) }))
  let next = 4
  s.turns.push((dt, time) => {
    CLOCK.time.value = time
    CLOCK.stir.value = Math.max(0, CLOCK.stir.value - dt / 9)
    const f = CLOCK.flash.value
    f.w = f.w > 0.02 ? f.w * Math.exp(-dt * 2.6) : 0
    if ((next -= dt) < 0) { next = 5 + Math.random() * 9; f.set((Math.random() - 0.5) * 5000, 700 + Math.random() * 500, -1200 - Math.random() * 4200, 1) }
    for (const o of all) { const u = (o.u + time * 0.011) % 1; const w = o.big * Math.min(1, u * 7) * (1 + u * 1.7) * Math.min(1, (1 - u) * 5); smoke.set(o.i, o.v[0] + Math.sin(o.a + u * 5) * o.big * 0.5 + u * u * 260, o.v[1] - 20 + u * (o.big > 70 ? 1250 : 760), o.v[2] + Math.cos(o.a * 2 + u * 4) * o.big * 0.4, o.a + time * 0.04, w) }
    smoke.moved()
    for (const j of jets) { const t = (time + j.at) % j.every; for (const d of j.drops) { const k = t - d.t; const y = d.v * k - 32 * k * k * 0.5; const on = k > 0 && y > -12; spray.set(d.i, j.x + Math.cos(d.a) * d.w * k, LAVA + y, j.z + Math.sin(d.a) * d.w * k, k * 3, on ? d.r * Math.min(1, k * 6) : 0) } }
    spray.moved()
  })
  smoke.build(); (s.root.children.at(-2) as T.Mesh).castShadow = false; spray.build()
}
