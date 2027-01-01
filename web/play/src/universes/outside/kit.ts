/** What universes are made of, as seen from outside: solids in flat tones, specks, and the dark they stand in. All of it is one long from its middle. */
import * as T from 'three'
import { still } from '@/scene/earth/land'

/** What a universe hears each time it is drawn. */
export type Seen = { /** Seconds. It stands still for whoever wants things to. */ time: number; /** How far off its middle is, in its own size: 1 is at its edge. */ out: number; /** The way from its middle to the eyes, as it stands itself. */ eye: T.Vector3 }
export type Universal = { root: T.Object3D; tick(seen: Seen): void; dispose(): void }
export const DARK = '#0b0820'
export type Shared = ReturnType<typeof shared>
/** unit: how long one is, as drawn. cut: around the eyes there is a hole in everything, this wide, and that is how one gets in. veil: 1 is not to be told from the dark. */
export const shared = () => ({
  time: { value: 0 }, out_: { value: 3 }, unit: { value: 1 }, cut: { value: 0 }, veil: { value: 0 }, tall: { value: 900 },
  dark: { value: new T.Color(DARK) }, sun: { value: new T.Vector3(0.45, 0.65, 0.62).normalize() }, hot: { value: new T.Color('#fff4d0') },
})
/** A color, as a shader has it. */
export const hue = (c: string) => `vec3(${new T.Color(c).toArray().map((v) => v.toFixed(5)).join(',')})`

export const COMMON = /* glsl */ `
  uniform float time, out_, unit, cut, veil, tall; uniform vec3 dark, sun, hot;
  const float PI = 3.14159265;
  float roll(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  mat2 spun(float a) { float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }`
const INK = /* glsl */ `
  // a step with a clean edge, as wide as a pixel wherever it is seen from
  float edge(float a, float x) { float w = fwidth(x) * 0.75 + 1e-6; return smoothstep(a - w, a + w, x); }
  // a line where x is nothing, never thinner than a pixel: it gets paler instead
  float line(float x, float wide) { float p = fwidth(x) + 1e-6, w = max(wide, p * 0.8); return (1.0 - smoothstep(w - p * 0.6, w + p * 0.6, abs(x))) * min(1.0, wide / p * 1.25); }
  vec3 cool(vec3 c, float k) { return c * mix(vec3(0.62, 0.6, 1.0), vec3(1.0), k) * k; }
  vec3 lit(vec3 c, float up) { return mix(mix(cool(c, 0.3), cool(c, 0.62), edge(-0.22, up)), c, edge(0.28, up)); }`
const DRAWN = 'varying vec3 at, nn, seen, toEye, tint; varying vec2 on; varying vec4 more_; varying float kind;'
/**
 * Solids, in one go. move: has p, n and all attributes, and may bend them. paint: has c, up (how much it is in the light), face (1 where it faces the eyes),
 * and `room`, how far off it is in sizes of the universe. before: whatever both of them need.
 */
export function solid(u: Shared & Record<string, T.IUniform>, move: string, paint: string, side: T.Side = T.FrontSide, before = '') {
  return still(new T.ShaderMaterial({
    uniforms: u, side,
    vertexShader: `${COMMON} attribute vec3 paint; attribute vec4 data; attribute float what; ${DRAWN} ${before} void bend(inout vec3 p, inout vec3 n) { ${move} }
      void main() {
        vec3 p = position, n = normal; at = position; tint = paint; on = uv; more_ = data; kind = what;
        bend(p, n);
        vec4 w = modelMatrix * vec4(p, 1.0); vec4 s = viewMatrix * w;
        nn = mat3(modelMatrix) * n; toEye = cameraPosition - w.xyz; seen = s.xyz; gl_Position = projectionMatrix * s;
      }`,
    fragmentShader: `${COMMON} ${INK} ${DRAWN} vec4 more; ${before} ${paint}
      void main() {
        float room = length(seen) / unit;
        if (room < cut) discard;
        vec3 n = normalize(nn); if (!gl_FrontFacing) n = -n;
        float up = dot(n, sun), face = dot(n, normalize(toEye));
        vec3 c = tint; more = floor(more_ * 4096.0 + 0.5) / 4096.0;
        color(c, n, up, face, room);
        // the rim of the hole that one goes in by
        float open = smoothstep(0.06, 0.16, cut);
        c = mix(c, hot, open * (1.0 - edge(cut + 0.022 * open, room)));
        c = mix(c, c * 0.35, open * edge(cut + 0.022 * open, room) * (1.0 - edge(cut + 0.032 * open, room)));
        gl_FragColor = vec4(mix(c, dark, veil), 1.0);
      }`,
  }))
}

type Part = { at?: T.Matrix4; paint?: string | T.Color; what?: number; data?: [number, number, number, number] }
/** Many small things, poured into one. */
export class Mold {
  private p: number[] = []; private n: number[] = []; private uv: number[] = []; private c: number[] = []; private d: number[] = []; private k: number[] = []; private i: number[] = []
  add(g: T.BufferGeometry, { at, paint = '#ffffff', what = 0, data = [0, 0, 0, 0] }: Part = {}) {
    const first = this.k.length
    const [p, n, uv] = [g.getAttribute('position'), g.getAttribute('normal'), g.getAttribute('uv')]
    const c = new T.Color(paint)
    const [v, turn] = [new T.Vector3(), at && new T.Matrix3().getNormalMatrix(at)]
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i)
      if (at) v.applyMatrix4(at)
      this.p.push(v.x, v.y, v.z)
      v.fromBufferAttribute(n, i)
      if (turn) v.applyMatrix3(turn).normalize()
      this.n.push(v.x, v.y, v.z)
      this.uv.push(uv ? uv.getX(i) : 0, uv ? uv.getY(i) : 0)
      this.c.push(c.r, c.g, c.b)
      this.d.push(data[0], data[1], data[2], data[3])
      this.k.push(what)
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) this.i.push(first + g.index.getX(i))
    else for (let i = 0; i < p.count; i++) this.i.push(first + i)
    g.dispose()
    return this
  }
  /** Four corners, counterclockwise from outside. */
  quad(a: T.Vector3, b: T.Vector3, c: T.Vector3, d: T.Vector3, part: Part) {
    const g = new T.BufferGeometry().setFromPoints([a, b, c, a, c, d])
    g.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1], 2))
    g.computeVertexNormals()
    return this.add(g, part)
  }
  cast() {
    const g = new T.BufferGeometry()
    for (const [name, all, wide] of [['position', this.p, 3], ['normal', this.n, 3], ['uv', this.uv, 2], ['paint', this.c, 3], ['data', this.d, 4], ['what', this.k, 1]] as const) g.setAttribute(name, new T.Float32BufferAttribute(all, wide))
    return g.setIndex(this.i)
  }
}
/** A rope along some points; along it uv runs from 0 to 1. thick: at 0 to 1 of the way. */
export function rope(points: T.Vector3[], thick: (k: number) => number, sides = 6) {
  const [p, n, uv, index]: number[][] = [[], [], [], []]
  const [t, a, b, q] = [new T.Vector3(), new T.Vector3(), new T.Vector3(), new T.Vector3()]
  points.forEach((o, i) => {
    t.copy(points[Math.min(points.length - 1, i + 1)]).sub(points[Math.max(0, i - 1)]).normalize()
    // carried along, so that it doesn't wring itself
    if (!i) a.set(Math.abs(t.y) > 0.9 ? 1 : 0, Math.abs(t.y) > 0.9 ? 0 : 1, 0)
    a.addScaledVector(t, -a.dot(t)).normalize()
    b.crossVectors(t, a)
    const k = i / (points.length - 1)
    for (let j = 0; j <= sides; j++) {
      const w = (j / sides) * Math.PI * 2
      q.copy(a).multiplyScalar(Math.cos(w)).addScaledVector(b, Math.sin(w))
      n.push(q.x, q.y, q.z)
      q.multiplyScalar(thick(k)).add(o)
      p.push(q.x, q.y, q.z)
      uv.push(k, j / sides)
      if (i && j) { const m = i * (sides + 1) + j; index.push(m - sides - 2, m, m - 1, m - sides - 2, m - sides - 1, m) }
    }
  })
  const g = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(p, 3)).setAttribute('normal', new T.Float32BufferAttribute(n, 3)).setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  return g.setIndex(index)
}
export const mesh = (g: T.BufferGeometry, m: T.Material, order = -97) => {
  const o = new T.Mesh(g, m)
  o.frustumCulled = false
  o.renderOrder = order
  return o
}
const LAID = { blending: T.CustomBlending, blendSrc: T.SrcAlphaFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.OneFactor, blendDstAlpha: T.OneMinusSrcAlphaFactor } as const
/** Paint that lets through what is behind it, and leaves no mark for the pen. Not transparent as far as three knows, or it would come after everything solid. */
export const wash = (u: Record<string, T.IUniform>, vertexShader: string, fragmentShader: string, more: T.ShaderMaterialParameters = {}) => still(new T.ShaderMaterial({ uniforms: u, vertexShader, fragmentShader, depthWrite: false, ...LAID, ...more }))

/** look: a turn, how flat it is, how large it is, and which of its kind. */
export type Dot = { at: T.Vector3; paint: string; look: [number, number, number, number] }
/** Specks, each in its own flat paint: galaxies, lamps, crumbs. before: functions for move, which has p and size. shape: may change `a`, how much of it there is at q (from -1 to 1), and c. */
export function dots(u: Shared & Record<string, T.IUniform>, all: Dot[], before = '', move = '', shape = 'a = 1.0 - step(1.0, length(q));') {
  const g = new T.BufferGeometry().setFromPoints(all.map((d) => d.at))
  g.setAttribute('paint', new T.Float32BufferAttribute(all.flatMap((d) => new T.Color(d.paint).toArray()), 3))
  g.setAttribute('look', new T.Float32BufferAttribute(all.flatMap((d) => d.look), 4))
  const o = new T.Points(g, wash(u, `${COMMON} attribute vec3 paint; attribute vec4 look; varying vec3 tint; varying vec4 lie; varying float much, px, room; ${before}
    void main() {
      vec3 p = position; float size = look.z; ${move}
      vec4 view = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * view;
      room = length(view.xyz) / unit;
      px = size * unit / max(1.0, -view.z) * tall;
      // what is smaller than a pixel or two gets paler, or it would flicker. What comes right at one is let go of
      much = min(1.0, px / 2.2) * smoothstep(cut, cut + 0.08, room) * (1.0 - veil) * (1.0 - smoothstep(tall * 0.05, tall * 0.11, px));
      gl_PointSize = max(px, 2.2); tint = paint; lie = look;
      if (much < 0.004) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    }`, `${COMMON} varying vec3 tint; varying vec4 lie; varying float much, px, room;
    void main() {
      vec2 q = (gl_PointCoord - 0.5) * 2.0; q = spun(lie.x) * q; q.y /= lie.y;
      vec3 c = tint; float a = 1.0; ${shape}
      if (a < 0.01) discard;
      gl_FragColor = vec4(c, a * much);
    }`))
  o.frustumCulled = false
  o.renderOrder = -96
  return o
}
/** The room that something takes up in the dark: flat tones, one inside the other, deeper the further one looks through it. */
export function hull(u: Shared, tones: [string, string, string], strong: number, wide = 1) {
  const m = wash(u, `${COMMON} varying vec3 w, mid; void main() { vec4 a = modelMatrix * vec4(position, 1.0); w = a.xyz; mid = modelMatrix[3].xyz; gl_Position = projectionMatrix * viewMatrix * a; }`,
    `${COMMON} ${INK} varying vec3 w, mid;
    void main() {
      vec3 d = normalize(w - cameraPosition), o = cameraPosition - mid; float R = length(w - mid) / unit;
      float b = dot(o, d), far = length(w - cameraPosition), deep = (far - max(0.0, 2.0 * -b - far)) / unit / (2.0 * R);
      vec3 l = normalize(w - mid);
      deep += 0.035 * sin(l.x * 9.0 + sin(l.y * 7.0 + time * 0.05) * 2.0) + 0.02 * sin(l.y * 17.0 - l.z * 13.0 - time * 0.06);
      float a = edge(0.3, deep), b2 = edge(0.58, deep), b3 = edge(0.82, deep);
      vec3 c = mix(mix(${hue(tones[0])}, ${hue(tones[1])}, b2), ${hue(tones[2])}, b3);
      gl_FragColor = vec4(c, a * ${strong.toFixed(2)} * (0.6 + 0.2 * b2 + 0.2 * b3) * (1.0 - veil) * smoothstep(-0.05, 0.3, 1.5 - cut));
    }`, { side: T.BackSide, depthTest: false })
  return mesh(new T.SphereGeometry(wide, 64, 40), m, -99)
}
/** Lets go of everything in it. */
export const drop = (root: T.Object3D) => root.traverse((o) => { if (o instanceof T.Mesh || o instanceof T.Points) { o.geometry.dispose(); (o.material as T.Material).dispose() } })
