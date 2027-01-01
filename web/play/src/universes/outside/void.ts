/** What the universes float in: a dark with currents in it, motes that go by, long threads from one to the next, and very far off the others, without an end. */
import * as T from 'three'
import { dice } from '@/rules/base/rough'
import { COMMON, drop, hue, mesh, wash } from './kit'

/** The motes are in a box this wide that goes along, in the same measure as everything else out here. */
const BOX = 2.4
/** all: where the universes are and how large, in the measure of the void. sky: how far off the last of it is drawn. */
export function buildVoid(all: { at: T.Vector3; wide: number }[], sky: number) {
  const roll = dice(5)
  const bell = () => (roll() + roll() + roll() - 1.5) / 1.5
  const u = { time: { value: 0 }, tall: { value: 900 }, much: { value: 0 }, from: { value: new T.Vector3() }, unit: { value: 1 } }
  const root = new T.Group()
  const back = mesh(new T.SphereGeometry(sky, 48, 32), wash(u, 'varying vec3 d; void main() { d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', `
    uniform float time, much; varying vec3 d;
    float edge(float a, float x) { float w = fwidth(x) * 0.75 + 1e-6; return smoothstep(a - w, a + w, x); }
    void main() {
      vec3 p = normalize(d) * 2.1;
      p += 0.7 * sin(p.yzx * 1.7 + time * 0.012); p += 0.4 * sin(p.zxy * 3.1 - time * 0.009); p += 0.16 * sin(p.yzx * 7.3);
      float k = sin(p.x * 1.3 + p.y) + 0.6 * sin(p.z * 2.1 - p.x);
      vec3 c = mix(${hue('#090718')}, ${hue('#0f0b28')}, edge(-0.35, k));
      c = mix(c, ${hue('#130d32')}, edge(0.45, k)); c = mix(c, ${hue('#18113d')}, edge(1.02, k)); c = mix(c, ${hue('#1e154a')}, edge(1.4, k));
      gl_FragColor = vec4(c, much);
    }`, { side: T.BackSide, depthTest: false }), -103)
  // others, each the shape of who knows what
  const far = Array.from({ length: 240 }, () => new T.Vector3().setFromSphericalCoords(sky * 0.98, Math.acos(roll() * 2 - 1), roll() * Math.PI * 2))
  const others = new T.BufferGeometry().setFromPoints(far)
  others.setAttribute('look', new T.Float32BufferAttribute(far.flatMap(() => [roll() * 6.28, 0.35 + 0.65 * roll(), 3 + 15 * roll() ** 5, Math.floor(roll() * 5)]), 4))
  others.setAttribute('paint', new T.Float32BufferAttribute(far.flatMap(() => new T.Color(['#8a6bff', '#4f8fd8', '#d870b8', '#c9a46a', '#58b8a8'][Math.floor(roll() * 5)]).multiplyScalar(0.35 + 0.5 * roll()).toArray()), 3))
  const marks = new T.Points(others, wash(u, `attribute vec4 look; attribute vec3 paint; uniform float tall; varying vec4 lie; varying vec3 tint;
    void main() { lie = look; tint = paint; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_PointSize = max(2.0, look.z * tall / 1000.0); }`, `${COMMON} uniform float much; varying vec4 lie; varying vec3 tint;
    void main() {
      vec2 q = spun(lie.x) * (gl_PointCoord - 0.5) * 2.0; q.y /= lie.y; float r = length(q), w = lie.w, a;
      if (r > 1.0) discard;
      float small = 1.0 - smoothstep(4.0, 8.0, lie.z * tall / 1000.0);
      if (w < 0.5) a = r > 0.62 ? 1.0 : 0.25; else if (w < 1.5) a = abs(q.x) + abs(q.y) < 0.8 ? 1.0 : 0.0; else if (w < 2.5) a = cos(2.0 * atan(q.y, q.x) - 7.0 * log(r + 0.05)) > 0.0 ? 0.95 : 0.2; else if (w < 3.5) a = r < 0.4 ? 1.0 : abs(r - 0.75) < 0.12 ? 0.7 : 0.0; else a = abs(q.y) < 0.24 * (1.0 - abs(q.x)) + 0.03 ? 1.0 : 0.0;
      gl_FragColor = vec4(tint, mix(a, 0.6, small) * much);
    }`, { depthTest: false }))
  // ---------- threads ----------
  const [p, on, to, look]: number[][] = [[], [], [], []]
  const index: number[] = []
  const thread = (a: T.Vector3, b: T.Vector3, wide: number, bow: number) => {
    const long = a.distanceTo(b)
    const way = new T.CubicBezierCurve3(a, a.clone().lerp(b, 0.3).add(new T.Vector3(bell(), bell(), bell()).multiplyScalar(long * bow)), a.clone().lerp(b, 0.7).add(new T.Vector3(bell(), bell(), bell()).multiplyScalar(long * bow)), b)
    const s = roll()
    const points = way.getPoints(56)
    points.forEach((q, i) => {
      const t = way.getTangent(i / 56)
      for (const side of [-1, 1]) { p.push(...q.toArray()); to.push(...t.toArray()); on.push(i / 56, side); look.push(wide, s, long) }
      if (i) { const k = p.length / 3; index.push(k - 4, k - 3, k - 2, k - 2, k - 3, k - 1) }
    })
  }
  const skin = (k: { at: T.Vector3; wide: number }, way: T.Vector3) => k.at.clone().addScaledVector(way.clone().add(new T.Vector3(bell(), bell(), bell()).multiplyScalar(0.6)).normalize(), k.wide * 0.8)
  for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
    const way = all[j].at.clone().sub(all[i].at).normalize()
    for (let n = 0; n < (i ? 1 : 3); n++) thread(skin(all[i], way), skin(all[j], way.clone().negate()), 0.004 + 0.008 * roll(), 0.16)
  }
  // and some that go to none of them
  for (const a of all) for (let n = 0; n < 2; n++) { const way = new T.Vector3(bell(), bell(), bell()).normalize(); thread(skin(a, way), way.multiplyScalar(7).add(a.at), 0.004 + 0.006 * roll(), 0.2) }
  const g = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(p, 3)).setAttribute('along', new T.Float32BufferAttribute(on, 2)).setAttribute('to', new T.Float32BufferAttribute(to, 3)).setAttribute('look', new T.Float32BufferAttribute(look, 3)).setIndex(index)
  const threads = mesh(g, wash(u, `attribute vec2 along; attribute vec3 to, look; uniform float tall, unit; varying vec2 on; varying vec3 lie; varying float thin;
    void main() {
      on = along; lie = look;
      vec4 s = modelViewMatrix * vec4(position, 1.0); vec3 t = mat3(modelViewMatrix) * to / unit;
      float px = look.x * unit / length(s.xyz) * tall, show = clamp(px, 1.4, tall * 0.0032);
      thin = min(1.0, px / 1.5) * (1.0 - 0.9 * smoothstep(tall * 0.006, tall * 0.03, px));
      s.xyz += normalize(cross(t, s.xyz) + 1e-5) * along.y * show * length(s.xyz) / tall * 0.5;
      gl_Position = projectionMatrix * s;
    }`, `uniform float time, much; varying vec2 on; varying vec3 lie; varying float thin;
    void main() {
      float ends = smoothstep(0.0, 0.08, on.x) * (1.0 - smoothstep(0.85, 1.0, on.x));
      // something goes along them now and then
      float k = fract(on.x * lie.z / 1.6 + lie.y * 7.0 - time * 0.03), bead = smoothstep(0.9, 0.97, k) * (1.0 - smoothstep(0.985, 1.0, k));
      vec3 c = mix(lie.y < 0.5 ? ${hue('#5a48b8')} : ${hue('#38709c')}, ${hue('#e8e0ff')}, bead);
      gl_FragColor = vec4(c, (0.5 + 0.5 * bead) * ends * thin * much);
    }`, { side: T.DoubleSide }), -98.5)
  // ---------- motes ----------
  const some = Array.from({ length: 1500 }, () => new T.Vector3(roll() * BOX, roll() * BOX, roll() * BOX))
  const dust = new T.BufferGeometry().setFromPoints(some)
  dust.setAttribute('look', new T.Float32BufferAttribute(some.flatMap(() => [roll() * 6.28, 0.4 + 0.6 * roll(), 0.0012 + 0.0045 * roll() ** 5, roll()]), 4))
  const motes = new T.Points(dust, wash(u, `attribute vec4 look; uniform vec3 from; uniform float time, tall, unit; varying vec4 lie; varying float thin;
    void main() {
      lie = look;
      vec3 p = mod(position + 0.02 * sin(time * 0.05 + look.x * vec3(1.0, 2.0, 3.0)) - from, ${BOX.toFixed(1)}) - ${(BOX / 2).toFixed(2)};
      float r = length(p), px = look.z / r * tall;
      thin = min(1.0, px / 2.2) * (1.0 - smoothstep(${(BOX * 0.36).toFixed(2)}, ${(BOX * 0.5).toFixed(2)}, r)) * smoothstep(0.02, 0.08, r);
      gl_PointSize = clamp(px, 2.2, tall * 0.02);
      gl_Position = projectionMatrix * viewMatrix * vec4(cameraPosition + p * unit, 1.0);
    }`, `${COMMON} uniform float much; varying vec4 lie; varying float thin;
    void main() {
      vec2 q = spun(lie.x + time * 0.1 * (lie.w - 0.5)) * (gl_PointCoord - 0.5) * 2.0; q.y /= lie.y;
      if (abs(q.x) + abs(q.y) > 0.95) discard;
      gl_FragColor = vec4(lie.w < 0.4 ? ${hue('#8d7fe0')} : lie.w < 0.75 ? ${hue('#6fb0d8')} : ${hue('#ffe0b0')}, 0.8 * thin * much);
    }`))
  for (const o of [marks, motes]) o.frustumCulled = false
  ;[marks.renderOrder, motes.renderOrder] = [-102, -95.5]
  root.add(back, marks, threads, motes)
  const box = (v: number) => ((v % BOX) + BOX) % BOX
  return {
    root,
    /** from: where the eyes are, in the measure of the void. unit: how much of what is drawn that is. sea: how much of the dark there is; the rest of it is only out in the open. */
    set(eyes: T.Vector3, from: T.Vector3, unit: number, much: number, time: number, tall: number) {
      root.visible = much > 0.004
      back.position.copy(marks.position.copy(eyes))
      threads.position.copy(from).multiplyScalar(-unit).add(eyes)
      threads.scale.setScalar(unit)
      Object.assign(u.much, { value: much })
      ;[u.time.value, u.tall.value, u.unit.value] = [time, tall, unit]
      u.from.value.set(box(from.x), box(from.y), box(from.z))
    },
    dispose: () => drop(root),
  }
}
