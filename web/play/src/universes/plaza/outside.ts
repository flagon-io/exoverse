/** The mall of all universes: a tower that bends around until it stands on its own roof, with a quarter turn too many, so that every floor is also a wall. */
import * as T from 'three'
import { dice } from '@/rules/base/rough'
import { type Dot, dots, drop, hue, hull, mesh, Mold, type Shared, solid, type Universal } from '@/universes/outside/kit'

const [STOREYS, PITCH] = [132, 0.75]
const path = (a: number) => new T.Vector3(0.62 * Math.cos(a) + 0.085 * Math.cos(2 * a), 0.62 * Math.sin(a) - 0.085 * Math.sin(2 * a), 0.1 * Math.sin(3 * a))
const PATH = 'vec3 path(float a) { return vec3(0.62 * cos(a) + 0.085 * cos(2.0 * a), 0.62 * sin(a) - 0.085 * sin(2.0 * a), 0.1 * sin(3.0 * a)); }'
const NEON = ['#ff5fb0', '#5fe0ff', '#ffd23f', '#b98bff']
/** Signs, each in flat colors, from -1 to 1. */
const SIGNS = /* glsl */ `
  float box(vec2 p, vec2 b) { vec2 d = abs(p) - b; return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0); }
  float bar(vec2 p, vec2 a, vec2 b, float r) { vec2 o = p - a, d = b - a; return length(o - d * clamp(dot(o, d) / dot(d, d), 0.0, 1.0)) - r; }
  float sign_(vec2 q, float which) {
    if (which < 0.5) { float a = atan(q.x, q.y), k = PI / 5.0; a = mod(a + k, 2.0 * k) - k; vec2 p = length(q) * vec2(abs(sin(a)), cos(a)); return dot(p - vec2(0.0, 0.72), normalize(vec2(1.0, 0.52))); }
    if (which < 1.5) return min(bar(q, vec2(-0.42, -0.62), vec2(0.42, 0.62), 0.1), min(abs(length(q - vec2(-0.4, 0.4)) - 0.2) - 0.09, abs(length(q - vec2(0.4, -0.4)) - 0.2) - 0.09));
    if (which < 2.5) return min(bar(q, vec2(0.0, -0.6), vec2(0.0, 0.45), 0.14), min(bar(q, vec2(0.0, 0.6), vec2(-0.45, 0.1), 0.14), bar(q, vec2(0.0, 0.6), vec2(0.45, 0.1), 0.14)));
    if (which < 3.5) { vec2 p = vec2(abs(q.x), q.y + 0.72) / 1.35, a = p - vec2(0.0, 1.0), b = p - 0.5 * max(p.x + p.y, 0.0); return p.x + p.y > 1.0 ? length(p - vec2(0.25, 0.75)) - 0.35355 : sqrt(min(dot(a, a), dot(b, b))) * sign(p.x - p.y); }
    if (which < 4.5) return min(box(q - vec2(-0.1, -0.12), vec2(0.42, 0.4)), abs(length(q - vec2(0.36, -0.08)) - 0.22) - 0.07);
    if (which < 5.5) { vec2 p = vec2(q.x, abs(q.y)); return max(length(p + vec2(0.0, 0.42)) - 0.95, 0.17 - length(q)); }
    if (which < 6.5) return min(bar(q, vec2(0.25, 0.7), vec2(-0.25, 0.02), 0.12), min(bar(q, vec2(-0.25, 0.02), vec2(0.25, 0.02), 0.12), bar(q, vec2(0.25, 0.02), vec2(-0.2, -0.7), 0.12)));
    return min(box(q - vec2(0.0, -0.16), vec2(0.46, 0.42)), max(abs(length(q - vec2(0.0, 0.28)) - 0.26) - 0.06, -q.y));
  }`
export function buildPlaza(u: Shared): Universal {
  const roll = dice(7)
  const some = <V,>(all: V[]) => all[Math.floor(roll() * all.length)]
  // as many storeys to the mile in the corners as anywhere else
  const [long, turns]: [number[], number[]] = [[0], []]
  for (let i = 1; i <= 2400; i++) long.push(long[i - 1] + path((i / 2400) * Math.PI * 2).distanceTo(path(((i - 1) / 2400) * Math.PI * 2)))
  for (let i = 0, j = 0; i <= STOREYS; i++) { while (j < 2400 && long[j] < (long[2400] * i) / STOREYS) j++; turns.push((j / 2400) * Math.PI * 2) }
  const stands = turns.map((a) => {
    const up = path(a + 0.01).sub(path(a - 0.01)).normalize()
    const side = new T.Vector3().crossVectors(up, new T.Vector3(0, 0, 1)).normalize()
    return { at: path(a), basis: new T.Matrix4().makeBasis(side, up, new T.Vector3().crossVectors(side, up)).multiply(new T.Matrix4().makeRotationY(a * PITCH)) }
  })
  /** Somewhere on or off a storey, by how it stands itself. */
  const spot = (i: number, x: number, y: number, z: number) => { const s = stands[((i % STOREYS) + STOREYS) % STOREYS]; return new T.Vector3(x, y, z).applyMatrix4(s.basis).add(s.at) }
  const wide: number[] = []
  while (wide.length < STOREYS) { const w = 0.105 + 0.045 * roll(); for (let n = 4 + Math.floor(roll() * 8); n > 0 && wide.length < STOREYS; n--) wide.push(w) }
  const m = new Mold()
  const AROUND = [[-1, 1, 1, 1], [1, 1, 1, -1], [1, -1, -1, -1], [-1, -1, -1, 1]]
  const high = long[2400] / STOREYS
  for (let i = 0; i < STOREYS; i++) {
    const [h, w] = [wide[i], wide[i] * 0.9]
    const j = i + 1
    const group = wide.indexOf(h)
    const last = j === STOREYS
    AROUND.forEach(([ax, az, bx, bz], f) => {
      // the last one closes on the first, by then a side further round
      const top = (x: number, z: number) => (last ? new T.Vector3(x * w, 0, z * w).applyMatrix4(stands[STOREYS].basis).add(stands[STOREYS].at) : spot(j, x * w, 0, z * w))
      m.quad(spot(i, ax * w, 0, az * w), spot(i, bx * w, 0, bz * w), top(bx, bz), top(ax, az), { what: 1, data: [i, f, group, 14] })
    })
    const s = stands[i]
    m.add(new T.BoxGeometry(h * 2, high * 0.24, h * 2), { at: s.basis.clone().setPosition(s.at), what: 2, paint: NEON[group % 4], data: [i, 0, wide[i - 1] !== h ? 1 : 0, 0] })
  }
  const span = (a: T.Vector3, b: T.Vector3, w: number, over: T.Vector3) => {
    const x = b.clone().sub(a)
    const l = x.length()
    x.normalize()
    const z = new T.Vector3().crossVectors(x, over).normalize()
    m.add(new T.BoxGeometry(l, w * 0.3, w), { at: new T.Matrix4().makeBasis(x, new T.Vector3().crossVectors(z, x), z).setPosition(a.clone().add(b).multiplyScalar(0.5)), what: 3, paint: some(NEON), data: [l, w, roll(), roll() < 0.5 ? -1 : 1] })
  }
  const FACES = [[0, 1], [1, 0], [0, -1], [-1, 0]]
  for (let i = 0; i < STOREYS; i += 5) for (const [x, z] of FACES) {
    if (roll() < 0.25) continue
    const [h, go] = [Math.max(...[0, 1, 2, 3, 4, 5].map((n) => wide[(i + n) % STOREYS])) + 0.014, roll() < 0.5 ? 1 : -1]
    const e = 0.07 * go
    const out = new T.Vector3(x, 0, z).applyMatrix4(stands[i].basis)
    span(spot(i, x * h - z * e, 0, z * h + x * e), spot(i + 5, x * h + z * e, 0, z * h - x * e), 0.024, out)
  }
  // across the middle, to where they are all supposed to meet
  for (const a of [0.55, 2.62, 4.75, 1.6, 3.7, 5.8]) {
    const from = path(a)
    const to = from.clone().setZ(0).setLength(0.215)
    to.z = from.z > 0 ? -0.05 : 0.05
    span(to, from.clone().addScaledVector(from.clone().setZ(0).normalize(), -0.1), 0.05, new T.Vector3(0, 0, 1))
  }
  const plate = (at: T.Matrix4, s: number, which: number, w = 1) => m.add(new T.BoxGeometry(s * w, s, s * 0.09), { at, what: 4, paint: some(NEON), data: [which, roll(), w, 0] })
  for (let n = 0; n < 30; n++) {
    const i = Math.floor(((n + roll() * 0.6) / 30) * STOREYS)
    const [x, z] = FACES[Math.floor(roll() * 4)]
    const s = 0.1 + 0.11 * roll() ** 2
    const off = wide[i] + 0.045 + s * 0.1
    const out = new T.Vector3(x, 0, z).applyMatrix4(stands[i].basis)
    const up = new T.Vector3(0, 1, 0).applyMatrix4(stands[i].basis)
    // half of them flat on the wall, half standing out from it
    const flat = roll() < 0.6
    const face = flat ? out : new T.Vector3().crossVectors(up, out)
    plate(new T.Matrix4().makeBasis(new T.Vector3().crossVectors(up, face), up, face).setPosition(spot(i, x * (flat ? off : off + s * 0.4), 0, z * (flat ? off : off + s * 0.4))), s, n % 8)
  }
  // whose it is
  const z = new T.Shape([[-1, 1], [1, 1], [1, 0.56], [-0.28, -0.56], [1, -0.56], [1, -1], [-1, -1], [-1, -0.56], [0.28, 0.56], [-1, 0.56]].map(([x, y]) => new T.Vector2(x * 0.105, y * 0.13)))
  m.add(new T.ExtrudeGeometry(z, { depth: 0.05, bevelEnabled: false }).translate(0, 0, -0.025), { what: 5, paint: '#ff4fa3' })
  m.add(new T.TorusGeometry(0.215, 0.017, 10, 72), { what: 6, paint: '#ffd23f' }).add(new T.TorusGeometry(0.25, 0.006, 6, 72), { what: 6, paint: '#5fe0ff' })
  const lamps: Dot[] = Array.from({ length: 1100 }, () => ({ at: new T.Vector3(roll() * 6.2832, roll() * 6.2832, 0.2 + 0.16 * roll() ** 1.5), paint: some(['#fff1c2', '#ffd23f', '#ff8fc4', '#8fecff']), look: [0, 1, 0.0045 + 0.005 * roll() ** 3, (roll() < 0.5 ? -1 : 1) * (0.012 + 0.03 * roll())] }))
  const root = new T.Group()
  root.add(hull(u, ['#1d0f40', '#2a1459', '#3a1a74'], 0.75, 0.98), mesh(m.cast(), solid(u, `
    if (what > 4.5 && what < 5.5) { p.xz = spun(time * 0.22) * p.xz; n.xz = spun(time * 0.22) * n.xz; }
  `, `${SIGNS}
    vec3 lamp(float r) { return r < 0.24 ? ${hue('#ffcf5a')} : r < 0.42 ? ${hue('#ff6fae')} : r < 0.58 ? ${hue('#55d8f5')} : r < 0.72 ? ${hue('#fff0c4')} : r < 0.84 ? ${hue('#a46bff')} : ${hue('#2b1458')}; }
    void color(inout vec3 c, vec3 n, float up, float face, float room) {
      if (kind < 1.5) {
        // shops, each with its own light, and a dark one here and there
        vec2 g = vec2(on.x * more.w, on.y); vec2 cell = floor(g), f = fract(g);
        float r = roll(vec2(cell.x + more.y * 31.0, more.x)), far = smoothstep(0.22, 0.6, fwidth(g.x));
        vec3 all = lamp(roll(vec2(more.z, more.x)) * 0.8);
        vec3 one = lamp(fract(r + 0.13 * floor(time * 0.04 + r * 7.0)));
        one = mix(one * 0.55, one, edge(0.32, f.y));
        one = mix(one, ${hue('#fff8e2')}, edge(0.72, f.y) * (1.0 - edge(0.86, f.y)) * step(r, 0.84));
        one = mix(one, ${hue('#1d0f38')}, 1.0 - edge(0.07, f.x) * (1.0 - edge(0.93, f.x)));
        c = mix(one, all * 0.72, far) * mix(0.5, 1.0, edge(-0.15, up));
      } else if (kind < 2.5) {
        vec3 floor_ = mix(${hue('#59348f')}, ${hue('#f3dcc6')}, more.z);
        c = lit(floor_, up);
      } else if (kind < 3.5) {
        float s = fract(on.x * more.x / 0.013 - time * 0.8 * more.w), far = smoothstep(0.3, 0.7, fwidth(on.x * more.x / 0.013));
        vec3 step_ = mix(mix(${hue('#2b2150')}, ${hue('#8d86c4')}, edge(0.45, s)), ${hue('#5d548e')}, far);
        float rail = max(1.0 - edge(0.16, on.y), edge(0.84, on.y));
        c = mix(step_, c, rail) * mix(0.6, 1.0, edge(-0.1, up));
      } else if (kind < 4.5) {
        vec2 q = (on * 2.0 - 1.0);
        float lone = max(abs(q.x), abs(q.y));
        float d = sign_(q * 1.12, more.x);
        vec3 back = mix(${hue('#2a1150')}, c, step(0.5, more.y)), ink = mix(c, ${hue('#fff6dc')}, step(0.5, more.y));
        vec3 s = mix(back, ink, 1.0 - edge(0.0, d));
        s = mix(s, ${hue('#1d0f38')}, line(d - 0.045, 0.035) * step(0.5, more.y));
        // bulbs run around the frame
        float walk = abs(q.x) > abs(q.y) ? q.y : q.x; float bulb = step(0.5, fract(walk * 4.0 - time * 0.4));
        s = mix(s, mix(${hue('#ffd23f')}, ${hue('#fff8e2')}, bulb), edge(0.88, lone));
        c = s * mix(0.62, 1.0, edge(-0.5, up));
      } else if (kind < 5.5) c = mix(${hue('#ffd23f')} * mix(0.6, 1.0, edge(0.0, up)), c * mix(0.7, 1.0, edge(-0.3, up)), step(0.0249, abs(at.z)));
      else c = mix(lit(c, up), ${hue('#fff8e2')}, step(0.5, fract(on.x * 36.0 - time * 0.3)) * edge(0.3, face));
      // the far side of it stands a little deeper in the violet
      c = mix(c, ${hue('#3a1a74')}, 0.5 * smoothstep(0.5, 1.7, room - max(0.0, out_ - 1.0)));
    }`)), dots(u, lamps, PATH, `
      float a = position.x + time * look.w; vec3 o = path(a), t = normalize(path(a + 0.01) - o), s = normalize(cross(t, vec3(0.0, 0.0, 1.0)));
      p = o + (cos(position.y) * s + sin(position.y) * cross(s, t)) * position.z;`, 'float r = length(q); if (r > 1.0) discard; c = mix(c, vec3(1.0), step(r, 0.45) * 0.8); a = r < 0.6 ? 1.0 : 0.35;'))
  return { root, tick() {}, dispose: () => drop(root) }
}
