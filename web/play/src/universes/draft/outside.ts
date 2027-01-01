/** The First Draft: a sheet of paper, and on it a universe that somebody is still drawing. The pencil goes around, the ink comes after it, and then it is all rubbed out again. */
import * as T from 'three'
import { dice } from '@/rules/base/rough'
import { type Dot, dots, drop, hue, mesh, Mold, rope, type Shared, solid, type Universal } from '@/universes/outside/kit'

const ROUND = 64 // seconds from one start to the next
const [BALL, RING] = [0.36, 0.56]
const ease = (k: number) => { const v = Math.max(0, Math.min(1, k)); return v * v * (3 - 2 * v) }
const [WIDE, HIGH] = [1.62, 1.12]
/** What the paint has to know of how far it got: where the pencil line begins and ends, both from 0 to 1, and how much is inked. */
const NOTES = 'uniform vec3 drawn;'
export function buildDraft(u: Shared): Universal {
  const roll = dice(31)
  const with_ = { ...u, drawn: { value: new T.Vector3(0, 0.62, 0.4) } }
  const m = new Mold()
  const lean = new T.Matrix4().makeRotationFromEuler(new T.Euler(-0.08, 0.16, 0.07))
  const onto = (x: number, y: number, z: number) => new T.Matrix4().makeTranslation(x, y, z).premultiply(lean)
  m.add(new T.PlaneGeometry(WIDE, HIGH, 72, 48), { at: onto(0, 0, -0.3), what: 0, data: [WIDE, HIGH, 0, 1] })
  m.add(new T.SphereGeometry(BALL, 72, 48), { at: onto(0, 0, 0.02), what: 1 })
  const circle = (r: number, turn: T.Euler, thick: number, z: number, from: number, to: number, paint = '#4a4658') => {
    const q = new T.Matrix4().makeRotationFromEuler(turn)
    m.add(rope(Array.from({ length: 129 }, (_, i) => { const a = Math.PI / 2 - (i / 128) * Math.PI * 2; return new T.Vector3(Math.cos(a) * r, Math.sin(a) * r, 0).applyMatrix4(q) }), () => thick, 6), { at: onto(0, 0, z), what: 2, paint, data: [from, to, 0, 0] })
  }
  // the one the pencil is at, and those it did before
  circle(RING, new T.Euler(), 0.0062, 0.02, 0, 1)
  circle(0.47, new T.Euler(1.25, 0.25, 0), 0.0034, 0.02, 0, 0.45, '#5d6fb8')
  circle(0.5, new T.Euler(1.35, -0.5, 0), 0.0034, 0.02, 0.2, 0.7, '#5d6fb8')
  circle(0.43, new T.Euler(0.2, 1.3, 0), 0.0034, 0.02, 0.4, 0.95, '#5d6fb8')
  // small ones on their way around: some are done, and some are not
  ;([[0.62, 0.26, 0.12, 0.062, '#ff7a5c'], [-0.58, -0.3, 0.16, 0.05, '#43cfc4'], [-0.47, 0.37, 0.05, 0.036, '#ffd046'], [0.44, -0.4, 0.2, 0.034, '#b98bff'], [0.74, -0.12, 0.1, 0.026, '#ff8fc4']] as const).forEach(([x, y, z, r, paint], i) => m.add(new T.SphereGeometry(r, 28, 20), { at: onto(x, y, z), what: 3, paint, data: [0.14 + i * 0.15, r, i, 0] }))
  // sheets that didn't work out
  for (let i = 0; i < 9; i++) {
    const a = i * 0.72 + roll() * 0.4
    const s = 0.12 + 0.1 * roll()
    m.add(new T.PlaneGeometry(s * 1.4, s, 14, 10), { what: 0, at: new T.Matrix4().makeTranslation(0, 0, 0), data: [s * 1.4, s, i + 1, a] })
  }
  const root = new T.Group()
  const paint = solid(with_, `
    if (what < 0.5) {
      vec2 q = uv * 2.0 - 1.0;
      if (data.z < 0.5) {
        // it was rolled up for a long time, and the corners remember
        float a = max(0.0, q.x + q.y - 1.25), b = max(0.0, -q.x - q.y - 1.35), k = max(0.0, -q.x + q.y - 1.55), wave = sin(q.x * 2.4 + time * 0.23) * 0.022 + sin(q.y * 3.1 - time * 0.19) * 0.014;
        p += n * (wave + a * a * 0.9 + b * b * 0.8 + k * k * 1.2) - vec3(a * a * 0.42 - b * b * 0.36 - k * k * 0.5, a * a * 0.42 - b * b * 0.36 + k * k * 0.5, 0.0);
        n = normalize(n - vec3(1.6 * a + 0.06 * cos(q.x * 2.4 + time * 0.23) - 1.4 * b - 2.0 * k, 1.6 * a - 1.4 * b + 2.0 * k, 0.0));
      } else {
        float t = time * 0.06 * (1.0 + 0.3 * sin(data.z * 5.0)) + data.z * 1.7, bow = 0.35 * position.x * position.x / data.x;
        p.z += bow; n = normalize(vec3(-0.7 * position.x / data.x, 0.0, 1.0));
        p.yz = spun(t) * p.yz; n.yz = spun(t) * n.yz; p.xz = spun(t * 0.7) * p.xz; n.xz = spun(t * 0.7) * n.xz;
        float o = data.w + time * 0.012; p += vec3(cos(o) * 0.88, sin(o) * 0.8, 0.12 * sin(data.z * 2.3 + o));
      }
    }`, `
    float dash(float s, float each) { return step(0.42, fract(s / each)); }
    float seg(vec2 p, vec2 a, vec2 b) { vec2 o = p - a, d = b - a; float k = dot(o, d) / dot(d, d); return length(o - d * clamp(k, 0.0, 1.0)); }
    void color(inout vec3 c, vec3 n, float up, float face, float room) {
      vec3 graphite = ${hue('#4a4658')}, paper = ${hue('#f1e6cb')}, blue = ${hue('#7f9fd6')};
      if (kind < 0.5) {
        vec2 q = (on - 0.5) * more.xy; bool big = more.z < 0.5;
        float each = big ? 0.04 : 0.02;
        c = paper;
        c = mix(c, blue, 0.4 * max(line(abs(fract(q.x / each) - 0.5) - 0.5, 0.02), line(abs(fract(q.y / each) - 0.5) - 0.5, 0.02)));
        if (big) {
          c = mix(c, blue, 0.75 * max(line(abs(fract(q.x / 0.2) - 0.5) - 0.5, 0.009), line(abs(fract(q.y / 0.2) - 0.5) - 0.5, 0.009)));
          float r = length(q), a = atan(q.y, q.x), g = 0.0;
          // what it is built on: a cross, two tangents, a square around it, and how large it is to be
          g = max(g, line(q.x, 0.0016)); g = max(g, line(q.y, 0.0016));
          g = max(g, line(q.x + q.y, 0.0011) * dash(q.x, 0.03)); g = max(g, line(q.x - q.y, 0.0011) * dash(q.x, 0.03));
          g = max(g, line(max(abs(q.x), abs(q.y)) - ${(BALL * 1.22).toFixed(3)}, 0.0013));
          g = max(g, line(r - 0.5, 0.0013) * dash(a, 0.06)); g = max(g, line(r - 0.24, 0.0012)); g = max(g, line(abs(q.x) + abs(q.y) - 0.62, 0.0011));
          g = max(g, line(q.y + 0.5, 0.0014) * step(abs(q.x), ${BALL.toFixed(3)}));
          g = max(g, line(abs(q.x) - ${BALL.toFixed(3)}, 0.0014) * step(q.y, 0.0));
          g = max(g, (1.0 - edge(0.0025, min(seg(vec2(abs(q.x), abs(q.y + 0.5)), vec2(${BALL.toFixed(3)}, 0.0), vec2(${(BALL - 0.03).toFixed(3)}, 0.011)), 1.0))));
          c = mix(c, graphite, 0.62 * g);
          // in the margins, tries at a galaxy, a wave and a cube
          vec2 s = q - vec2(-0.64, 0.38); float sr = length(s);
          float m_ = line(sin(2.0 * atan(s.y, s.x) - 60.0 * sr), 0.2) * step(sr, 0.1);
          s = q - vec2(0.63, 0.12); m_ = max(m_, line(s.y - 0.035 * sin(s.x * 40.0), 0.002) * step(abs(s.x), 0.12)); m_ = max(m_, line(s.y, 0.0012) * step(abs(s.x), 0.14));
          s = q - vec2(-0.66, -0.36); m_ = max(m_, line(max(abs(s.x), abs(s.y)) - 0.05, 0.002)); m_ = max(m_, line(max(abs(s.x - 0.03), abs(s.y - 0.03)) - 0.05, 0.0014));
          s = q - vec2(0.62, -0.42); m_ = max(m_, max(line(s.y - 0.03, 0.002), max(line(s.y, 0.002), line(s.y + 0.03, 0.002) * step(s.x, 0.02))) * step(abs(s.x + 0.0), 0.1) * step(0.12, fract(s.x * 21.0 + sin(floor(s.x * 21.0) * 3.0))));
          c = mix(c, graphite, 0.8 * m_);
          // and the ball throws its shade in strokes
          float sh = length((q - vec2(-0.05, -0.07)) * vec2(1.0, 1.05)) - ${BALL.toFixed(3)};
          c = mix(c, graphite, 0.45 * (1.0 - edge(0.03, sh)) * line(fract((q.x + q.y) / 0.022) - 0.5, 0.13));
          // where it was rubbed out it never comes quite clean
          c = mix(c, ${hue('#e2d5b6')}, 0.6 * edge(0.25, sin(q.x * 9.0 + 2.0 * sin(q.y * 7.0)) * sin(q.y * 11.0 + q.x * 3.0)));
          float rim = max(abs(q.x) / more.x, abs(q.y) / more.y); c = mix(c, ${hue('#d8c69f')}, edge(0.494, rim));
        } else {
          float r = length(q) / more.y, k = mod(more.z, 3.0);
          float g = k < 1.0 ? line(r - 0.3, 0.02) : k < 2.0 ? line(sin(2.0 * atan(q.y, q.x) - 22.0 * r), 0.25) * step(r, 0.4) : line(max(abs(q.x), abs(q.y)) / more.y - 0.28, 0.02);
          g = max(g, (1.0 - edge(0.035, min(seg(q / more.y, vec2(-0.6, -0.4), vec2(0.6, 0.4)), seg(q / more.y, vec2(-0.6, 0.4), vec2(0.6, -0.4))))) * step(0.5, mod(more.z, 2.0)));
          c = mix(c, mod(more.z, 2.0) > 0.5 ? ${hue('#e2553f')} : graphite, g * 0.85);
        }
        c = gl_FrontFacing ? c : ${hue('#e0d2b0')};
        c = mix(c * vec3(0.66, 0.62, 0.78), c, edge(0.1, abs(up)));
      } else if (kind < 1.5) {
        // inked as far as it got, by a line that nobody drew with a ruler
        vec3 l = normalize(at); float lon = atan(l.x, l.z), lat = asin(clamp(l.y, -1.0, 1.0));
        float side = drawn.z * 2.3 - 1.15 - l.x - 0.07 * sin(l.y * 13.0) - 0.025 * sin(l.y * 31.0 + 1.0);
        vec2 g = vec2(lon, lat) / (PI / 12.0);
        float net = max(line(abs(fract(g.x) - 0.5) - 0.5, 0.012) * step(abs(lat), 1.35), line(abs(fract(g.y) - 0.5) - 0.5, 0.012));
        float inked = edge(0.0, side);
        if (inked < 0.02 && net < 0.25 && face > 0.075) discard;
        float s = sin(lat * 9.0 + 1.6 * sin(lon * 2.0 + lat * 3.0) + 0.8 * sin(lon * 5.0));
        vec3 sea = mix(${hue('#2f49b8')}, ${hue('#4f7bea')}, edge(-0.1, s));
        sea = mix(sea, ${hue('#ff7a5c')}, edge(0.62, s)); sea = mix(sea, ${hue('#ffd046')}, edge(0.88, s));
        sea = mix(sea, ${hue('#1d1838')}, max(line(s + 0.1, 0.05), line(s - 0.62, 0.05)));
        vec2 f = fract(g * 1.5) - 0.5; float h = roll(floor(g * 1.5));
        sea = mix(sea, ${hue('#fff6dc')}, step(0.8, h) * step(s, 0.5) * (1.0 - edge(0.05 + 0.12 * fract(h * 37.0), length(f * vec2(cos(lat), 1.0)))));
        // shade in strokes, crossed where it is deepest
        float cross_ = max(line(fract((at.x + at.y) * 26.0) - 0.5, 0.12) * (1.0 - edge(0.12, up)), line(fract((at.x - at.y) * 26.0) - 0.5, 0.12) * (1.0 - edge(-0.25, up)));
        sea = mix(sea, ${hue('#1d1838')}, 0.85 * cross_);
        vec3 bare = mix(paper, graphite, max(net * 0.9, 1.0 - edge(0.075, face)));
        c = mix(bare, sea, inked);
        c = mix(c, ${hue('#1d1838')}, line(side, 0.012));
      } else if (kind < 2.5) {
        float k = on.x, a = mix(more.x, more.y, drawn.x), b = more.x + (more.y - more.x) * drawn.y;
        if (more.y > 0.99 && more.x < 0.01) { a = drawn.x; b = drawn.y; if (k < a || k > b) discard; }
        else { k = (k - 0.0); if (drawn.y < more.x || k > (drawn.y - more.x) * 3.0 || k < (drawn.x - more.x) * 3.0) discard; }
        c = mix(c * 0.7, c, edge(0.0, up));
      } else {
        float done = edge(more.x, drawn.y) * (1.0 - edge(more.x, drawn.x));
        float lat = on.y * 8.0, lon = on.x * 12.0;
        float net = max(line(abs(fract(lon) - 0.5) - 0.5, 0.03), line(abs(fract(lat) - 0.5) - 0.5, 0.03));
        if (done < 0.5 && net < 0.25 && face > 0.2) discard;
        c = mix(graphite, mix(lit(c, up), ${hue('#1d1838')}, line(fract((on.x * 2.0 + on.y) * 9.0) - 0.5, 0.14) * (1.0 - edge(-0.1, up))), done);
      }
    }`, T.DoubleSide, NOTES)
  root.add(mesh(m.cast(), paint))
  const turned = (p: [r: number, y: number][], sides: number, what: number, paint_: string, into: Mold) => {
    for (let i = 1; i < p.length; i++) into.add(new T.CylinderGeometry(p[i][0], p[i - 1][0], p[i][1] - p[i - 1][1], sides, 1, true).toNonIndexed().translate(0, (p[i][1] + p[i - 1][1]) / 2, 0), { what, paint: paint_, data: [i, 0, 0, 0] })
  }
  /** Drawn with its point in the middle, and the rest of it above. */
  const tool = (build: (m: Mold) => void) => {
    const into = new Mold()
    build(into)
    const g = into.cast()
    const flat = g.toNonIndexed()
    flat.computeVertexNormals()
    g.dispose()
    const o = mesh(flat, solid(u, '', `void color(inout vec3 c, vec3 n, float up, float face, float room) {
      c = mix(mix(c * vec3(0.5, 0.45, 0.62), c * vec3(0.78, 0.74, 0.86), edge(-0.25, up)), c, edge(0.2, up));
    }`, T.DoubleSide))
    root.add(o)
    return o
  }
  const pencil = tool((into) => {
    turned([[0.0005, 0], [0.0085, 0.034]], 6, 0, '#35313f', into)
    turned([[0.0085, 0.034], [0.03, 0.115]], 6, 0, '#f0cf9a', into)
    turned([[0.03, 0.115], [0.03, 0.56]], 6, 0, '#ffb52e', into)
    turned([[0.032, 0.56], [0.032, 0.575], [0.029, 0.58], [0.032, 0.59], [0.032, 0.61]], 12, 0, '#c9d2e0', into)
    turned([[0.028, 0.61], [0.028, 0.65], [0.02, 0.667], [0.0005, 0.67]], 12, 0, '#ff7f9c', into)
  })
  const rubber = tool((into) => {
    into.add(new T.BoxGeometry(0.08, 0.07, 0.05).translate(0, 0.035, 0), { paint: '#ff9db3' })
    into.add(new T.BoxGeometry(0.086, 0.11, 0.056).translate(0, 0.125, 0), { paint: '#3f63d6' })
    into.add(new T.BoxGeometry(0.0868, 0.02, 0.0568).translate(0, 0.09, 0), { paint: '#fff6dc' })
  })
  // what is rubbed off floats away
  const crumbs: Dot[] = Array.from({ length: 420 }, () => ({ at: new T.Vector3(roll() * 6.28, roll(), (roll() - 0.5)), paint: one(roll, ['#ff9db3', '#d8c69f', '#8a8494']), look: [roll() * 3, 0.35 + 0.4 * roll(), 0.005 + 0.007 * roll(), roll()] }))
  root.add(dots(with_, crumbs, '', 'float k = fract(look.w + time * 0.02); float r = 0.45 + 0.55 * k; p = vec3(cos(position.x + time * 0.01) * r, sin(position.x + time * 0.01) * r * 0.8 - 0.1 * k, position.z * 0.7 * k + 0.05); size *= sin(k * PI);', 'a = step(max(abs(q.x), abs(q.y)), 0.7);'))
  const [tip, way] = [new T.Vector3(), new T.Vector3()]
  const hold = (o: T.Object3D, k: number, near: number, time: number, rest: [number, number, number], lean_: number) => {
    const a = Math.PI / 2 - k * Math.PI * 2
    tip.set(Math.cos(a) * RING, Math.sin(a) * RING, 0.03).applyMatrix4(lean)
    way.set(...rest)
    way.y += 0.02 * Math.sin(time * 0.5)
    tip.lerp(way, 1 - near)
    o.position.copy(tip)
    o.rotation.set(0.72 + 0.03 * Math.sin(time * 2.1) * near, 0.1, lean_ + 0.12 * Math.cos(a) * near)
  }
  return {
    root,
    tick({ time }) {
      const k = (((time + ROUND * 0.27) / ROUND) % 1 + 1) % 1
      const [draw, rub] = [ease(k / 0.52), ease((k - 0.66) / 0.28)]
      // the ink follows the pencil, and goes before it does
      with_.drawn.value.set(rub, draw, Math.max(0, ease((k - 0.08) / 0.56) - rub * 1.05))
      hold(pencil, draw, k < 0.52 ? 1 - ease((0.03 - k) / 0.03) : 1 - ease((k - 0.52) / 0.05), time, [0.55, 0.12, 0.42], -0.62)
      hold(rubber, rub, k < 0.66 ? ease((k - 0.6) / 0.06) : 1 - ease((k - 0.94) / 0.05), time, [-0.72, -0.05, 0.3], 0.5)
    },
    dispose: () => drop(root),
  }
}
const one = (roll: () => number, all: string[]) => all[Math.floor(roll() * all.length)]
