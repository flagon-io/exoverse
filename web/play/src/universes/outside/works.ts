/**
 * What is still being built, from outside: half of a globe, its open side in black and yellow, scaffolding where the other half will go, and a crane
 * that turns over all of it. What the finished half is like, and what hangs from it, is each one's own: see OWN below.
 */
import * as T from 'three'
import { dice } from '@/rules/base/rough'
import type { WorksId } from '@/rules/universes/works'
import { drop, hue, mesh, Mold, rope, type Shared, solid, type Universal } from './kit'

/** How far out the globe goes, and the scaffold around it. */
const [R, OUT] = [0.62, 0.71]
const [STEEL, PLANK, ORANGE] = ['#aab0c2', '#d9ab6c', '#ff7a2e']
/** What a part does: stands, is of the globe, has stripes, shines, turns with the crane, walks, or slides through. */
const [STILL, SKIN, STRIPES, LIT, CRANE, WALKS, SLIDES] = [0, 1, 2, 3, 4, 5, 6]
const V = (x: number, y: number, z: number) => new T.Vector3(x, y, z)
const at = (x: number, y: number, z: number) => new T.Matrix4().makeTranslation(x, y, z)
const block = (m: Mold, x: number, y: number, z: number, w: number, h: number, d: number, paint: string, what = STILL, data: [number, number, number, number] = [0, 0, 0, 0]) => m.add(new T.BoxGeometry(w, h, d), { at: at(x, y, z), paint, what, data })
const pole = (m: Mold, a: T.Vector3, b: T.Vector3, r: number, paint: string, what = STILL, data: [number, number, number, number] = [0, 0, 0, 0]) => m.add(rope([a, b], () => r, 5), { paint, what, data })

type Own = { /** The finished half, in the language of the graphics card: at is where, and c its color. */ skin: string; more: (m: Mold) => void }
const OWN: Record<WorksId, Own> = {
  // a microphone, as large as they come
  offkey: {
    skin: `vec3 l = normalize(at); float a = atan(l.z, l.x) * 9.0, b = asin(l.y) * 9.0;
      c = ${hue('#ff5fa2')}; c = mix(c, ${hue('#ffd1e2')}, max(line(sin(a + b), 0.42), line(sin(a - b), 0.42)));
      c = mix(c, ${hue('#ffc93a')}, 1.0 - edge(0.1, abs(l.y + 0.05)));`,
    more(m) {
      m.add(new T.CylinderGeometry(0.27, 0.15, 0.62, 28), { at: at(0, -0.72, 0), paint: '#4a3f78' })
      m.add(new T.TorusGeometry(0.3, 0.05, 8, 32).rotateX(Math.PI / 2), { at: at(0, -0.45, 0), paint: '#ffc93a' })
      block(m, 0, -0.66, 0.235, 0.09, 0.16, 0.05, '#ff5fa2', LIT)
      // what it has picked up so far comes off it in rings, which are not quite round
      for (const [i, r] of [0.8, 0.9].entries()) m.add(rope(Array.from({ length: 20 }, (_, k) => { const t = Math.PI * (0.72 + (k / 19) * 0.5); return V(Math.cos(t) * r, Math.sin(t) * (r + 0.02 * Math.sin(k * 1.4)), 0.1) }), () => 0.016, 6), { paint: i ? '#37cfc4' : '#ff9ac6', what: LIT })
    },
  },
  // windows, of which a few are lit, and a corridor that never stays where it is
  checkout: {
    skin: `vec3 l = normalize(at); vec2 g = vec2(atan(l.z, l.x) * 7.0, asin(l.y) * 7.0); vec2 f = fract(g) - 0.5; float h = roll(floor(g));
      c = ${hue('#6d4f8f')}; vec3 p = h > 0.55 ? ${hue('#ffd27a')} : ${hue('#33295a')};
      float w = 1.0 - edge(0.27, max(abs(f.x), abs(f.y) * 0.72)); c = mix(c, ${hue('#f0dcc0')}, 1.0 - edge(0.34, max(abs(f.x), abs(f.y) * 0.8))); c = mix(c, p, w); if (h > 0.55) glow = w;`,
    more(m) {
      for (const [y, z] of [[0.16, 0.1]] as const) {
        block(m, 0, y, z, 0.62, 0.17, 0.17, '#b8485a', SLIDES); for (const x of [-0.21, 0, 0.21]) block(m, x, y, z + 0.087, 0.07, 0.11, 0.012, '#ffe6a8', SLIDES, [0, 0, 1, 0])
        block(m, 0.3, y - 0.1, z, 1.1, 0.02, 0.2, STEEL)
      }
      // a sign, with an arrow to where one thought that one's room was
      block(m, -0.3, 0.86, 0, 0.5, 0.17, 0.04, '#ff8f6b', LIT); for (const x of [-0.46, -0.14]) pole(m, V(x, 0.45, 0), V(x, 0.8, 0), 0.012, STEEL)
    },
  },
  // the earth, half of it, out for a walk
  onfoot: {
    skin: `vec3 l = normalize(at); float n = sin(l.x * 5.0 + 1.3) * sin(l.y * 4.3 + l.z * 2.0) + 0.6 * sin(l.z * 6.1 + l.y * 5.2 + 0.7) + 0.3 * sin(l.x * 11.0 + l.z * 9.0);
      c = ${hue('#4f9fd8')}; c = mix(c, ${hue('#86d0ea')}, edge(0.1, n)); c = mix(c, ${hue('#f2e2a8')}, edge(0.28, n)); c = mix(c, ${hue('#7cc258')}, edge(0.36, n)); c = mix(c, ${hue('#fffaf0')}, edge(0.88 + 0.03 * sin(l.x * 14.0), abs(l.y)));`,
    more(m) {
      for (const [k, x] of [[0, -0.2], [Math.PI, 0.2]] as const) {
        const own: [number, number, number, number] = [k, -0.5, 0, 0]
        pole(m, V(x, -0.5, 0), V(x, -0.88, 0), 0.055, '#3b4a78', WALKS, own)
        const shoe = new T.CapsuleGeometry(0.075, 0.15, 5, 12).rotateX(Math.PI / 2).scale(1, 0.85, 1)
        m.add(shoe, { at: at(x, -0.9, 0.07), paint: '#e8483a', what: WALKS, data: own }); block(m, x, -0.965, 0.07, 0.16, 0.035, 0.32, '#fff8ea', WALKS, own)
      }
    },
  },
  // a sheet of paper with lines on it, and one thing that somebody couldn't leave alone
  yours: {
    skin: `vec3 l = normalize(at); vec2 g = vec2(atan(l.z, l.x) * 10.0, asin(l.y) * 10.0);
      c = ${hue('#fbf6ea')}; c = mix(c, ${hue('#9fc4e6')}, max(line(fract(g.x + 0.5) - 0.5, 0.045), line(fract(g.y + 0.5) - 0.5, 0.045)));
      float d = length(l - normalize(vec3(-0.55, 0.25, 0.8))); c = mix(c, ${hue('#5fb8e8')}, 1.0 - edge(0.27 + 0.03 * sin(atan(l.y - 0.25, l.x + 0.55) * 7.0), d));`,
    more(m) {
      // what everybody asks here
      const hook = Array.from({ length: 22 }, (_, i) => { const t = Math.PI * (1.05 - (i / 21) * 1.4); return V(0.36 + Math.cos(t) * 0.15, 0.16 + Math.sin(t) * 0.15, 0.1) })
      m.add(rope([...hook, V(0.37, 0, 0.1), V(0.36, -0.12, 0.1)], () => 0.042, 8), { paint: '#ffc93a', what: LIT }); m.add(new T.SphereGeometry(0.055, 14, 10), { at: at(0.36, -0.25, 0.1), paint: '#ffc93a', what: LIT })
      // and a pencil, to answer it with
      const p = new T.Matrix4().makeRotationZ(0.7).setPosition(-0.55, 0.62, 0.3)
      m.add(new T.CylinderGeometry(0.05, 0.05, 0.42, 6), { at: p, paint: '#e8483a' }); m.add(new T.ConeGeometry(0.05, 0.12, 6).rotateX(Math.PI).translate(0, -0.27, 0), { at: p, paint: PLANK }); m.add(new T.CylinderGeometry(0.052, 0.052, 0.06, 6).translate(0, 0.24, 0), { at: p, paint: '#ff9ac6' })
    },
  },
}
export const buildWorks = (id: WorksId) => (u: Shared): Universal => {
  const own = OWN[id]
  const m = new Mold()
  const roll = dice(id.length * 7 + 3)
  // the finished half, with a wall across its open side
  m.add(new T.SphereGeometry(R, 48, 48, -Math.PI / 2, Math.PI), { what: SKIN })
  m.add(new T.CircleGeometry(R, 64).rotateY(Math.PI / 2), { paint: '#e9ddc6', what: STRIPES })
  // the other one, in poles: from top to bottom, around, and a few across
  const on = (lon: number, lat: number, r = OUT) => V(Math.cos(lat) * Math.cos(lon) * r, Math.sin(lat) * r, Math.cos(lat) * Math.sin(lon) * r)
  const [ROWS, COLS] = [7, 8]
  const lat = (j: number) => ((j / ROWS) * 0.86 - 0.43) * Math.PI
  const lon = (i: number) => (i / COLS - 0.5) * Math.PI
  for (const r of [OUT, OUT - 0.09]) {
    for (let i = 0; i <= COLS; i++) m.add(rope(Array.from({ length: 13 }, (_, k) => on(lon(i), lat((k / 12) * ROWS), r)), () => 0.0085, 5), { paint: STEEL })
    for (let j = 0; j <= ROWS; j++) m.add(rope(Array.from({ length: 17 }, (_, k) => on(lon((k / 16) * COLS), lat(j), r)), () => 0.0085, 5), { paint: STEEL })
  }
  for (let j = 0; j <= ROWS; j++) for (let i = 0; i <= COLS; i++) pole(m, on(lon(i), lat(j)), on(lon(i), lat(j), OUT - 0.09), 0.007, STEEL)
  for (let j = 0; j < ROWS; j++) for (let i = j % 2; i < COLS; i += 2) pole(m, on(lon(i), lat(j)), on(lon(i + 1), lat(j + 1)), 0.0065, ORANGE)
  // planks to stand on, where somebody has put them
  for (let j = 1; j < ROWS; j++) for (let i = 0; i < COLS; i++) if (roll() < 0.62) {
    const [a, b, c, d] = [on(lon(i), lat(j), OUT + 0.012), on(lon(i + 1), lat(j), OUT + 0.012), on(lon(i + 1), lat(j), OUT - 0.1), on(lon(i), lat(j), OUT - 0.1)]
    m.quad(a, b, c, d, { paint: PLANK }); m.quad(d, c, b, a, { paint: '#a8794a' })
  }
  // a few plates of the shell that is to come
  for (const [i, j] of [[0, 2], [0, 3], [7, 3], [7, 4], [1, 3], [6, 2]]) { const g = new T.SphereGeometry(R, 6, 6, Math.PI - lon(i + 1), Math.PI / COLS, Math.PI / 2 - lat(j + 1), lat(j + 1) - lat(j)); m.add(g, { what: SKIN }) }
  // the crane: it stands on top, and turns
  pole(m, V(0, R - 0.04, 0), V(0, 0.96, 0), 0.02, '#ffc93a')
  block(m, 0.12, 0.93, 0, 0.72, 0.035, 0.035, '#ffc93a', CRANE); block(m, -0.22, 0.9, 0, 0.09, 0.08, 0.08, '#4a4a58', CRANE); block(m, 0, 0.9, 0.035, 0.06, 0.07, 0.05, ORANGE, CRANE)
  pole(m, V(0, 0.99, 0), V(0.46, 0.945, 0), 0.006, STEEL, CRANE); pole(m, V(0.42, 0.93, 0), V(0.42, 0.72, 0), 0.005, STEEL, CRANE); block(m, 0.42, 0.69, 0, 0.1, 0.06, 0.1, PLANK, CRANE)
  own.more(m)
  const root = new T.Group().add(mesh(m.cast(), solid({ ...u }, `
    if (what > 3.5 && what < 4.5) { mat2 r = spun(sin(time * 0.07) * 2.6); p.xz = r * p.xz; n.xz = r * n.xz; }
    else if (what > 4.5 && what < 5.5) { mat2 r = spun(0.42 * sin(time * 0.9 + data.x)); p.y -= data.y; p.yz = r * p.yz; p.y += data.y; n.yz = r * n.yz; }
    else if (what > 5.5) p.x += 0.2 + 0.24 * smoothstep(-0.6, 0.6, sin(time * 0.35));`, `
    void color(inout vec3 c, vec3 n, float up, float face, float room) {
      float glow = 0.0;
      if (kind > 0.5 && kind < 1.5) { ${own.skin} c = mix(lit(c, up), c, glow); }
      else if (kind > 1.5 && kind < 2.5) {
        // around the rim what one puts around any hole, and within it plywood and laths
        float r = length(at.yz) / ${R.toFixed(3)};
        vec3 s = mix(${hue('#2a2733')}, ${hue('#ffc93a')}, edge(0.0, sin(atan(at.z, at.y) * 22.0 + r * 9.0)));
        c = mix(c, ${hue('#a8794a')}, max(line(fract(at.y * 7.0) - 0.5, 0.05), line(fract(at.z * 7.0) - 0.5, 0.05)));
        c = lit(mix(c, s, edge(0.83, r)), max(up, 0.3));
      }
      else if (kind > 2.5 && kind < 3.5) c = mix(c * 0.82, c, edge(0.2, face));
      else if (more.z > 0.5) c = tint;
      else c = lit(c, up);
    }`, T.DoubleSide)))
  return { root, tick() {}, dispose: () => drop(root) }
}
