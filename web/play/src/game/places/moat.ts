/** The moat of Umbra: a ditch with walls of stone, far down in it the fire, and a bridge on chains that comes down for whoever walks up to it. */
import * as T from 'three'
import { rect } from '@/rules/home/house'
import { made } from '@/engine/paint/finishes'
import { still } from '@/scene/earth/land'
import { bar, MOAT, thing } from '@/scene/space/surface'
import type { Stage } from './towns'

const paint = (c: string) => new T.Color(c)
const [RIM, WALL, GLOW, HOT, BEAM, INK, LIGHT] = [made('ashlar', '#94705a', { size: 1.5, wear: 2 }), made('ashlar', '#4b343f', { size: 2, wear: 3 }), made('ashlar', '#8a3a2a', { size: 2, wear: 3 }), made('ashlar', '#d9581f', { size: 2, wear: 3 }), made('wood', '#5e3727', { wear: 2 }), paint('#2a1420'), paint('#b98f6f')]
/** How far down the fire is, in feet: high enough to be seen by whoever comes up the road. */
const DEEP = 4.4

/** Fire that flows: slabs of dark crust that drift on it, and the yellow between them. One of them does for all that lies level. */
export function lava(s: Stage) {
  const m = still(new T.ShaderMaterial({
    uniforms: { time: { value: 0 } },
    vertexShader: 'varying vec2 at; void main() { vec4 w = modelMatrix * vec4(position, 1.0); at = w.xz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: /* glsl */ `
      uniform float time; varying vec2 at;
      float hash(vec2 p) { p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
      float wash(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
      void main() {
        vec2 p = at + 900.0;
        vec2 q = p + 5.0 * (vec2(wash(p / 9.0 + time * 0.11), wash(p / 9.0 + 20.0 - time * 0.09)) - 0.5);
        float n = wash(q / 7.0 + vec2(time * 0.13, time * 0.05)) * 0.62 + wash(q / 2.9 - vec2(time * 0.1, 0.0)) * 0.38;
        float w = fwidth(n) + 0.004;
        vec3 c = mix(vec3(0.96, 0.33, 0.06), vec3(1.0, 0.58, 0.1), smoothstep(0.44 - w, 0.44 + w, n));
        c = mix(c, vec3(1.0, 0.86, 0.26), smoothstep(0.6 - w, 0.6 + w, n));
        // crust, with a bright edge where it melts
        float r = wash(q / 11.0 + 40.0 + vec2(time * 0.07, 0.0)) * 0.7 + wash(q / 3.7 + 9.0) * 0.3, v = fwidth(r) + 0.004;
        c = mix(c, vec3(1.0, 0.86, 0.26), smoothstep(0.63 - v, 0.63 + v, r));
        c = mix(c, vec3(0.42, 0.13, 0.11), smoothstep(0.66 - v, 0.66 + v, r));
        gl_FragColor = vec4(pow(c, vec3(2.2)), 1.0);
        #include <colorspace_fragment>
      }`,
  }))
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
  s.turns.push((_, t) => (m.uniforms.time.value = calm ? 0 : t))
  return m
}

/** Digs it, and gives back how to let the bridge down: 0 is up, 1 is down. */
export function moat(s: Stage) {
  const [out, own] = [MOAT.out, MOAT.in]
  const melt = lava(s)
  const pieces: [x: number, z: number, w: number, d: number][] = [[out[0], own[3], out[2] - out[0], out[3] - own[3]], [out[0], out[1], out[2] - out[0], own[1] - out[1]], [out[0], own[1], own[0] - out[0], own[3] - own[1]], [own[2], own[1], out[2] - own[2], own[3] - own[1]]]
  for (const [x, z, w, d] of pieces) {
    const o = new T.Mesh(new T.PlaneGeometry(w, d).rotateX(-Math.PI / 2), melt)
    o.position.set(x + w / 2, -DEEP, z + d / 2)
    s.root.add(o)
  }
  // nobody walks into it, but for where the bridge is
  const [near, far] = [own[3], out[3]]
  for (const k of [-1, 1]) s.wall((k * (out[2] + 9)) / 2, (near + far) / 2, out[2] - 9, far - near, 2.6)
  for (const [x, z, w, d] of pieces.slice(1)) s.wall(x + w / 2, z + d / 2, w, d, 2.6)
  const stop = { x: 0, z: far - 0.6, w: 18, d: 2, turn: 0, high: 20 }
  s.walls.push(stop)

  s.put(thing((q) => {
    // both banks: stone, darker further down, and red where it is hot. A bit of a wall stands on top of each
    for (const [b, k] of [[out, 1], [own, -1]] as const) {
      const [x0, z0, x1, z1] = b
      const t = 1.6
      const sides = k > 0
        ? [rect(x0 - t, z0 - t, x1 - x0 + t * 2, t), rect(x0 - t, z0, t, z1 - z0), rect(x1, z0, t, z1 - z0), rect(x0 - t, z1, x1 - x0 + t * 2, t)]
        : [rect(x0, z0, x1 - x0, t), rect(x0, z0 + t, t, z1 - z0 - t * 2), rect(x1 - t, z0 + t, t, z1 - z0 - t * 2), rect(x0, z1 - t, x1 - x0, t)]
      sides.forEach((p, i) => {
        q.prism(p, -DEEP - 1, -DEEP + 0.9, HOT); q.prism(p, -DEEP + 0.9, -DEEP + 2, GLOW); q.prism(p, -DEEP + 2, 0.3, WALL, RIM)
        // nothing on the outer one, so that one sees it from the road, and on the inner one it is open where the road is
        if (k > 0) return
        if (i < 3) return q.prism(p, 0.3, 1.6, RIM, LIGHT)
        for (const e of [-1, 1]) { const [a, b] = e < 0 ? [x0, -10] : [10, x1]; q.prism(rect(a, p[0][1], b - a, t), 0.3, 1.6, RIM, LIGHT) }
      })
      // a stone here and there, for whoever looks up while walking
      if (k > 0) for (let x = 18; x < x1; x += 13) for (const e of [-1, 1]) q.prism(rect(e * x - 1.4, z1 - 0.1, 2.8, 1.9), 0.3, 1.7, RIM, LIGHT)
    }
    // two piers that the bridge comes to lie on
    for (const k of [-1, 1]) { q.prism(rect(k * 8 - 2.2, far - 3.4, 4.4, 3.4), -DEEP - 1, -0.4, WALL, RIM); q.prism(rect(k * 11.6 - 1.7, far, 3.4, 3.4), 0, 5.4, RIM, WALL); q.prism(rect(k * 11.6 - 2.1, far - 0.4, 4.2, 4.2), 5.4, 6.3, LIGHT, RIM) }
  }), 0, 0)

  // tongues of it that reach over the edge, so that one sees from the road what is in there. None next to the bridge
  const lick = still(new T.ShaderMaterial({
    side: T.DoubleSide, uniforms: { time: melt.uniforms.time },
    vertexShader: 'varying vec2 at; void main() { vec4 w = modelMatrix * vec4(position, 1.0); at = vec2(w.x + w.z, w.y); gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: /* glsl */ `
      uniform float time; varying vec2 at;
      float hash(float n) { return fract(sin(n * 91.345) * 4375.85); }
      float wash(float x) { float i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(hash(i), hash(i + 1.0), f); }
      void main() {
        float up = at.y + ${DEEP.toFixed(1)};
        // they lean as they rise, and come and go along the ditch
        float x = at.x + sin(up * 0.7 - time * 2.6 + at.x * 0.3) * 0.13 * up;
        float some = smoothstep(0.25, 0.55, wash(at.x * 0.06 + time * 0.12));
        float cell = floor(x / 4.4), mid = abs(fract(x / 4.4) - 0.5) * 2.0;
        float high = (6.5 + 6.5 * hash(cell)) * (0.75 + 0.25 * sin(time * (3.0 + 3.0 * hash(cell + 7.0)) + cell)) * some;
        float edge = high * (1.0 - mid * mid);
        if (up > edge) discard;
        vec3 c = up < edge * 0.45 ? vec3(1.0, 0.84, 0.25) : up < edge * 0.75 ? vec3(1.0, 0.6, 0.12) : vec3(0.95, 0.34, 0.07);
        gl_FragColor = vec4(pow(c, vec3(2.2)), 1.0);
        #include <colorspace_fragment>
      }`,
  }))
  const rows: [x: number, z: number, long: number, turn: number][] = []
  for (const k of [-1, 1]) { rows.push([k * 67, (near + far) / 2 - 3, 98, 0], [k * 70, (near + far) / 2 + 4, 94, 0], [(k * (out[2] + own[2])) / 2, (out[1] + near) / 2, near - out[1], Math.PI / 2]) }
  for (const [x, z, long, turn] of rows) {
    const o = new T.Mesh(new T.PlaneGeometry(long, 14).translate(0, 7 - DEEP, 0), lick)
    o.position.set(x, 0, z)
    o.rotation.y = turn
    s.root.add(o)
  }

  // now and then it spits: a few drops that go up, and fall back
  const drop = still(new T.MeshBasicMaterial({ color: '#ffb52a' }))
  const ember = still(new T.MeshBasicMaterial({ color: '#f0601a' }))
  const ball = new T.IcosahedronGeometry(1, 1)
  const front = (near + far) / 2
  const spots: [number, number][] = [[-22, front], [16, front + 3], [-52, front - 3], [48, front + 2], [84, front], [-90, front + 1], [(out[0] + own[0]) / 2, -120], [(out[2] + own[2]) / 2, -140]]
  const spurts = spots.map(([x, z], n) => ({ x, z, late: n * 1.73, every: 4.2 + (n % 3) * 1.4, all: Array.from({ length: 9 }, (_, i) => { const o = new T.Mesh(ball, i % 3 ? drop : ember); o.visible = false; s.root.add(o); return { o, side: Math.sin(n * 7 + i * 2.4) * 3.4, on: Math.cos(n * 5 + i * 2.4) * 1.9, up: 13 + ((i * 5 + n) % 7) * 1.7, size: 0.3 + ((i * 3) % 5) * 0.13, wait: i * 0.05 } }) }))
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) s.turns.push((_, t) => {
    for (const p of spurts) for (const d of p.all) {
      const gone = ((t + p.late) % p.every) - d.wait
      const y = -DEEP + d.up * gone - 16 * gone * gone
      d.o.visible = gone > 0 && y > -DEEP - 0.5
      if (!d.o.visible) continue
      d.o.position.set(p.x + d.side * gone, y, p.z + d.on * gone)
      // long while it is fast, round where it turns
      const fast = Math.abs(d.up - 32 * gone) / 20
      d.o.scale.set(d.size * (1 - 0.25 * fast), d.size * (1 + 0.8 * fast), d.size * (1 - 0.25 * fast))
    }
  })

  // the bridge turns around its near end
  const long = far - near + 1.4
  const turn = new T.Group()
  turn.position.set(0, 0.1, near - 0.4)
  turn.add(thing((q) => {
    for (let z = 0; z < long - 0.5; z += 2.1) q.prism(rect(-8.8, z, 17.6, 1.9), 0, 0.42, BEAM, BEAM)
    for (const x of [-7.6, 0, 7.6]) q.prism(rect(x - 0.6, 0, 1.2, long), -0.8, 0, BEAM, BEAM)
    for (const z of [2.6, long - 2.4]) q.prism(rect(-8.9, z, 17.8, 0.7), 0.42, 0.56, INK)
    for (const k of [-1, 1]) q.add(new T.TorusGeometry(0.8, 0.22, 7, 12).translate(k * 8.4, 0.9, long - 1.8), INK, 40)
  }))
  s.root.add(turn)
  /** Where each chain leaves the wall. */
  const hook = (k: number) => new T.Vector3(k * 8.4, 25, near + 2)
  const links = [-1, 1].map((k) => Array.from({ length: 13 }, (_, i) => { const o = thing((q) => { bar(q, [0, 0, -0.95], [0, 0, 0.95], i % 2 ? 0.75 : 0.4, INK) }); s.root.add(o); return { o, k, i } })).flat()
  const [tip, at, to] = [new T.Vector3(), new T.Vector3(), new T.Vector3()]
  /** How far down it hangs in between: a chain that is not pulled is a bit longer than the way. */
  const spot = (k: number, n: number, sag: number, into: T.Vector3) => { const h = hook(k); into.copy(h).lerp(tip, n); into.y -= Math.sin(n * Math.PI) * sag; return into }
  let shown = -1
  const lay = (down: number) => {
    if (down === shown) return
    shown = down
    const k = down * down * (3 - 2 * down)
    // it lands, and bounces once
    const angle = -1.36 * (1 - k)
    turn.rotation.x = angle
    stop.high = down > 0.96 ? -1000 : 20
    for (const { o, k: side, i } of links) {
      tip.set(side * 8.4, 1, long - 1.8).applyAxisAngle(new T.Vector3(1, 0, 0), angle).add(turn.position)
      const sag = 0.4 + 1.6 * k
      o.position.copy(spot(side, (i + 0.5) / 13, sag, at))
      o.lookAt(spot(side, (i + 1) / 13, sag, to))
      o.scale.z = hook(side).distanceTo(tip) / 13 / 1.75
    }
  }
  lay(0)
  return (down: number, _: number) => lay(down)
}
