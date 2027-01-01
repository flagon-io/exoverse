/** Taking the ground apart: the beam of the cutter goes through a stone or a plant until it comes loose and flies into one's pockets. */
import * as T from 'three'
import { cutting, GOODS, type Good, type Load } from '@/rules/things/goods'
import { BEAM } from '@/game/hands/guns/cutter'
import { still } from '@/scene/earth/land'
import type { startSound } from '@/engine/sound/sound'

export type Find = { id: string; x: number; y: number; z: number; /** How big it is, for aiming at it, and how long it takes. */ r: number; size: number; gives: Load; color: string; name: string }
type Hand = { tip: T.Vector3; eye: T.Vector3; way: T.Vector3; reach: number; fast: boolean; on: boolean; /** For whoever would rather have little move by itself. */ calm: boolean }

const OUT = '#include <tonemapping_fragment>\n#include <colorspace_fragment>'
/**
 * The beam: a tube around the line from the muzzle to the thing. It bends a little, as a jet of water does, and swells run along it to the far end.
 * wide: how thick, in feet. coil: how far from the middle it winds around it. turn: where on the way around it begins.
 */
const FLOW = /* glsl */ `
  uniform vec3 from, to, side, over;
  uniform float time, power, wide, coil, turn, sway;
  varying float swell;
  void main() {
    float t = position.z, far = distance(from, to), at = t * far;
    // it hangs on to both ends, and moves in between
    float free = sin(3.14159 * t);
    vec3 mid = mix(from, to, t) + sway * free * min(0.16, far * 0.014) * (side * sin(at * 0.55 - time * 6.0) + over * sin(at * 0.8 - time * 4.3 + 1.7));
    swell = pow(0.5 + 0.5 * sin(at * 2.8 - time * 21.0), 3.0);
    // thin at the muzzle, which is close to one's eyes
    float grown = mix(0.3, 1.0, smoothstep(0.0, 0.4, t));
    float around = at * 1.7 - time * 11.0 + turn;
    mid += (side * cos(around) + over * sin(around)) * coil * grown * (0.35 + 0.65 * free);
    float r = wide * power * grown * (0.72 + 0.75 * swell);
    gl_Position = projectionMatrix * viewMatrix * vec4(mid + (side * position.x * 0.62 + over * position.y) * r, 1.0);
  }`
const LIGHT = /* glsl */ `
  uniform vec3 tint, crest;
  varying float swell;
  void main() {
    gl_FragColor = vec4(mix(tint, crest, step(0.5, swell)), 1.0);
    ${OUT}
  }`
const CARD = 'varying vec2 at; void main() { at = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }'
/** Where it goes in: a flame with points that lick around it, and rings in the color of the thing that run outwards. heat: how far through it one is. */
const BITE = /* glsl */ `
  uniform vec3 tint;
  uniform float time, power, heat, rings;
  varying vec2 at;
  void main() {
    float r = length(at), a = atan(at.y, at.x), soft = fwidth(r) * 1.2 + 0.001;
    float lick = 0.5 + 0.3 * sin(5.0 * a + time * 7.0) + 0.2 * sin(8.0 * a - time * 12.0);
    float size = power * (0.17 + 0.15 * heat) * (0.62 + 0.95 * lick * lick);
    vec4 c = vec4(tint, 0.0);
    for (int i = 0; i < 2; i++) {
      float k = fract(time * 1.35 + float(i) * 0.5);
      float off = abs(r - mix(0.2, 0.66, 1.0 - (1.0 - k) * (1.0 - k)));
      c.a = max(c.a, rings * power * (1.0 - smoothstep(0.0, soft, off - 0.034 * (1.0 - k))) * step(k, 0.96));
    }
    float hot = 1.0 - smoothstep(size * 1.45 - soft, size * 1.45 + soft, r);
    c = mix(c, vec4(1.0, 0.29, 0.05, 1.0), hot);
    c.rgb = mix(c.rgb, vec3(1.0, 0.66, 0.08), 1.0 - smoothstep(size - soft, size + soft, r));
    c.rgb = mix(c.rgb, vec3(1.0, 0.97, 0.82), 1.0 - smoothstep(size * 0.55 - soft, size * 0.55 + soft, r));
    if (c.a < 0.01) discard;
    gl_FragColor = c;
    ${OUT}
  }`
/** The moment it comes loose: a ring that opens, and strokes that fly off it. k: from 0 to 1. */
const POP = /* glsl */ `
  uniform vec3 tint;
  uniform float k;
  varying vec2 at;
  void main() {
    float r = length(at), a = atan(at.y, at.x), soft = fwidth(r) * 1.2 + 0.001;
    float out_ = 1.0 - pow(1.0 - k, 3.0), left = 1.0 - k;
    float ring = 1.0 - smoothstep(0.0, soft, abs(r - out_ * 0.72) - 0.09 * left * left);
    float spoke = abs(fract(a / 6.28318 * 11.0) - 0.5) * 6.28318 / 11.0 * r;
    float stroke = (1.0 - smoothstep(0.0, soft, spoke - 0.028 * left)) * step(out_ * 0.78, r) * step(r, out_ * 0.98);
    float flash = 1.0 - smoothstep(0.0, soft, r - 0.42 * max(0.0, 1.0 - k * 3.2));
    float all = max(max(ring, stroke), flash);
    if (all < 0.01) discard;
    gl_FragColor = vec4(mix(tint, vec3(1.0, 0.95, 0.76), max(flash, stroke)), all);
    ${OUT}
  }`

type Bit = { at: T.Vector3; v: T.Vector3; size: number; age: number; life: number; spin: number; floor: number }
/** Many small things that fly, drawn at once. kind: sparks stretch along their way, chips bounce, and leaves sail down. */
function swarm(root: T.Object3D, shape: T.BufferGeometry, look: T.Material, most: number, kind: 'spark' | 'chip' | 'leaf') {
  const all = new T.InstancedMesh(shape, look, most)
  all.frustumCulled = false
  all.setColorAt(0, new T.Color())
  all.count = 0
  root.add(all)
  let live: (Bit & { color: T.Color })[] = []
  const o = new T.Object3D()
  return {
    count: () => live.length,
    add: (b: Bit, color: T.Color) => void (live.length < most && live.push({ ...b, color })),
    tick(seconds: number) {
      live = live.filter((b) => (b.age += seconds) < b.life)
      live.forEach((b, i) => {
        const left = 1 - b.age / b.life
        if (kind === 'leaf') {
          b.v.multiplyScalar(Math.exp(-2.6 * seconds)).y -= 5 * seconds
          b.at.x += Math.sin(b.age * 6 + b.spin) * 1.1 * seconds
          b.at.z += Math.cos(b.age * 5 + b.spin) * 1.1 * seconds
        } else b.v.y -= (kind === 'chip' ? 26 : 14) * seconds
        b.at.addScaledVector(b.v, seconds)
        if (kind === 'chip' && b.at.y < b.floor && b.v.y < 0) { b.at.y = b.floor; b.v.y *= -0.35; b.v.x *= 0.6; b.v.z *= 0.6 }
        o.position.copy(b.at)
        const k = b.size * Math.min(1, left * 2.5)
        if (kind === 'spark') {
          o.lookAt(b.at.x + b.v.x, b.at.y + b.v.y, b.at.z + b.v.z)
          o.scale.set(k, k, k * (1 + b.v.length() * 0.55))
        } else {
          o.rotation.set(b.age * 5 + b.spin, b.spin * 3, b.age * (kind === 'leaf' ? 2.5 : 7) + b.spin)
          o.scale.setScalar(k)
        }
        o.updateMatrix()
        all.setMatrixAt(i, o.matrix)
        all.setColorAt(i, b.color)
      })
      all.count = live.length
      all.instanceMatrix.needsUpdate = true
      if (all.instanceColor) all.instanceColor.needsUpdate = true
    },
    dispose: () => void all.dispose(),
  }
}
/** What is rare in it shows in what flies off. */
const RARE: Good[] = ['oddium', 'crystal', 'ember', 'ice', 'goo', 'metal']
const some = (k: number) => (Math.random() - 0.5) * k

export function startGather(scene: T.Object3D, sound: ReturnType<typeof startSound>) {
  const root = new T.Group()
  scene.add(root)
  const flow = { from: { value: new T.Vector3() }, to: { value: new T.Vector3() }, side: { value: new T.Vector3(1, 0, 0) }, over: { value: new T.Vector3(0, 1, 0) }, time: { value: 0 }, power: { value: 0 }, sway: { value: 1 } }
  const tube = new T.CylinderGeometry(1, 1, 1, 7, 72, true).translate(0, 0.5, 0).rotateX(Math.PI / 2)
  const strand = (tint: string, crest: string, wide: number, coil: number, turn: number, side: T.Side = T.FrontSide) => {
    const m = still(new T.ShaderMaterial({ vertexShader: FLOW, fragmentShader: LIGHT, side, uniforms: { ...flow, wide: { value: wide }, coil: { value: coil }, turn: { value: turn }, tint: { value: new T.Color(tint) }, crest: { value: new T.Color(crest) } } }))
    const mesh = new T.Mesh(tube, m)
    mesh.frustumCulled = false
    root.add(mesh)
    return mesh
  }
  // the white heart, its yellow coat, and two threads that wind around them
  const beam = [strand('#fff6cf', '#ffffff', 0.022, 0, 0), strand(BEAM, '#ffa51f', 0.044, 0, 0, T.BackSide), strand('#ff8a1f', '#ffd54a', 0.01, 0.075, 0), strand('#ffe27a', '#fffbe6', 0.008, 0.075, Math.PI)]
  const card = new T.PlaneGeometry(2, 2)
  const biting = { tint: { value: new T.Color() }, time: flow.time, power: flow.power, heat: { value: 0 }, rings: { value: 1 } }
  const popping = { tint: { value: new T.Color() }, k: { value: 1 } }
  const flat = (fragmentShader: string, uniforms: Record<string, T.IUniform>) => {
    const mesh = new T.Mesh(card, still(new T.ShaderMaterial({ vertexShader: CARD, fragmentShader, uniforms, transparent: true, depthWrite: false })))
    root.add(mesh)
    return mesh
  }
  const [bite, pop] = [flat(BITE, biting), flat(POP, popping)]
  root.visible = false // until somebody cuts something
  const chip = new T.IcosahedronGeometry(1, 0)
  const dart = new T.OctahedronGeometry(1, 0)
  // a leaf, folded along the middle
  const leaf = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute([0, 0, -1, 0.5, 0.18, 0, 0, 0, 1, 0, 0, -1, 0, 0, 1, -0.5, 0.18, 0], 3))
  leaf.computeVertexNormals()
  const lit = still(new T.MeshLambertMaterial({ flatShading: true, side: T.DoubleSide }))
  const bright = still(new T.MeshBasicMaterial({ fog: false }))
  const [sparks, chips, leaves] = [swarm(root, dart, bright, 70, 'spark'), swarm(root, chip, lit, 60, 'chip'), swarm(root, leaf, lit, 50, 'leaf')]
  const [HOT, WARM] = [new T.Color('#fff3c4'), new T.Color('#ffb02e')]
  let bits: { o: T.Mesh; m: T.Material; size: number; from: T.Vector3; by: T.Vector3; time: number }[] = []
  let [at, tick, due, out] = [0, 0, 0, 0]
  let aim: Find | null = null
  const [to, end, way] = [new T.Vector3(), new T.Vector3(), new T.Vector3()]
  /** The closest one along the way one looks. */
  function look(h: Hand, all: Find[]): Find | null {
    let [best, found]: [number, Find | null] = [h.reach, null]
    for (const f of all) {
      const [x, y, z] = [f.x - h.eye.x, f.y - h.eye.y, f.z - h.eye.z]
      const along = x * h.way.x + y * h.way.y + z * h.way.z
      if (along < 0.5 || along > best) continue
      const off = Math.sqrt(Math.max(0, x * x + y * y + z * z - along * along))
      if (off < f.r + 0.35 + along * 0.015) [best, found] = [along, f]
    }
    return found
  }
  const colorOf = (f: Find) => new T.Color(f.color)
  const treasure = (f: Find) => { const g = RARE.find((g) => f.gives[g]); return g ? new T.Color(GOODS[g].color) : null }
  /** What flies off it while the beam is in it. */
  function shed(f: Find, wild: number) {
    const back = (k: number, up: number) => way.clone().multiplyScalar(-k * (0.6 + Math.random())).add(new T.Vector3(some(k * 1.7), Math.random() * up, some(k * 1.7)))
    const [own, rare, floor] = [colorOf(f), treasure(f), f.y - f.r]
    const plant = !!f.gives.fiber
    const from = () => end.clone().add(new T.Vector3(some(0.2), some(0.2), some(0.2)))
    if (Math.random() < (plant ? 0.45 : 1)) sparks.add({ at: from(), v: back(5 * wild, 6), size: 0.018 + Math.random() * 0.02, age: 0, life: 0.25 + Math.random() * 0.3, spin: 0, floor }, rare && Math.random() < 0.4 ? rare : Math.random() < 0.5 ? HOT : WARM)
    if (Math.random() < 0.55) {
      const tint = (rare && Math.random() < 0.35 ? rare : own).clone().offsetHSL(0, 0, some(0.12))
      if (plant) leaves.add({ at: from(), v: back(4 * wild, 5), size: 0.1 + Math.random() * 0.12, age: 0, life: 1.1 + Math.random() * 0.8, spin: Math.random() * 6, floor }, tint)
      else chips.add({ at: from(), v: back(3.2 * wild, 6), size: 0.035 + Math.random() * 0.06, age: 0, life: 0.7 + Math.random() * 0.6, spin: Math.random() * 6, floor }, tint)
    }
  }
  function burst(f: Find) {
    for (let i = 0; i < 7; i++) {
      const m = still(new T.MeshLambertMaterial({ color: f.color, flatShading: true }))
      const o = new T.Mesh(chip, m)
      const size = 0.12 + Math.random() * 0.14
      root.add(o)
      bits.push({ o, m, size, from: new T.Vector3(f.x, f.y, f.z), by: new T.Vector3(some(1), Math.random() * 0.9 + 0.2, some(1)).multiplyScalar(5 + f.size), time: -i * 0.03 })
    }
    for (let i = 0; i < 22; i++) shed(f, 1.7)
    popping.k.value = 0
    popping.tint.value.copy(treasure(f) ?? colorOf(f)).lerp(HOT, 0.35)
    pop.position.set(f.x, f.y, f.z).addScaledVector(way, -f.r)
    pop.scale.setScalar(1.2 + f.r * 1.7)
  }
  return {
    aim: () => aim,
    /** How far through it one is, or null when nothing is being cut. */
    share: () => (at > 0 && aim ? Math.min(1, at / cutting(aim.size, 'cutter')) : null),
    /** Something else is in the hand now. */
    rest() {
      ;[at, out, aim, root.visible] = [0, 0, null, false]
      flow.power.value = 0
    },
    /** done: takes it away and puts it in the pockets. Returns whether the beam is on. */
    tick(seconds: number, h: Hand, all: Find[], done: (f: Find) => void): boolean {
      flow.time.value += seconds * (h.calm ? 0.3 : 1)
      flow.sway.value = h.calm ? 0 : 1
      biting.rings.value = h.calm ? 0 : 0.85
      const now = look(h, all)
      if (now?.id !== aim?.id) [at, out] = [0, Math.min(out, 0.7)]
      aim = now
      const on = h.on && !!aim
      const need = aim ? cutting(aim.size, 'cutter') : 1
      sound.cutter(on ? Math.min(1, at / need) : null)
      if (!h.on) at = Math.max(0, at - seconds * 2)
      if (on && aim) {
        at += seconds * (h.fast ? need / cutting(aim.size, 'fast') : 1)
        to.set(aim.x, aim.y, aim.z)
        const far = to.distanceTo(h.tip)
        // it stops at the skin of the thing, and wanders over it a little
        end.lerpVectors(h.tip, to, Math.max(0.5, far - aim.r * 1.02) / (far || 1))
        way.subVectors(to, h.tip).normalize()
        flow.side.value.set(-way.z, 0, way.x).normalize()
        flow.over.value.crossVectors(way, flow.side.value).normalize()
        if (!h.calm) end.addScaledVector(flow.side.value, Math.sin(flow.time.value * 3.1) * aim.r * 0.16).addScaledVector(flow.over.value, Math.sin(flow.time.value * 4.7) * aim.r * 0.13)
        out = Math.min(1, out + seconds * 9)
        biting.heat.value = at / need
        biting.tint.value.copy(treasure(aim) ?? colorOf(aim)).lerp(HOT, 0.3)
        bite.scale.setScalar(Math.min(1.9, 0.75 + aim.r * 0.6))
        if (out > 0.9) for (due += seconds * (h.calm ? 12 : 34 + 30 * (at / need)); due > 1; due--) shed(aim, 1)
        if ((tick -= seconds) < 0) { tick = 0.12; sound.tock(0.1 + 0.4 * (at / need)) }
        if (at >= need) {
          const f = aim
          ;[at, out, aim] = [0, 0.6, null]
          burst(f)
          sound.clang(5 + f.size * 2)
          done(f)
        }
      } else out = Math.max(0, out - seconds * 7)
      // it shoots out to the thing, and thins away once one lets go
      flow.from.value.copy(h.tip)
      flow.to.value.lerpVectors(h.tip, end, on ? out : 1)
      flow.power.value = on ? 1 : out * out
      for (const o of beam) o.visible = out > 0.01
      bite.visible = out > (on ? 0.9 : 0.01)
      // both face whoever holds it, a little in front of the skin
      bite.position.copy(end).addScaledVector(way, -0.12)
      bite.lookAt(h.eye)
      popping.k.value = Math.min(1, popping.k.value + seconds / 0.5)
      pop.visible = popping.k.value < 1
      pop.lookAt(h.eye)
      for (const s of [sparks, chips, leaves]) s.tick(seconds)
      for (const b of bits) {
        b.time += seconds
        const k = Math.max(0, b.time) / 0.62
        // out first, and then into one's pockets
        const fly = b.from.clone().addScaledVector(b.by, Math.min(1, k * 2.2) * 0.5)
        b.o.position.lerpVectors(fly, h.tip, Math.min(1, k) ** 3)
        b.o.rotation.set(b.time * 9, b.time * 7, 0)
        // small enough to go in where it goes in
        b.o.scale.setScalar(b.size * (1 - 0.85 * Math.min(1, k) ** 3))
      }
      if (bits.some((b) => b.time > 0.62)) bits = bits.filter((b) => (b.time <= 0.62 ? true : (b.o.removeFromParent(), b.m.dispose(), false)))
      root.visible = out > 0.01 || pop.visible || bits.length + sparks.count() + chips.count() + leaves.count() > 0
      return on
    },
    dispose() {
      sound.cutter(null)
      root.removeFromParent()
      for (const b of bits) b.m.dispose()
      for (const s of [sparks, chips, leaves]) s.dispose()
      for (const o of [...beam, bite, pop]) o.material.dispose()
      for (const d of [tube, card, chip, dart, leaf, lit, bright]) d.dispose()
    },
  }
}
