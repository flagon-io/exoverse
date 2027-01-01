/**
 * What there is outside of all universes. From far away it is a seam of light, and from wherever one looks at it one sees it from the side. Closer by
 * it turns out to be ajar: it opens like a paper lantern, a leaf for each hour of the day, all of them at once, with lamps along the edges.
 */
import * as T from 'three'
import { dice } from '@/rules/base/rough'
import { type Dot, dots, drop, hue, mesh, Mold, rope, type Shared, solid, type Universal, wash } from '@/universes/outside/kit'

const LEAVES = 24
/** The sky at some hours: from midnight around to midnight. */
const HOURS = ['#1b2263', '#232a78', '#3a3591', '#8a4fa8', '#ff8f8a', '#ffc27a', '#ffeccb', '#a9e3f2', '#7fd4f7', '#6fcaf7', '#b5ecf2', '#fff3c4', '#ffd36b', '#ff9d4f', '#e2558a', '#6a3aa0', '#2b2a80', '#1f2468'].map((c) => new T.Color(c))
const hour = (h: number) => { const k = (((h / 24) * HOURS.length) % HOURS.length + HOURS.length) % HOURS.length; return HOURS[Math.floor(k)].clone().lerp(HOURS[(Math.floor(k) + 1) % HOURS.length], k % 1) }
/** How far a leaf reaches at some height. */
const reach = (v: number) => 0.56 * Math.max(0, 1 - Math.abs(v) ** 1.7) ** 1.25
const FAN = /* glsl */ `
  uniform float ajar;
  // data.x: which leaf, from -0.5 to 0.5. Shut, they lie on top of each other, edge toward whoever looks
  vec3 leaf(vec3 p, float which) { p.xz = spun(-which * (0.05 + ajar * (2.0 * PI - 0.05 - 2.0 * PI / ${LEAVES}.0)) + PI / 2.0) * p.xz; return p; }`
export function buildExo(u: Shared): Universal {
  const roll = dice(17)
  const with_ = { ...u, ajar: { value: 0 } }
  const m = new Mold()
  const lamps: Dot[] = []
  for (let i = 0; i < LEAVES; i++) {
    const which = (i + 0.5) / LEAVES - 0.5
    const g = new T.PlaneGeometry(1, 1, 1, 64)
    const p = g.getAttribute('position')
    // a town stands along the edge of each, out to where there is nothing
    const town = Array.from({ length: 49 }, () => 0.004 + 0.03 * roll() ** 3)
    for (let k = 0; k < p.count; k++) {
      const [x, v] = [p.getX(k) + 0.5, p.getY(k) * 2]
      const far = reach(v)
      p.setXYZ(k, x * far, v * 0.96, 0)
    }
    m.add(g, { what: 0, paint: hour(i + 0.5), data: [which, i, 0, 0] })
    town.forEach((h, j) => {
      const v = (j / 24 - 1) * 0.9
      const r = reach(v)
      if (r < 0.05) return
      m.add(new T.PlaneGeometry(h + 0.02, 0.012 + 0.014 * roll()).translate(r + h / 2 - 0.01, v * 0.96, 0), { what: 1, paint: hour(i + 0.5), data: [which, i, roll(), h] })
      if (roll() < 0.8) lamps.push({ at: new T.Vector3(r + h * roll(), v * 0.96 + (roll() - 0.5) * 0.01, 0), paint: roll() < 0.7 ? '#fff0b8' : '#ffb45c', look: [0, 1, 0.0045 + 0.004 * roll(), which] })
    })
    for (let n = 0; n < 34; n++) { const v = (roll() * 2 - 1) * 0.85; lamps.push({ at: new T.Vector3(reach(v) * (0.55 + 0.42 * roll()), v * 0.96, 0), paint: '#fff0b8', look: [0, 1, 0.003 + 0.004 * roll() ** 2, which] }) }
  }
  // the seam itself, and a glint at both ends
  m.add(rope(Array.from({ length: 65 }, (_, i) => new T.Vector3(0, (i / 32 - 1) * 0.985, 0)), (k) => 0.0012 + 0.011 * (1 - Math.abs(k * 2 - 1) ** 1.6), 8), { what: 2 })
  const root = new T.Group()
  const glow = mesh(new T.PlaneGeometry(1, 2.3), wash({ ...u, ajar: with_.ajar }, 'varying vec2 q; void main() { q = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', `
    uniform float time, veil, ajar, cut; varying vec2 q;
    float edge(float a, float x) { float w = fwidth(x) * 0.75 + 1e-6; return smoothstep(a - w, a + w, x); }
    void main() {
      // light through a crack, in three flat tones
      float r = abs(q.x) * 0.5 / (0.001 + 0.16 * pow(max(0.0, 1.0 - pow(abs(q.y * 1.02), 1.4)), 1.6)) + 0.03 * sin(q.y * 21.0 + time * 0.3) + 0.02 * sin(q.y * 47.0 - time * 0.4);
      vec3 c = mix(mix(${hue('#1a2a5e')}, ${hue('#2f6f9a')}, 1.0 - edge(0.55, r)), ${hue('#8fe0e0')}, 1.0 - edge(0.22, r));
      gl_FragColor = vec4(c, (1.0 - edge(1.0, r)) * mix(0.5, 0.85, 1.0 - edge(0.55, r)) * (1.0 - veil) * (1.0 - smoothstep(0.15, 0.6, ajar)));
    }`, { side: T.DoubleSide, depthTest: false }), -98)
  root.add(glow, mesh(m.cast(), solid(with_, 'if (what < 1.5) { p = leaf(p, data.x); n = leaf(n, data.x); }', `
    void color(inout vec3 c, vec3 n, float up, float face, float room) {
      if (kind > 1.5) { c = mix(${hue('#ffe9b0')}, vec3(1.6, 1.5, 1.3), edge(0.4, face)); return; }
      float v = abs(on.y * 2.0 - 1.0), night = step(abs(more.y - 11.5), 6.5) > 0.5 ? 0.0 : 1.0;
      if (kind < 0.5) {
        // the day of this leaf: light at the seam, deeper further out, with a few long clouds in it
        float x = on.x + 0.05 * sin(on.y * 13.0 + more.y) + 0.02 * sin(on.y * 41.0 + more.y * 2.0 + time * 0.1);
        vec3 deep = c * c * vec3(0.55, 0.6, 0.95);
        c = mix(mix(c, vec3(1.0, 0.95, 0.8), 0.6), mix(c, deep, edge(0.72, x)), edge(0.16, x));
        float cloud = sin(on.y * 34.0 + more.y * 5.0) * sin(on.y * 13.0 + more.y) + 0.5 * sin(on.x * 9.0 + more.y * 2.0 + time * 0.12);
        c = mix(c, mix(c, vec3(1.0, 0.93, 0.88), 0.4), edge(0.93, cloud) * edge(0.22, on.x) * (1.0 - edge(0.8, x)));
        // land along the edge, dark against it
        float land = 0.94 + 0.02 * sin(on.y * 60.0 + more.y * 9.0) + 0.014 * sin(on.y * 143.0);
        c = mix(c, ${hue('#120d2e')}, edge(land, on.x));
      } else c = ${hue('#120d2e')};
      c = mix(c, c * vec3(0.6, 0.6, 0.85), (1.0 - edge(-0.1, up)) * 0.8);
    }`, T.DoubleSide, FAN)), dots(with_, lamps, FAN, 'p = leaf(p, look.w); size *= 0.35 + 0.65 * ajar;', 'float r = length(q); if (r > 1.0) discard; a = r < 0.55 ? 1.0 : 0.35;'))
  return {
    root,
    tick({ out, eye }) {
      with_.ajar.value = 1 - T.MathUtils.smoothstep(out, 1.12, 2)
      // it always has its side to whoever looks, or rather its edge
      root.children.forEach((o) => { o.rotation.y = Math.atan2(eye.x, eye.z) })
    },
    dispose: () => drop(root),
  }
}
