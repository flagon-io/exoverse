/**
 * What there is of the many: the stars around the ship that have no number, the galaxies strung along their threads, and the one of those that is
 * close enough to be more than a smudge. All of it stands where src/rules/space/deep.ts says, so whatever one sees can be flown to.
 */
import * as T from 'three'
import { dimAt, type Galaxy, galaxiesAround, galaxyHere, galaxyOf, HOME, into, isFar, SIGHT, sift, SORTS, strew, WEB, WEB_DIM, wide } from '@/rules/space/deep'
import { LIGHT_YEAR } from '@/rules/space/galaxy'
import type { V3 } from '@/rules/space/planets'
import { DEEP, hex, paintOf } from '@/rules/space/systems'
import { buildGalaxy } from './galaxy'
import { still } from '@/scene/earth/land'

/** How long it may take a picture, in milliseconds. */
const SLICE = 1.4
const OVER = {
  depthTest: false, depthWrite: false,
  blending: T.CustomBlending, blendSrc: T.SrcAlphaFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.OneFactor, blendDstAlpha: T.OneMinusSrcAlphaFactor,
} as const
/** How large each sort of star is as a dot, in pixels. */
const DOT: Record<(typeof SORTS)[number], number> = { blue: 2.4, giant: 2.6, white: 2.1, yellow: 1.8, orange: 1.6, red: 1.4, dwarf: 1.3, ember: 1.3 }

const STAR = /* glsl */ `
  attribute float rank; attribute float look;
  uniform vec3 off; uniform mat4 turn; uniform float tall; uniform float dim; uniform float reach; uniform vec3 paint[8]; uniform float dot_[8]; uniform vec4 gone[2];
  varying vec3 tint; varying float much; varying float px;
  void main() {
    vec3 rel = position - off;
    float far = max(length(rel), 1e-6);
    float k = far / min(reach, dim / sqrt(rank));
    // the ones that are there with all their worlds need no dot
    if (k >= 1.0 || distance(rel, gone[0].xyz) < gone[0].w || distance(rel, gone[1].xyz) < gone[1].w) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = 0.0; return; }
    gl_Position = projectionMatrix * viewMatrix * vec4(cameraPosition + mat3(turn) * (rel / far) * 9000.0, 1.0);
    int i = int(look + 0.5);
    px = (dot_[i] + 1.5 * (1.0 - k) * (1.0 - k)) * max(1.0, tall / 900.0) + 1.0;
    gl_PointSize = px;
    tint = paint[i];
    // they come out of the dark one by one
    much = (1.0 - smoothstep(0.62, 1.0, k)) * (0.42 + 0.58 * (1.0 - k));
  }`
const STARLIGHT = /* glsl */ `
  uniform float fade; varying vec3 tint; varying float much; varying float px;
  void main() {
    float r = length(gl_PointCoord - 0.5) * px;
    float a = clamp(px * 0.5 - r, 0.0, 1.0);
    if (a <= 0.0) discard;
    gl_FragColor = vec4(tint, a * much * fade);
  }`
const SMUDGE = /* glsl */ `
  attribute float rank; attribute float look;
  uniform vec3 off; uniform float tall; uniform float dim; uniform float reach; uniform vec4 gone[2];
  varying vec3 tint; varying vec3 lie; varying float much;
  vec3 hue(float h) { return clamp(abs(mod(h * 6.0 + vec3(0.0, 4.0, 2.0), 6.0) - 3.0) - 1.0, 0.0, 1.0); }
  void main() {
    vec3 rel = position - off;
    float far = max(length(rel), 1e-9);
    float k = far / min(reach, dim / sqrt(rank));
    float hidden = distance(rel, gone[0].xyz) < 1e-5 ? gone[0].w : 0.0;
    if (k >= 1.0 || hidden > 0.99) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = 0.0; return; }
    gl_Position = projectionMatrix * viewMatrix * vec4(cameraPosition + rel / far * 9000.0, 1.0);
    // in billions of light years, as everything here
    float size = rank < 0.06 ? 2.4e-4 : rank < 0.35 ? 9.0e-5 : 1.4e-5;
    float least = rank < 0.06 ? 5.0 : rank < 0.35 ? 3.6 : 2.6;
    gl_PointSize = clamp(size / far * tall, least * max(1.0, tall / 900.0), tall * 0.07);
    // the same color that it has from close by
    tint = mix(vec3(1.0, 0.86, 0.68), mix(vec3(1.0), hue((170.0 + look * 170.0) / 360.0), 0.5), rank < 0.06 ? 0.35 : 0.8);
    lie = vec3(fract(look * 37.0) * 3.14, 0.3 + 0.7 * fract(look * 91.0), 0.0);
    much = (1.0 - smoothstep(0.6, 1.0, k)) * (0.5 + 0.5 * (1.0 - k)) * (1.0 - hidden);
  }`
const SMUDGED = /* glsl */ `
  uniform float fade; varying vec3 tint; varying vec3 lie; varying float much;
  void main() {
    vec2 q = (gl_PointCoord - 0.5) * 2.0;
    q = mat2(cos(lie.x), sin(lie.x), -sin(lie.x), cos(lie.x)) * q; q.y /= lie.y;
    float r = length(q);
    if (r > 1.0) discard;
    gl_FragColor = vec4(mix(tint, vec3(1.0), step(r, 0.34) * 0.7), much * fade * (r < 0.34 ? 1.0 : r < 0.68 ? 0.6 : 0.28));
  }`

/**
 * Points that are filled in around whoever flies. There are two sets of them: one is seen while the other is filled for where the ship is by now, a
 * little in every picture. A set holds more than one sees from its middle, and what is just out of sight has nothing to it yet; so nobody can tell when
 * the two change places. Whoever is too fast for that sees none.
 */
function field(kind: 'stars' | 'galaxies', most: number, per: number, order: number) {
  const reach = kind === 'stars' ? SIGHT : WEB
  const root = new T.Group()
  const uniforms = {
    off: { value: new T.Vector3() }, turn: { value: new T.Matrix4() }, tall: { value: 900 }, dim: { value: 1 }, reach: { value: reach / per }, fade: { value: 0 },
    gone: { value: [new T.Vector4(0, 0, 0, -1), new T.Vector4(0, 0, 0, -1)] }, paint: { value: SORTS.map((s) => new T.Color(DEEP[s].color)) }, dot_: { value: SORTS.map((s) => DOT[s]) },
  }
  const material = still(new T.ShaderMaterial({ uniforms, vertexShader: kind === 'stars' ? STAR : SMUDGE, fragmentShader: kind === 'stars' ? STARLIGHT : SMUDGED, ...OVER }))
  const sets = [0, 1].map(() => {
    const s = sift(most, kind)
    const g = new T.BufferGeometry()
    for (const [name, all, n] of [['position', s.at, 3], ['rank', s.rank, 1], ['look', s.look, 1]] as const) g.setAttribute(name, new T.BufferAttribute(all, n).setUsage(T.DynamicDrawUsage))
    g.setDrawRange(0, 0)
    const o = new T.Points(g, material)
    o.frustumCulled = false
    o.renderOrder = order
    o.visible = false
    root.add(o)
    return { s, g, o, of: null as Galaxy | null }
  })
  let [now, next] = sets
  let [busy, show, dim] = [false, 0, 0]
  let was: V3 | null = null
  const apart = (a: V3, b: V3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
  return {
    root, uniforms, count: () => (now.o.visible ? now.s.many : 0),
    /** from: in light years. Nothing in of: there are none here. want: how far off the least of them are to be seen. gone: what is there in another way, in light years, and how much that hides. */
    set(from: V3, of: Galaxy | null, want: number, fade: number, tall: number, seconds: number, gone: { at: V3; r: number }[]) {
      const pace = was && seconds > 0 ? apart(from, was) / seconds : 0
      was = from
      const slack = Math.max(0.3 * want, kind === 'stars' ? 0.6 : 1)
      if (busy && (next.of !== of || apart(from, next.s.from) > next.s.slack * 0.9)) busy = false
      const good = !!of && now.of === of && apart(from, now.s.from) < now.s.slack
      if (busy && next.s.step(performance.now() + SLICE) && (good || show < 0.03)) {
        busy = false
        // three keeps numbers half as long, and a galaxy is far too wide for those; so they go over in larger units
        if (per !== 1) for (let i = 0; i < next.s.many * 3; i++) next.s.at[i] /= per
        for (const [name, n] of [['position', 3], ['rank', 1], ['look', 1]] as const) {
          const a = next.g.getAttribute(name) as T.BufferAttribute
          a.clearUpdateRanges()
          a.addUpdateRange(0, next.s.many * n)
          a.needsUpdate = true
        }
        next.g.setDrawRange(0, next.s.many)
        next.o.visible = true
        now.o.visible = false
        ;[now, next] = [next, now]
        if (!good) dim = want
      }
      if (!busy && of && fade > 0.01 && pace * 0.5 < slack && (now.of !== of || apart(from, now.s.from) > now.s.slack * 0.4 || want > now.s.dim)) {
        busy = true
        next.of = of
        next.s.begin(from, Math.max(want * 1.08, good ? dim : 0), slack, of)
      }
      const here = now.of === of && !!of && apart(from, now.s.from) < now.s.slack
      show += ((here ? 1 : 0) - show) * (1 - Math.exp(-(here ? 2.2 : 9) * Math.min(seconds, 0.1)))
      dim += (Math.min(want, now.s.dim) - dim) * (1 - Math.exp(-2 * seconds))
      root.visible = show * fade > 0.004
      if (!root.visible) return
      const o = now.s.from
      uniforms.off.value.set((from[0] - o[0]) / per, (from[1] - o[1]) / per, (from[2] - o[2]) / per)
      uniforms.fade.value = show * fade
      uniforms.tall.value = tall
      uniforms.dim.value = dim / per
      uniforms.gone.value.forEach((v, i) => { const g = gone[i]; if (g) v.set((g.at[0] - from[0]) / per, (g.at[1] - from[1]) / per, (g.at[2] - from[2]) / per, g.r); else v.set(0, 0, 0, -1) })
    },
    dispose() { for (const { g } of sets) g.dispose(); material.dispose() },
  }
}

/** What a galaxy is painted with from afar, in 52,000ths of its way to the edge. */
function likeness(g: Galaxy) {
  const [per, roll] = [g.reach / 52_000, wide(g.seed[0], g.seed[1], 11, 0xc010)]
  const [warm, cool] = [16 + roll() * 34, 170 + g.tone * 170]
  const paints = [hex(warm, 0.42, 0.56), hex(cool, 0.5, 0.6), hex(cool + 50 + roll() * 110, 0.62, 0.56)].map((c) => new T.Color(c))
  const old = g.shape === 'egg' || g.shape === 'lens'
  const clouds = Array.from({ length: old ? 700 : 1200 }, () => {
    const s = strew(g.parts, roll)
    const i = s.cloud ? 2 : s.young ? 1 : 0
    return { at: s.at.map((v) => v / per) as V3, color: paints[i], wide: [old ? 13_000 : 9500, 6400, 2000][i] * (0.55 + roll() * 0.9) }
  })
  const young = new T.Color(hex(cool, 0.7, 0.84))
  const dots = paintOf(g).stars.map((s) => ({ at: s.at.map((v) => v / per) as V3, color: new T.Color(DEEP[s.sort].color).lerp(young, s.young ? 0.5 : 0).multiplyScalar(0.5 + 0.5 * (1 - s.rank)), wide: 0.9 + (1 - s.rank) ** 8 * 1.3 }))
  return { dots, clouds, per }
}

export function buildDeep() {
  const root = new T.Group()
  const [near, web] = [field('stars', 48_000, 1, -100.55), field('galaxies', 32_000, 1e9, -100.8)]
  root.add(near.root, web.root)
  let here: Galaxy | null = HOME
  let count = 0
  /** The one galaxy of all the others that is more than a smudge right now. */
  let whole: { g: Galaxy; made: ReturnType<typeof buildGalaxy> | null; fade: number } | null = null
  const frame = (g: Galaxy) => near.uniforms.turn.value.makeBasis(new T.Vector3(...g.x), new T.Vector3(...g.y), new T.Vector3(...g.z))
  const drop = () => { whole?.made?.root.removeFromParent(); whole?.made?.dispose(); whole = null }
  let hush = 0
  return {
    root,
    /** The galaxy one is in or next to. */
    galaxy: () => here,
    /** How many there are to see. */
    counts: () => [near.count(), web.count()],
    /** at: kilometers from the sun. fade: how much of it shows through the air. out: how far one is out of our galaxy, for all the others to come out. gone: the stars that are there by themselves, in kilometers. Says how much one is in some far galaxy. */
    set(at: V3, fade: number, out: number, tall: number, seconds: number, gone: V3[]) {
      const p = at.map((v) => v / LIGHT_YEAR) as V3
      if (count++ % 12 === 0) {
        const was = here
        here = galaxyHere(at)
        if (here && here !== was) frame(here)
        // whichever looks the largest, and only another one once that is clearly larger
        if (out > 0) {
          const best = here && isFar(here) ? here : galaxiesAround(p, 4, 9e6).map((o) => galaxyOf(o.key)!).sort((a, b) => size(a, at) - size(b, at))[0]
          if (best && size(best, at) < 45 && best !== whole?.g && (!whole || size(best, at) < size(whole.g, at) * 0.6)) { drop(); whole = { g: best, made: null, fade: 0 } }
        }
      }
      if (whole && size(whole.g, at) > 60) { if (whole.fade < 0.01) drop() }
      if (whole && !whole.made && paintOf(whole.g).more(260)) {
        whole.made = buildGalaxy({ middle: whole.g.at, x: whole.g.x, y: whole.g.y, stars: 0, clouds: 0, seed: 0, own: likeness(whole.g) })
        root.add(whole.made.root)
      }
      let deep = 0
      if (whole?.made) {
        const far = size(whole.g, at)
        whole.fade += ((far < 50 ? 1 : 0) - whole.fade) * (1 - Math.exp(-2.5 * Math.min(seconds, 0.1)))
        whole.made.set(at, whole.fade * fade, tall)
      }
      const own = here && into(here, at)
      if (here && isFar(here)) deep = 1 - T.MathUtils.smoothstep(size(here, at), 2.4, 6)
      hush = deep
      near.set(own ?? [0, 0, 0], here, here ? dimAt(here, own!) : 1, fade, tall, seconds, here ? gone.map((g) => ({ at: into(here!, g), r: 0.004 })) : [])
      web.set(p, HOME, WEB_DIM, fade * out * (1 - 0.8 * deep), tall, seconds, whole ? [{ at: whole.g.at.map((v) => v / LIGHT_YEAR) as V3, r: whole.fade }] : [])
      return hush
    },
    dispose() { drop(); near.dispose(); web.dispose() },
  }
}
/** How far off a galaxy is, in ways from its middle to its edge. */
const size = (g: Galaxy, at: V3) => Math.hypot(at[0] - g.at[0], at[1] - g.at[1], at[2] - g.at[2]) / LIGHT_YEAR / g.reach
