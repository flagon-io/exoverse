/** Sugarfall: something sweet that somebody bit a piece out of. Syrup comes down on it from nowhere, runs over the side and drips off, and spun sugar goes around it. */
import * as T from 'three'
import { dice } from '@/rules/base/rough'
import { type Dot, dots, drop, hue, hull, mesh, Mold, rope, type Shared, solid, type Universal } from '@/universes/outside/kit'

/** From the outside in: how large, how wide the bite is in it, and what it is made of. */
const LAYERS: [r: number, bite: number, paint: string][] = [[0.6, 2.05, '#ff7ab5'], [0.505, 1.78, '#fff0dc'], [0.425, 1.5, '#43cfc4'], [0.335, 1.2, '#ffd046'], [0.245, 0.86, '#8f5cf0']]
const CORE = 0.165
const [TILT, SPIN] = [new T.Matrix4().makeRotationFromEuler(new T.Euler(0.3, 0, -0.2)), 0.035]
export function buildCandy(u: Shared): Universal {
  const roll = dice(23)
  const some = <V,>(all: V[]) => all[Math.floor(roll() * all.length)]
  const m = new Mold()
  const middle = Math.PI / 2 + 0.1 // of the bite, so that it opens toward us
  LAYERS.forEach(([r, bite, paint], i) => {
    m.add(new T.SphereGeometry(r, i ? 48 : 96, i ? 28 : 72, middle + bite / 2, Math.PI * 2 - bite), { what: i ? 1 : 0, paint, data: [r, i, 0, 0] })
    const inner = LAYERS[i + 1]?.[0] ?? CORE * 0.6
    for (const side of [1, -1]) {
      const a = middle + (side * bite) / 2
      const g = new T.PlaneGeometry(1, 1, 1, 56)
      const [p, n] = [g.getAttribute('position'), g.getAttribute('normal')]
      for (let k = 0; k < p.count; k++) {
        const [s, t] = [inner * 0.97 + (p.getX(k) + 0.5) * (r - inner * 0.97), (p.getY(k) + 0.5) * Math.PI]
        p.setXYZ(k, -Math.cos(a) * Math.sin(t) * s, Math.cos(t) * s, Math.sin(a) * Math.sin(t) * s)
        n.setXYZ(k, -Math.sin(a) * side, 0, -Math.cos(a) * side)
      }
      m.add(g, { what: 2, paint, data: [r, i, inner, 0] })
    }
  })
  m.add(new T.SphereGeometry(CORE, 40, 28), { what: 3, paint: '#fff2b0' })
  // what comes down coils up before it lies flat, as syrup does
  const coil: T.Vector3[] = []
  for (let i = 0; i <= 190; i++) {
    const k = i / 190
    const turn = Math.min(1, k / 0.72)
    const r = 0.2 * (1 - turn) ** 0.85 + 0.006
    const a = turn * Math.PI * 2 * 5.5
    const rise = Math.max(0, (k - 0.72) / 0.28)
    coil.push(new T.Vector3(Math.cos(a) * r + 0.05 * Math.sin(rise * 5) * rise, 0.585 + 0.15 * turn ** 1.15 + 0.42 * rise, Math.sin(a) * r + 0.03 * Math.sin(rise * 7) * rise))
  }
  m.add(rope(coil, (k) => (k < 0.72 ? 0.036 - 0.012 * (k / 0.72) : 0.024 - 0.019 * ((k - 0.72) / 0.28) ** 0.6), 8), { what: 4, paint: '#ff9a2e' })
  const ball = () => new T.IcosahedronGeometry(1, 2)
  for (let i = 0; i < 16; i++) m.add(ball(), { what: 5, paint: '#ff9a2e', data: [(i + roll()) / 16, roll() * 6.28, 0.08 + 0.34 * roll(), 0.012 + 0.016 * roll()] })
  const at = (a: number, r: number, y: number, size: number | [number, number, number], turn = new T.Euler()) => new T.Matrix4().compose(new T.Vector3(Math.cos(a) * r, y, Math.sin(a) * r), new T.Quaternion().setFromEuler(turn), typeof size === 'number' ? new T.Vector3(size, size, size) : new T.Vector3(...size))
  const any = () => new T.Euler(roll() * 6.28, roll() * 6.28, roll() * 6.28)
  // two arms of spun sugar, fat where they begin and thin where they end
  for (let i = 0; i < 230; i++) {
    const k = (i / 230) ** 0.85
    const a = (i % 2) * Math.PI + k * 3.7 + (roll() - 0.5) * 0.22
    const s = (0.085 * (1 - k) ** 0.8 + 0.012) * (0.6 + 0.6 * roll())
    m.add(new T.IcosahedronGeometry(1, s > 0.055 ? 3 : s > 0.028 ? 2 : 1), { at: at(a, 0.73 + 0.24 * k + (roll() - 0.5) * 0.08, (roll() - 0.5) * 0.07 * (1 - k * 0.6), [s, s * 0.8, s]), what: 6, paint: ['#ffb3d9', '#ffd6ec', '#a8e4ff', '#ff8fc8'][(i % 2) * 2 + +(roll() < 0.4)], data: [0, 0, 0, 0] })
  }
  for (let i = 0; i < 34; i++) {
    const [r, a, y] = [0.68 + 0.3 * roll(), roll() * 6.28, (roll() - 0.5) * 0.05]
    m.add(rope(Array.from({ length: 36 }, (_, k) => new T.Vector3(Math.cos(a + k * 0.095) * (r + k * 0.001), y + 0.012 * Math.sin(k * 0.3 + i), Math.sin(a + k * 0.095) * (r + k * 0.001))), (k) => 0.0024 * Math.sin(k * Math.PI) + 0.0004, 3), { what: 6, paint: some(['#ffd6ec', '#fff3e6', '#a8e4ff']) })
  }
  const SWEET = ['#ff4f8f', '#ffd046', '#43cfc4', '#8f5cf0', '#fff0dc', '#ff8a3c']
  for (let i = 0; i < 130; i++) m.add(new T.CapsuleGeometry(0.0042, 0.016, 2, 6), { at: at(roll() * 6.28, 0.66 + 0.34 * roll(), (roll() - 0.5) * 0.16, 0.8 + roll() * 0.9, any()), what: 7, paint: some(SWEET) })
  for (let i = 0; i < 11; i++) {
    const [a, r, y, s, paint] = [i * 0.571 + 0.3 * roll(), 0.72 + 0.22 * roll(), (roll() - 0.5) * 0.2, 0.024 + 0.022 * roll(), some(SWEET)]
    const whole = at(a, r, y, s, any())
    const put = (g: T.BufferGeometry, what: number, c: string, x = 0, turn = 0) => m.add(g, { at: whole.clone().multiply(new T.Matrix4().makeTranslation(x, 0, 0)).multiply(new T.Matrix4().makeRotationZ(turn)), what, paint: c, data: [i, 0, 0, 0] })
    if (i % 2) { put(new T.CylinderGeometry(1.25, 1.25, 0.42, 36).rotateZ(Math.PI / 2).rotateY(Math.PI / 2), 8, paint); put(new T.CylinderGeometry(0.09, 0.09, 3.6, 8).rotateZ(Math.PI / 2), 7, '#fff8ea', -2.6) }
    else { put(new T.SphereGeometry(0.8, 18, 12).scale(1.15, 1, 1), 8, paint); for (const x of [-1, 1]) put(new T.ConeGeometry(0.62, 0.8, 10), 7, paint, x * 1.22, x * Math.PI / 2) }
  }
  const crumbs: Dot[] = Array.from({ length: 900 }, () => { const [a, r] = [roll() * 6.28, 0.66 + 0.4 * Math.sqrt(roll())]; return { at: new T.Vector3(Math.cos(a) * r, (roll() + roll() - 1) * 0.07, Math.sin(a) * r), paint: some(['#fff8ea', '#ffc2e2', '#bdeeff', '#ffe28a']), look: [roll() * 3, 0.6 + 0.4 * roll(), 0.004 + 0.006 * roll() ** 3, 0] } })
  const root = new T.Group()
  const round = { ...u, tilt: { value: new T.Matrix3().setFromMatrix4(TILT) } }
  const TURN = `uniform mat3 tilt;`
  root.add(hull(u, ['#3a0f3f', '#561852', '#74225f'], 0.8), mesh(m.cast(), solid(round, `
    if (what < 0.5) {
      float lon = atan(p.z, p.x);
      n = normalize(position); p += n * 0.02 * smoothstep(0.0, 0.05, n.y - drip(lon));
    } else if (what > 2.5 && what < 3.5) p *= 1.0 + 0.03 * sin(time * 0.9);
    else if (what > 4.5 && what < 5.5) {
      // each swells, lets go, falls faster and faster, and is gone before it is back
      float k = fract(data.x + time * 0.045), fall = max(0.0, k - 0.3) / 0.7;
      float s = data.w * smoothstep(0.0, 0.3, k) * (1.0 - smoothstep(0.75, 1.0, k));
      p = position * s * vec3(1.0, 1.0 + 0.9 * fall, 1.0) + vec3(cos(data.y) * data.z, -sqrt(0.36 - data.z * data.z) - 0.42 * fall * fall, sin(data.y) * data.z);
    } else if (what > 5.5) {
      float a = -time * ${SPIN};
      p.xz = spun(a) * p.xz; n.xz = spun(a) * n.xz; p = tilt * p; n = tilt * n;
    }`, `
    void color(inout vec3 c, vec3 n, float up, float face, float room) {
      float gloss = dot(n, normalize(normalize(toEye) + sun));
      vec3 deep = c * c * vec3(0.75, 0.5, 0.8);
      if (kind < 0.5) {
        vec3 l = normalize(at); float lon = atan(l.z, l.x);
        float s = sin(lon * 7.0 + l.y * 6.0 + 0.7 * sin(l.y * 9.0 + lon * 2.0));
        c = mix(c, ${hue('#fff0e6')}, edge(0.15, s));
        c = mix(c, ${hue('#e8327f')}, line(s - 0.15, 0.09));
        float d = l.y - drip(lon);
        vec3 syrup = mix(${hue('#e2560f')}, ${hue('#ff9a2e')}, edge(0.035, d));
        syrup = mix(syrup, ${hue('#ffc65c')}, edge(0.09 + 0.02 * sin(lon * 5.0), d));
        c = lit(mix(mix(c, c * 0.45, edge(-0.03, d)), syrup, edge(0.0, d)), up);
        // a shine as one draws it: a bent stroke, and a dab next to it
        vec3 h = normalize(normalize(toEye) + sun), s_ = normalize(cross(h, vec3(0.2, 1.0, 0.1))); float x = dot(n, s_), y = dot(n, cross(s_, h)) + 0.6 * x * x;
        float shine = max(1.0 - edge(0.04, abs(y - 0.05) + 0.1 * abs(x)) , 0.0) * (1.0 - edge(0.2, abs(x + 0.03))); shine = max(shine, 1.0 - edge(0.03, length(vec2(x - 0.27, y - 0.05))));
        c = mix(c, ${hue('#fffaf0')}, shine * step(0.0, dot(n, h)) * 0.92);
      } else if (kind < 1.5) {
        c = lit(mix(c, deep, edge(0.55, sin(at.y * 90.0 / (1.0 + more.y) + 2.0 * sin(atan(at.z, at.x) * 5.0))) * 0.6), up);
      } else if (kind < 2.5) {
        // cut clean through, one sees how often it was dipped
        float r = length(at), k = (r - more.z) / (more.x - more.z), a = atan(at.y, length(at.xz));
        r = k + 0.05 * sin(a * 9.0 + more.y * 2.0) + 0.03 * sin(a * 23.0);
        vec3 pale = mix(c, vec3(1.0, 0.97, 0.9), 0.62);
        c = mix(c, pale, edge(0.3, r) * (1.0 - edge(0.46, r)));
        c = mix(c, deep, edge(0.62, r) * (1.0 - edge(0.7, r)));
        c = mix(c, pale, edge(0.84, r));
        // sugar grains
        vec2 g = vec2(a * 26.0 * more.x, k * 5.0) * 2.0; vec2 f = fract(g) - 0.5; float h = roll(floor(g) + more.y);
        c = mix(c, vec3(1.0, 0.98, 0.92), step(0.86, h) * (1.0 - edge(0.2, length(f))) * (1.0 - smoothstep(0.1, 0.3, fwidth(g.x))));
        c *= mix(vec3(0.66, 0.6, 0.9), vec3(1.0), edge(-0.05, up));
        // the heart of it shines on what is close
        c = mix(c, c * vec3(1.35, 1.2, 0.8) + 0.06, 1.0 - edge(0.3 + 0.012 * sin(a * 8.0 + time), length(at)));
      } else if (kind < 3.5) c = mix(${hue('#ffb52e')}, mix(c, vec3(1.3, 1.25, 1.1), edge(0.8, face)), edge(0.42, face));
      else if (kind < 5.5) {
        c = mix(${hue('#e2560f')}, c, edge(-0.1, up));
        c = mix(c, ${hue('#ffc65c')}, edge(0.45, up));
        c = mix(c, ${hue('#fffaf0')}, edge(0.965, gloss));
      } else if (kind < 6.5) c = mix(mix(c * vec3(0.62, 0.5, 0.86), c * vec3(0.92, 0.8, 0.96), edge(-0.3, up)), mix(c, vec3(1.0, 0.97, 0.98), 0.45 * edge(0.72, up)), edge(0.15, up));
      else if (kind < 7.5) c = lit(c, up);
      else {
        vec2 q = on - 0.5; float s = sin(atan(at.y, at.x) * 3.0 + on.x * 25.0);
        c = lit(mix(c, ${hue('#fff8ea')}, edge(0.0, s)), up);
        c = mix(c, vec3(1.0), edge(0.97, gloss));
      }
      c = mix(c, ${hue('#74225f')}, 0.4 * smoothstep(0.7, 1.9, room - max(0.0, out_ - 1.0)));
    }`, T.DoubleSide, `${TURN} float drip(float lon) { return 0.5 - 0.42 * pow(0.5 + 0.5 * sin(lon * 5.0 + 1.3), 3.0) - 0.3 * pow(0.5 + 0.5 * sin(lon * 8.0 + 4.0), 5.0) - 0.03 * sin(lon * 3.0 + time * 0.12); }`)), dots(round, crumbs, TURN, `p.xz = spun(-time * ${SPIN * 1.4}) * p.xz; p = tilt * p;`))
  return { root, tick() {}, dispose: () => drop(root) }
}
