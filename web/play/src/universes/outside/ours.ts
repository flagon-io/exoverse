/** Our own: knots of galaxies, strung together by threads with next to nothing in between. From inside one flies along them, and from outside it is all of it. */
import * as T from 'three'
import { dice } from '@/rules/base/rough'
import { type Dot, dots, drop, hue, hull, mesh, Mold, rope, type Shared, solid, type Universal } from './kit'

const PAINTS = ['#ffe6c2', '#cfd8ff', '#ffc9e4', '#a9f0ff', '#ffd27a']
export function buildOurs(u: Shared): Universal {
  const roll = dice(41)
  const bell = () => (roll() + roll() + roll() - 1.5) / 1.5
  const any = () => new T.Vector3(bell(), bell(), bell())
  const knots: { at: T.Vector3; big: number }[] = []
  for (let i = 0; i < 9000 && knots.length < 230; i++) {
    const at = new T.Vector3(roll() * 2 - 1, roll() * 2 - 1, roll() * 2 - 1)
    // nobody lives in the voids, and at the rim they stand closer together, or there would be none
    if (at.length() < 0.95 && knots.every((k) => k.at.distanceTo(at) > 0.135)) knots.push({ at, big: 0.35 + 0.65 * roll() ** 3 })
  }
  const m = new Mold()
  const all: Dot[] = []
  const done = new Set<string>()
  const speck = (at: T.Vector3, size: number) => all.push({ at, paint: PAINTS[Math.floor(roll() * 5)], look: [roll() * 6.28, 0.3 + roll() * 0.7, size, roll()] })
  knots.forEach((a, i) => {
    const near = knots.map((k, j) => [k.at.distanceToSquared(a.at), j]).sort((p, q) => p[0] - q[0]).slice(1, a.big > 0.7 ? 6 : 4)
    for (const [, j] of near) {
      const name = [i, j].sort((p, q) => p - q).join()
      if (done.has(name)) continue
      done.add(name)
      const b = knots[j]
      const long = a.at.distanceTo(b.at)
      const [p, q] = [a.at.clone().lerp(b.at, 0.33).addScaledVector(any(), long * 0.2), a.at.clone().lerp(b.at, 0.67).addScaledVector(any(), long * 0.2)]
      const way = new T.CubicBezierCurve3(a.at, p, q, b.at)
      // a few strands, that part on the way and come together again
      const strands = 1 + Math.floor(roll() * 2.7)
      const [turn, off, over] = [roll() * 6.28, any().normalize(), any().normalize()]
      for (let n = 0; n < strands; n++) {
        const thin = (n ? 0.0011 : 0.0022) + 0.002 * roll() ** 2
        const wide = (n ? 0.022 : 0.004) * (0.6 + roll())
        const points = way.getPoints(10).map((o, i) => { const k = i / 10; const w = turn + n * 2.1 + k * 4; return o.addScaledVector(off, Math.sin(w) * wide * Math.sin(k * Math.PI)).addScaledVector(over, Math.cos(w) * wide * Math.sin(k * Math.PI)) })
        m.add(rope(points, (k) => thin + (n ? 0.004 : 0.02) * (a.big * Math.max(0, 1 - k * 2.4) ** 3 + b.big * Math.max(0, 1 - (1 - k) * 2.4) ** 3), n ? 3 : 5), { data: [roll(), long, a.big, b.big] })
      }
      for (let n = 0; n < 16; n++) {
        const k = roll()
        speck(way.getPoint(k * k * (3 - 2 * k)).addScaledVector(any(), 0.02 + 0.06 * Math.abs(k - 0.5)), 0.004 + 0.012 * roll() ** 4)
      }
    }
    m.add(new T.IcosahedronGeometry(0.0125 * a.big, 1), { at: new T.Matrix4().setPosition(a.at), what: 1, data: [roll(), 0, a.big, 0] })
    // where they meet it is bright, and crowded
    all.push({ at: a.at, paint: a.big > 0.6 ? '#ff6fb8' : '#a45cff', look: [roll() * 6.28, 1, 0.15 * a.big, 2] })
    for (let n = 0; n < 6 + a.big * 34; n++) speck(a.at.clone().addScaledVector(any(), 0.022 + 0.06 * a.big), 0.005 + 0.022 * roll() ** 4)
  })
  const root = new T.Group()
  root.add(hull(u, ['#151046', '#1d1a63', '#29278a'], 0.85), mesh(m.cast(), solid(u, '', `void color(inout vec3 c, vec3 n, float up, float face, float room) {
      float k = on.x, thick = kind > 0.5 ? 1.0 : max(more.z * pow(max(0.0, 1.0 - k * 2.6), 2.0), more.w * pow(max(0.0, 1.0 - (1.0 - k) * 2.6), 2.0));
      vec3 thin = mix(${hue('#4a6cf0')}, ${hue('#8a56f5')}, step(0.5, more.x));
      c = mix(thin, ${hue('#d957c8')}, edge(0.1, thick));
      c = mix(c, ${hue('#ff9a7a')}, edge(0.34, thick));
      c = mix(c, ${hue('#ffd98a')}, edge(0.6, thick));
      // a bright heart, and an edge in a deeper shade of the same
      c *= mix(0.42, 1.0, edge(0.5, face));
      c = mix(c, c + 0.35, edge(0.86, face) * edge(0.2, thick));
      if (kind < 0.5) c = mix(c, ${hue('#e8fbff')}, edge(0.965, 1.0 - abs(fract(k + more.x - time * 0.035 / (0.2 + more.y * 2.0)) - 0.5) * 2.0) * step(0.6, more.x) * 0.9);
      // what is on the far side sinks into the dark between
      float deep = clamp((room - max(0.0, out_ - 1.0)) / 1.9, 0.0, 1.0);
      c = mix(c, ${hue('#241f78')}, 0.86 * smoothstep(0.12, 0.85, deep));
    }`)), dots(u, all, '', '', `
      float r = length(q); if (r > 1.0) discard;
      c = mix(c, ${hue('#3a35a8')}, 0.8 * smoothstep(0.2, 0.9, clamp((room - max(0.0, out_ - 1.0)) / 1.9, 0.0, 1.0)));
      if (lie.w > 1.5) { r *= 1.12 + 0.12 * sin(atan(q.y, q.x) * 3.0 + lie.x) + 0.05 * sin(atan(q.y, q.x) * 8.0 - lie.x * 3.0); a = r > 1.0 ? 0.0 : r > 0.62 ? 0.1 : r > 0.34 ? 0.2 : 0.34; gl_FragColor = vec4(c, a * much); return; }
      float arm = cos(2.0 * atan(q.y, q.x) - 7.0 * log(r + 0.08) + lie.w * 6.0);
      float big = smoothstep(7.0, 12.0, px);
      a = mix(r < 0.34 ? 1.0 : r < 0.68 ? 0.6 : 0.28, r < 0.3 ? 1.0 : (arm > 0.1 ? 0.9 : 0.22) * (1.0 - step(0.92, r)), big);
      c = mix(c, vec3(1.0), step(r, 0.3) * 0.75);`))
  return { root, tick() {}, dispose: () => drop(root) }
}
