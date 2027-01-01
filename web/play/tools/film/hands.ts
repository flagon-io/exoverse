/**
 * Hands for the comics, from close by. There is one, with joints, and it does a few things: it lies there, it points, it holds. Whatever
 * somebody holds goes through it: a grip is placed by the thing in it, and the arm follows. So nothing floats beside a hand.
 */
import * as T from 'three'
import { loft, worm } from '@/engine/paint/clay'
import { still } from '@/scene/earth/land'
import { Lump, paint } from '@/scene/people/species/kit'
import type { Corner } from '@/engine/paint/solid'
import { type Bone, fleshOf, type Limb, parted, skin as skinOver } from './flesh'
import type { V } from './studio'

const v = (p: V | T.Vector3) => (p instanceof T.Vector3 ? p.clone() : new T.Vector3(...p))
export type Pose = 'knife' | 'flat' | 'open' | 'rest' | 'point' | 'fist' | 'hold' | 'pinch' | 'key' | 'card' | 'four' | 'spoon'
/** What one is wearing: the skin, the sleeve and its cuff. */
export type Dressed = [skin: string, sleeve: string, cuff: string, /** The lines in the hand of somebody old. */ lines?: string]
export type Arm = { pose?: Pose; /** 1 is a right hand, -1 a left one. Seen into its palm with the fingers up, the thumb of a right one is on the right. */ side: -1 | 1; /** The elbow. */ from: V; size?: number; colors: Dressed; /** Where the fingers aren't the color of the skin. */ tips?: string; /** The sleeve is rolled up as far as that, from the wrist to the elbow. */ rolled?: number; /** No arm: it belongs to somebody who has one. */ bare?: boolean; /** Bends the fingers a little more, or less. */ more?: number; /** Made of parts, with bolts for knuckles, and in this color. */ iron?: string }
type Grip = 'knife' | 'hold' | 'pinch' | 'key' | 'card' | 'point' | 'spoon'
type Free = Arm & { /** The wrist. */ at: V; /** Where the fingers go, and where the palm looks. */ to: V; palm: V }
type Holding = Arm & { pose: Grip; /** The spot in the thing that is held, and how the thing lies. */ on: V; along: V; palm: V; /** For all but a hold: where the fingers go. */ to?: V }

/** Seen from its wrist, with the fingers up y and the palm at z, for a right hand: how each finger bends at its three joints, from the first to the little one, and the middle and the tip of the thumb. */
type Bend = [number, number, number]
const four = (b: Bend, by = 0): Bend[] => [0, 1, 2, 3].map((i) => [b[0] + i * by, b[1] + i * by, b[2] + i * by * 0.5])
const POSES: Record<Pose, { fingers: Bend[]; spread: number; thumb: [Corner, Corner] }> = {
  flat: { fingers: four([0.03, 0.05, 0.04]), spread: 0.05, thumb: [[0.52, 0.46, 0.08], [0.62, 0.98, 0.06]] },
  four: { fingers: four([0.04, 0.06, 0.05]), spread: 0.16, thumb: [[0.42, 0.44, 0.34], [0.04, 0.56, 0.4]] },
  open: { fingers: four([0.14, 0.24, 0.16], 0.05), spread: 0.13, thumb: [[0.56, 0.42, 0.12], [0.98, 0.86, 0.16]] },
  rest: { fingers: four([0.42, 0.5, 0.3], 0.04), spread: 0.07, thumb: [[0.52, 0.46, 0.2], [0.6, 0.96, 0.4]] },
  point: { fingers: [[0.06, 0.1, 0.06], [1.32, 1.5, 0.9], [1.38, 1.5, 0.9], [1.4, 1.5, 0.9]], spread: 0, thumb: [[0.46, 0.5, 0.34], [0.12, 0.76, 0.56]] },
  fist: { fingers: four([1.4, 1.55, 0.95]), spread: 0, thumb: [[0.46, 0.48, 0.36], [0.1, 0.74, 0.56]] },
  hold: { fingers: four([0.92, 1.28, 0.75], 0.03), spread: 0, thumb: [[0.5, 0.42, 0.42], [0.24, 0.66, 0.74]] },
  // the handle of a knife lies across the palm at a slant, with the thumb along it, so the arm comes from behind and not from the side
  knife: { fingers: four([0.92, 1.28, 0.75], 0.03), spread: 0, thumb: [[0.42, 0.84, 0.48], [0.68, 1.14, 0.5]] },
  pinch: { fingers: [[0.72, 0.95, 0.4], [0.62, 0.75, 0.4], [0.72, 0.8, 0.45], [0.86, 0.85, 0.5]], spread: 0.06, thumb: [[0.46, 0.44, 0.44], [0.31, 0.8, 0.74]] },
  // the fingers lie behind it and the thumb in front: a letter, a handle that one gives to somebody
  card: { fingers: four([0.17, 0.14, 0.05], 0.02), spread: 0.04, thumb: [[0.52, 0.52, 0.38], [0.24, 0.94, 0.43]] },
  // the way one eats: it lies on the middle finger and in the fork of the thumb, and the thumb is on top of it
  spoon: { fingers: [[0.6, 0.6, 0.35], [0.75, 0.85, 0.4], [1.0, 1.1, 0.6], [1.05, 1.15, 0.6]], spread: 0, thumb: [[0.55, 0.6, 0.45], [0.42, 1.0, 0.62]] },
  key: { fingers: four([0.98, 1.3, 0.8], 0.08), spread: 0, thumb: [[0.58, 0.5, 0.36], [0.66, 0.98, 0.54]] },
}
/** Where a thing goes through it, and which way, for a right hand. */
const GRIP: Record<Grip, { on: Corner; along: Corner }> = { hold: { on: [0, 0.83, 0.31], along: [1, 0, 0] }, knife: { on: [0, 0.83, 0.31], along: [0.57, 0.82, 0] }, pinch: { on: [0.31, 0.9, 0.7], along: [1, 0, 0] }, key: { on: [0.49, 0.98, 0.34], along: [0, 1, 0.12] }, card: { on: [0.2, 1.06, 0.27], along: [0, 1, 0.1] }, point: { on: [0.31, 1.66, 0.12], along: [0, 1, 0] }, spoon: { on: [0.27, 1.05, 0.55], along: [-0.24, 0.58, 0.78] } }
const KNUCKLES: Corner[] = [[0.31, 0.8, 0], [0.105, 0.85, -0.02], [-0.1, 0.81, -0.01], [-0.295, 0.71, 0.02]]
const LONG: Bend[] = [[0.37, 0.26, 0.2], [0.41, 0.29, 0.21], [0.37, 0.27, 0.2], [0.28, 0.2, 0.17]]
const FLESH = still(new T.MeshLambertMaterial({ vertexColors: true }))

function draw(scene: T.Object3D, m: T.Matrix4, { pose = 'open', side, from, size = 1, colors: [skin, sleeve, cuff, lines], tips, rolled = 0.42, bare = false, more = 0, iron }: Arm) {
  const { fingers, spread, thumb } = POSES[pose]
  const [flesh, end] = [paint(skin), paint(tips ?? skin)]
  const nail = paint(tips ?? skin).clone().lerp(new T.Color('#fff4ec'), 0.55)
  const c = new Lump(new T.Color(skin))
  const s = (p: Corner): Corner => [p[0] * side, p[1], p[2]]
  c.at = m.clone().scale(new T.Vector3(size, size, size))
  // of iron it is in parts, and of flesh it has one skin over all of it
  if (iron) c.add(loft([[-0.14, 0.2, 0.165], [0.06, 0.235, 0.17], [0.3, 0.36, 0.19], [0.58, 0.42, 0.185], [0.76, 0.415, 0.16], [0.88, 0.34, 0.1]], { soft: iron ? 7 : 2.5, sides: iron ? 28 : 22 }), flesh)
  if (iron) c.add(worm([s([0.12, 0.1, 0.06]), s([0.26, 0.3, 0.12]), s([0.36, 0.5, 0.1])], [0.13, 0.2, 0.13], { sides: 12, steps: 8 }), flesh)
  const limbs: Limb[] = []
  fingers.forEach((bend, i) => {
    const [kx, ky, kz] = KNUCKLES[i]
    const lean = (1.5 - i) * spread
    let [a, y, z, l] = [0, ky, kz, 0]
    const way: Corner[] = [s([kx * 0.94, ky - 0.2, kz + 0.02]), s([kx, ky, kz])]
    const joints: { p: Corner; a: number }[] = []
    bend.forEach((b, j) => { a += b + more * (1 - j * 0.2); const long = LONG[i][j]; for (const half of [0.5, 0.5]) { y += Math.cos(a) * long * half; z += Math.sin(a) * long * half; l += Math.cos(a) * long * half; way.push(s([kx + Math.sin(lean) * Math.max(0, l) * 1.4, y, z])) } joints.push({ p: way.at(-1)!, a }) })
    const k = [1, 1.04, 1, 0.86][i]
    if (iron) {
      for (const j of [1, 3, 5]) c.add(worm([way[j], way[j + 2]], [0.125 * k, 0.115 * k], { sides: 6, steps: 2 }), end).add([new T.SphereGeometry(0.142 * k, 10, 8).translate(way[j][0], way[j][1], way[j][2])], paint(iron))
      c.add([new T.SphereGeometry(0.115 * k, 10, 8).translate(way[7][0], way[7][1], way[7][2])], end)
      return
    }
    const tip = joints[2]
    limbs.push({ root: 0.1, bones: [[way[1], way[3], 0.13 * k, 0.12 * k], [way[3], way[5], 0.122 * k, 0.11 * k], [way[5], way[7], 0.112 * k, 0.086 * k]] })
    // one sees by the nails which side of it one is looking at
    const [ca, sa] = [Math.cos(tip.a), Math.sin(tip.a)]
    const n = new T.SphereGeometry(1, 10, 6).scale(0.066 * k, 0.085 * k, 0.022).applyMatrix4(new T.Matrix4().makeRotationX(tip.a)).translate(tip.p[0], tip.p[1] - ca * 0.05 + sa * 0.082 * k, tip.p[2] - sa * 0.05 - ca * 0.082 * k)
    c.add([n], nail)
  })
  /** What is drawn on the skin once there is one. */
  const later: (() => void)[] = []
  if (lines) later.push(() => {
    const old = paint(lines)
    // across each knuckle, and down the back of it
    KNUCKLES.forEach(([kx, ky, kz], i) => {
      for (const up of [0, 0.07]) c.add(worm([s([kx - 0.075, ky - 0.03 + up, kz - 0.125]), s([kx, ky + up, kz - 0.15]), s([kx + 0.075, ky - 0.03 + up, kz - 0.125])], [0.008, 0.017, 0.008], { sides: 5, steps: 6 }), old)
      c.add(worm([s([kx * 0.9, ky - 0.12, kz - 0.15]), s([kx * 0.72, 0.5, -0.185]), s([kx * 0.5, 0.26, -0.18])], [0.006, i % 2 ? 0.012 : 0.02, 0.006], { sides: 5, steps: 8 }), old)
    })
  })
  const [mid, top] = [s(thumb[0]), s(thumb[1])]
  if (iron) {
    c.add(worm([s([0.2, 0.18, 0.06]), [(mid[0] + side * 0.2) / 2 + side * 0.03, (mid[1] + 0.18) / 2, (mid[2] + 0.06) / 2], mid, [(mid[0] + top[0]) / 2 + side * 0.035, (mid[1] + top[1]) / 2, (mid[2] + top[2]) / 2], top], [0.16, 0.17, 0.142, 0.13, 0.145, 0.095], { sides: 12, steps: 16 }), end)
    c.add([new T.SphereGeometry(0.097, 10, 8).translate(top[0], top[1], top[2])], end).add([new T.SphereGeometry(0.165, 10, 8).translate(mid[0], mid[1], mid[2])], paint(iron)).add([new T.CylinderGeometry(0.27, 0.27, 0.2, 16).translate(0, -0.1, 0)], paint(iron))
  }
  // its first bone is in the ball of the thumb, by the wrist. The joint between the other two stands out to the side
  const reach = v(top).distanceTo(v(mid))
  const knee = v(mid).lerp(v(top), 0.55).add(v([side * 0.055, 0, -0.02]).multiplyScalar(Math.min(1.6, 0.5 / reach)))
  // the nail of the thumb looks away from what it presses on
  const press: Corner = pose === 'key' ? s([0.8, 0, 0.5]) : pose === 'flat' || pose === 'open' || pose === 'rest' ? s([0.5, 0, -0.8]) : pose === 'pinch' ? s([0.35, -0.75, 0.3]) : [0, 0, 1]
  const [up, out] = [v(top).sub(knee).normalize(), v(press)]
  out.addScaledVector(up, -out.dot(up)).normalize()
  const lies = new T.Matrix4().makeBasis(up.clone().cross(out), up, out).setPosition(v(top).addScaledVector(up, -0.03).addScaledVector(out, 0.086))
  if (!iron) c.add([new T.SphereGeometry(1, 10, 6).scale(0.072, 0.095, 0.026).applyMatrix4(lies)], nail)
  if (!iron) {
    const joint = knee.toArray() as Corner
    const nearly = v(mid).lerp(knee, 0.75).toArray() as Corner
    limbs.push({ root: 0.17, joint: 0.05, bones: [[mid, nearly, 0.142, 0.124], [mid, joint, 0.142, 0.122], [joint, top, 0.124, 0.098]] })
    const palm: Bone[][] = [...KNUCKLES.map(([x, y, z], i): Bone[] => [[s([x * 0.4, 0.04, 0]), s([x, y - 0.06, z]), 0.17, [0.15, 0.155, 0.15, 0.14][i]]]), [[s([0.13, 0.08, 0.05]), mid, 0.165, 0.15]], [[s([-0.12, 0.14, 0.04]), s([-0.24, 0.5, 0.05]), 0.15, 0.14]]]
    // the arm is of the same piece, up into the sleeve
    const back = new T.Matrix4().copy(m).scale(new T.Vector3(size, size, size)).invert()
    const elbow = v(from).applyMatrix4(back)
    const wrist = v([0, -0.04, 0])
    if (bare) palm.push([[[0, 0.04, 0], [0, -0.16, 0], 0.19, 0.17]])
    else {
      // it leaves the hand straight, and bends on its way to the elbow
      const roll = wrist.clone().lerp(elbow, rolled + 0.06)
      const near = v([0, -Math.min(0.45, wrist.distanceTo(roll) * 0.5), 0])
      const bow = new T.QuadraticBezierCurve3(wrist, near, roll).getPoints(12).map((p) => p.toArray() as Corner)
      const thick = (i: number) => 0.185 + 0.095 * T.MathUtils.smoothstep(i / 12, 0.1, 1)
      palm.push(bow.slice(1).map((p, i): Bone => [bow[i], p, thick(i), thick(i + 1)]))
    }
    const all = fleshOf(palm, 0.14, limbs)
    const ends = [...palm.flat(), ...limbs.flatMap((l) => l.bones)].flatMap(([a, b]) => [a, b])
    const [low, high] = [-1, 1].map((k) => [0, 1, 2].map((i) => (k < 0 ? Math.min : Math.max)(...ends.map((p) => p[i])) + k * 0.4) as Corner)
    const one = skinOver(all.at, low, high, 0.02)
    if (tips && tips !== skin) { const [outer, rest] = parted(one, all.outer); c.add([outer], end).add([rest], flesh) } else c.add([one], flesh)
    for (const draw of later) draw()
  }
  c.at = null
  const on = (p: Corner) => v(p).multiplyScalar(size).applyMatrix4(m)
  const [wrist, elbow, back] = [on([0, -0.04, 0]), v(from), v([0, -1, 0]).transformDirection(m)]
  // no wrist bends any farther than that
  const bent = back.angleTo(elbow.clone().sub(wrist)) * 57.3
  if (!bare && bent > 62) console.warn(`a wrist bends by ${Math.round(bent)} degrees (${pose}, at ${wrist.toArray().map((n) => n.toFixed(1))})`)
  if (!bare) {
    const far = wrist.distanceTo(elbow)
    const near = wrist.clone().addScaledVector(back, 0.22 * size)
    const roll = wrist.clone().lerp(elbow, rolled)
    const at = (p: T.Vector3) => p.toArray() as Corner
    if (iron) c.add(worm([at(wrist), at(near), at(roll), at(roll.clone().lerp(elbow, 0.15))], [0.2 * size, 0.2 * size, 0.27 * size, 0.29 * size], { sides: 14, steps: 14 }), flesh)
    c.add(worm([at(roll), at(roll.clone().lerp(elbow, 0.5)), at(elbow)], [0.36 * size, 0.42 * size, 0.5 * size], { sides: 14 }), paint(sleeve))
    c.add(worm([at(roll.clone().lerp(elbow, -0.12 / far)), at(roll.clone().lerp(elbow, Math.min(0.3, (0.3 * size) / far)))], [0.41 * size, 0.41 * size], { sides: 14, steps: 2 }), paint(cuff))
  }
  const g = new T.Group()
  g.userData.wrist = wrist.toArray()
  c.into(g, FLESH)
  g.traverse((o) => { o.castShadow = o.receiveShadow = true })
  scene.add(g)
  return g
}
/** Something soft or round that isn't a hand: rope, cloth, dough. */
export function soft(scene: T.Object3D, make: (c: Lump) => void, at: V = [0, 0, 0], size = 1) {
  const c = new Lump(new T.Color('#ffffff'))
  make(c)
  const g = new T.Group()
  c.into(g, FLESH)
  g.position.set(...at)
  g.scale.setScalar(size)
  g.traverse((o) => { o.castShadow = o.receiveShadow = true })
  scene.add(g)
  return g
}
/** A hand by itself, by its wrist. */
export function hand(scene: T.Object3D, { at, to, palm, ...arm }: Free) {
  const y = v(to).normalize()
  const z = v(palm)
  z.addScaledVector(y, -z.dot(y)).normalize()
  return draw(scene, new T.Matrix4().makeBasis(y.clone().cross(z), y, z).setPosition(...at), arm)
}
/** A hand around something, by the thing. */
export function grab(scene: T.Object3D, { on, along, palm, to, ...arm }: Holding) {
  const { size = 1, side, pose, from } = arm
  if (pose === 'spoon') {
    // turned until the handle lies the way that it lies in the hand
    const frame = (a: T.Vector3, b: T.Vector3) => { a.normalize(); b.addScaledVector(a, -b.dot(a)).normalize(); return new T.Matrix4().makeBasis(a, b, a.clone().cross(b)) }
    const [a, at] = [GRIP.spoon.along, GRIP.spoon.on]
    const m = frame(v(along), v(palm)).multiply(frame(new T.Vector3(a[0] * side, a[1], a[2]), new T.Vector3(0, 0, 1)).transpose())
    m.setPosition(v(on).sub(new T.Vector3(at[0] * side, at[1], at[2]).multiplyScalar(size).applyMatrix4(m)))
    return draw(scene, m, arm)
  }
  const z = v(palm).normalize()
  let y: T.Vector3
  if (pose === 'hold') {
    const x = v(along).normalize()
    z.addScaledVector(x, -z.dot(x)).normalize()
    y = z.clone().cross(x)
    // of the two ways to hold it the one that the arm can reach
    if (y.dot(v(on).sub(v(from))) < 0) y.negate()
  } else { y = v(to ?? along).normalize(); z.addScaledVector(y, -z.dot(y)).normalize() }
  const m = new T.Matrix4().makeBasis(y.clone().cross(z), y, z)
  const g = GRIP[pose].on
  m.setPosition(v(on).sub(new T.Vector3(g[0] * side, g[1], g[2]).multiplyScalar(size).applyMatrix4(m)))
  return draw(scene, m, arm)
}
