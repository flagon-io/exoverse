/**
 * Management: half a mile of somebody who fell asleep at work, with both arms around the only cold thing there is. Everybody down here has seen it breathe,
 * and nobody has ever spoken to it. No complaint gets closed because the stamp is loud.
 */
import * as T from 'three'
import { LAVA } from '@/rules/places/downstairs'
import { still } from '@/scene/earth/land'
import type { Corner, Solid } from '@/engine/paint/solid'
import type { Stage } from '@/game/places/towns'
import { bar } from '@/scene/space/surface'
import { carve, cut, egg, type Far, limb, melt, type Skin } from '@/scene/kit/carve'
import { CLOCK, glowing } from './cavern'
import { paint, Pile, type Sign } from '@/scene/kit/kit'

/** In and out, in seconds. */
const BREATH = 9
const breath = (t: number) => { const u = (t / BREATH) % 1; return u < 0.42 ? 0.5 - 0.5 * Math.cos((u / 0.42) * Math.PI) : 0.5 + 0.5 * Math.cos(((u - 0.42) / 0.58) * Math.PI) }
const AIR = { value: 0 }
/** Rises and falls with it, and turns over when somebody was loud. */
const alive = (seams: number) => <M extends T.MeshLambertMaterial>(m: M): M => {
  const before = m.onBeforeCompile
  const key = m.customProgramCacheKey()
  m.onBeforeCompile = (shader, r) => {
    before.call(m, shader, r)
    Object.assign(shader.uniforms, { air: AIR, clock: CLOCK.time })
    shader.vertexShader = `uniform float air, clock;\n${shader.vertexShader.includes('uniform float stir') ? '' : 'uniform float stir;'}\n${shader.vertexShader.replace('#include <project_vertex>', `
      { float soft = smoothstep(${(LAVA + 10).toFixed(1)}, ${(LAVA + 260).toFixed(1)}, transformed.y), back = smoothstep(-2300.0, -2750.0, transformed.z);
        transformed.y += soft * (air * (7.0 + 34.0 * back) + stir * 46.0 * (0.6 + 0.4 * sin(clock * 0.9)));
        transformed.z -= soft * back * air * 16.0;
        transformed.x += soft * stir * sin(clock * 1.3) * 70.0; }
      #include <project_vertex>`)}`
    if (seams) shader.fragmentShader = shader.fragmentShader.replace('void main() {', `uniform float air;
      float s1(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
      float s3(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); vec2 e = vec2(0.0, 1.0); return mix(mix(mix(s1(i), s1(i + e.yxx), f.x), mix(s1(i + e.xyx), s1(i + e.yyx), f.x), f.y), mix(mix(s1(i + e.xxy), s1(i + e.yxy), f.x), mix(s1(i + e.xyy), s1(i + e.yyy), f.x), f.y), f.z); }
      void main() {`).replace('#include <opaque_fragment>', `{
        // where the skin has cracked one sees how warm it is inside
        float n = s3(downAt / 118.0), m = s3(downAt / 54.0 + 5.0), px = length(fwidth(downAt)) / 118.0;
        float wide = 0.010 + 0.016 * m + air * 0.004;
        float seam = (1.0 - smoothstep(wide - px, wide + px, abs(n - 0.5))) * smoothstep(0.38, 0.46, m);
        // not all over its face: one has to see who it is
        float brow = step(-2360.0, downAt.z) * step(-1.0 * 470.0, downAt.y) * step(abs(downAt.x), 400.0); seam *= mix(1.0, smoothstep(0.60, 0.66, m), brow);
        outgoingLight = mix(outgoingLight, mix(vec3(0.85, 0.13, 0.015), vec3(1.0, 0.46, 0.06), 0.35 + 0.65 * air), seam * ${seams.toFixed(2)});
      }
      #include <opaque_fragment>`)
  }
  m.customProgramCacheKey = () => `${key} alive ${seams}`
  return m
}
const HIDE = paint('#4b2c40')
/** Everything on its head is worked out as if its middle were here. */
const HEAD: Corner = [0, -245, -2310]
const face: Far = (x, y, z) => {
  const [a, b, c] = [Math.abs(x - HEAD[0]), y - HEAD[1], z - HEAD[2]]
  let d = egg(a, b, c, [0, 30, 0], [330, 270, 310])
  // a muzzle, and a jaw that lies on whatever is below
  d = melt(d, egg(a, b, c, [0, -120, 150], [270, 150, 230]), 90)
  d = melt(d, egg(a, b, c, [0, -210, 60], [330, 110, 300]), 80)
  // nostrils one could park in
  d = melt(d, egg(a, b, c, [84, -52, 330], [84, 58, 76]), 46)
  d = cut(d, egg(a, b, c, [92, -62, 392], [40, 27, 60]), 16)
  // brows that frown even now
  d = melt(d, limb(a, b, c, [60, 92, 300], [290, 150, 170], 44, 34), 42)
  d = cut(d, egg(a, b, c, [160, 44, 300], [92, 60, 76]), 30)
  // cheeks, ears, and the mouth: a line that hangs down at both ends
  d = melt(d, egg(a, b, c, [250, -60, 160], [110, 90, 130]), 70)
  d = melt(d, limb(a, b, c, [320, 40, -10], [520, 20, -60], 66, 10), 40)
  d = cut(d, limb(a, b, c, [0, -132, 384], [176, -140, 326], 19, 19), 12)
  d = cut(d, limb(a, b, c, [176, -140, 326], [286, -196, 206], 19, 14), 12)
  return d
}
const body: Far = (x, y, z) => {
  const a = Math.abs(x)
  // shoulders and a back like a range of hills
  let d = egg(a, y, z, [0, -260, -2960], [760, 480, 460])
  d = melt(d, egg(a, y, z, [610, -210, -2760], [330, 330, 300]), 160)
  d = melt(d, limb(a, y, z, [0, -250, -2500], [0, -160, -2800], 260, 380), 140)
  for (let i = 0; i < 6; i++) d = melt(d, egg(a, y, z, [0, 210 - i * 40 + (i === 0 ? -30 : 0), -2760 - i * 85], [70, 66, 34]), 40)
  // the arms: down into it, and around the well
  d = melt(d, limb(a, y, z, [700, -240, -2720], [760, -440, -2300], 190, 140), 110)
  d = melt(d, limb(a, y, z, [760, -440, -2300], [372, -478, -1800], 140, 92), 70)
  d = melt(d, egg(a, y, z, [318, -470, -1716], [84, 62, 104]), 50)
  for (const [i, [p, q, r]] of FINGERS.entries()) { void i; d = melt(melt(d, limb(a, y, z, p, q, 34, 30), 24), limb(a, y, z, q, r, 30, 22), 14) }
  return d
}
const on = (a: number, r: number, y: number): Corner => [Math.sin(a) * r, y, -1720 + Math.cos(a) * r]
const FINGERS: [Corner, Corner, Corner][] = [[0.55, 0], [0.8, 14], [1.06, 22]].map(([a, up]) => [[330, -468 + up, -1690 + (1 - a) * 60], on(a + 0.24, 282, -446 + up), on(a - 0.08, 232, -462)])

const mesh = (s: Skin, m: T.Material) => {
  const g = new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(s.points, 3)).setAttribute('normal', new T.BufferAttribute(s.normals, 3)).setIndex(new T.BufferAttribute(s.index, 1))
  const o = new T.Mesh(g, m)
  o.frustumCulled = false
  return o
}
/** Horns, tusks, claws: bent, and thinner towards the end. */
export function horn(q: Solid, way: Corner[], thick: number, c: T.Color, bands?: T.Color, sides = 12, tip = 0.04) {
  const curve = new T.CatmullRomCurve3(way.map((p) => new T.Vector3(...p)))
  const n = way.length * 4
  const at = Array.from({ length: n + 1 }, (_, i) => curve.getPoint(i / n))
  const up = new T.Vector3(0, 1, 0)
  for (let i = 0; i < n; i++) {
    const [a, b] = [at[i], at[i + 1]]
    const r = (u: number) => thick * (1 - (1 - tip) * u ** 1.2)
    const d = b.clone().sub(a)
    const l = d.length()
    q.add(new T.CylinderGeometry(r((i + 1) / n), r(i / n), l * 1.04, sides, 1, i < n - 1).applyQuaternion(new T.Quaternion().setFromUnitVectors(up, d.normalize())).translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2), bands && i % 5 === 3 ? bands : i % 2 ? c : c.clone().multiplyScalar(0.92), 60)
  }
}

export function sleeper(s: Stage, signs: Sign[]) {
  const skin = alive(1)(glowing(1.15)(still(new T.MeshLambertMaterial({ color: HIDE }))))
  s.root.add(mesh(carve(face, [HEAD[0] - 560, LAVA - 24, HEAD[2] - 350], [HEAD[0] + 560, HEAD[1] + 330, HEAD[2] + 420], 13), skin), mesh(carve(body, [-1010, LAVA - 40, -3460], [1010, 330, -1440], 25), skin))
  const p = new Pile()
  const [bone, iron, tusk] = ['#cda98a', '#3a2834', '#e6cfae'].map(paint)
  const [hx, hy, hz] = HEAD
  p.put((q) => {
    for (const k of [-1, 1]) {
      horn(q, [[hx + k * 190, hy + 210, hz + 60], [hx + k * 400, hy + 330, hz + 40], [hx + k * 560, hy + 520, hz + 60], [hx + k * 500, hy + 730, hz + 150]], 78, bone, iron)
      // it grinds them
      horn(q, [[hx + k * 196, hy - 190, hz + 286], [hx + k * 214, hy - 90, hz + 330], [hx + k * 200, hy - 10, hz + 352]], 26, tusk)
      for (const f of FINGERS) { const [, a, b] = f; const d = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(); horn(q, [[k * b[0], b[1], b[2]], [k * (b[0] + d.x * 26), b[1] - 4, b[2] + d.z * 26], [k * (b[0] + d.x * 46), b[1] - 20, b[2] + d.z * 46]], 19, iron, undefined, 8) }
    }
    // what somebody hung on its horn, a very long time ago
    for (const x of [-150, 150]) bar(q, [hx - 486 + x * 0.1, hy + 470, hz + 108], [hx - 486 + x, hy + 360, hz + 108], 5, iron)
    q.prism([[hx - 676, hz + 102], [hx - 296, hz + 102], [hx - 296, hz + 112], [hx - 676, hz + 112]], hy + 250, hy + 362, paint('#e8c89a'), paint('#e8c89a'))
  })
  p.build(s.root, { dress: (m) => alive(0)(glowing(0.9)(m)), strength: 0.8, far: [900, 4200] }).traverse((o) => { o.frustumCulled = false })
  signs.push({ text: 'DO NOT', high: 56, ink: '#3a1420', at: [hx - 486, hy + 332, hz + 113] }, { text: 'DISTURB', high: 56, ink: '#3a1420', at: [hx - 486, hy + 282, hz + 113] })

  // lids, and what is under them
  const eyes = [-1, 1].map((k) => {
    const at = new T.Group()
    at.position.set(hx + k * 160, hy + 34, hz + 252)
    const ball = new T.Mesh(new T.SphereGeometry(66, 28, 20), still(new T.MeshBasicMaterial({ color: '#ffb52e' })))
    const slit = new T.Mesh(new T.SphereGeometry(20, 14, 12).scale(0.5, 1.9, 0.3).translate(0, -4, 61), still(new T.MeshBasicMaterial({ color: '#2a0a10' })))
    const lid = new T.Mesh(new T.SphereGeometry(71, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI * 0.5), glowing(1.15)(still(new T.MeshLambertMaterial({ color: '#5c3549', side: T.DoubleSide }))))
    const line = new T.Mesh(new T.TorusGeometry(70.5, 3.4, 6, 40, Math.PI).rotateZ(Math.PI).rotateX(-0.42), still(new T.MeshBasicMaterial({ color: '#1c0a12' })))
    at.add(ball, slit, lid, line)
    s.root.add(at)
    return { at, lid, line, y: at.position.y, x: at.position.x, k }
  })
  s.turns.push((_, t) => {
    AIR.value = breath(t)
    const stir = CLOCK.stir.value
    for (const e of eyes) {
      e.at.position.set(e.x + stir * Math.sin(t * 1.3) * 70, e.y + AIR.value * 7 + stir * 46 * (0.6 + 0.4 * Math.sin(t * 0.9)), HEAD[2] + 252)
      // only one of them, and only for a moment
      const open = e.k > 0 ? Math.max(0, Math.min(1, (stir - 0.35) * 3)) * (stir > 0.94 ? (1 - stir) * 16 : 1) : 0
      e.lid.rotation.x = -open * 1.15
      e.line.visible = open < 0.03
    }
  })
  return { breath, /** Where its breath comes out. */ nose: [-1, 1].map((k): Corner => [hx + k * 92, hy - 62, hz + 400]) }
}
