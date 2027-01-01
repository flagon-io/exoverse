/** Fireworks, in the look of everything else: fat strokes of flat color that fly apart, and nothing that blurs. All of them are one drawing. */
import * as T from 'three'
import { still } from '@/scene/earth/land'

const [BURSTS, EACH] = [30, 84]
const MOST = BURSTS * EACH
export const COLORS = ['#ffd23e', '#ff6fa0', '#7fe0ff', '#9dff7a', '#ff8a4c', '#c79bff', '#fff6dc']
type Kind = 'ball' | 'ring' | 'willow' | 'two'
type Burst = { at: T.Vector3; ways: Float32Array; colors: [T.Color, T.Color]; age: number; long: number; wide: number; kind: Kind; size: number }
type Rocket = { from: T.Vector3; to: T.Vector3; age: number; takes: number; wide: number; color?: string; size: number }
const one = <V,>(of: readonly V[]) => of[Math.floor(Math.random() * of.length)]

export function buildFireworks(scene: T.Object3D, heard: (what: 'rise' | 'burst', at: T.Vector3) => void) {
  const material = still(new T.MeshBasicMaterial({ color: '#ffffff', fog: false }))
  // a stroke that points along z, thick at the front and gone at the back
  const geometry = new T.CylinderGeometry(0.5, 0.08, 1, 5, 1).rotateX(Math.PI / 2).translate(0, 0, -0.5)
  const all = new T.InstancedMesh(geometry, material, MOST + BURSTS)
  all.frustumCulled = false
  all.count = 0
  all.setColorAt(0, new T.Color())
  scene.add(all)
  let bursts: Burst[] = []
  let rockets: Rocket[] = []
  const [dummy, v, w] = [new T.Object3D(), new T.Vector3(), new T.Vector3()]
  function burst(at: T.Vector3, wide: number, color?: string, size = 1) {
    if (bursts.length >= BURSTS) bursts.shift()
    const kind = one<Kind>(['ball', 'ball', 'ring', 'willow', 'two'])
    const ways = new Float32Array(EACH * 3)
    const tilt = new T.Quaternion().setFromEuler(new T.Euler(Math.random() * 1.6 - 0.8, Math.random() * 6, Math.random() * 1.6 - 0.8))
    for (let i = 0; i < EACH; i++) {
      // spread evenly over a ball, or around a hoop
      const a = i * 2.39996
      const y = 1 - (2 * (i + 0.5)) / EACH
      const r = Math.sqrt(1 - y * y)
      if (kind === 'ring') v.set(Math.cos((i / EACH) * Math.PI * 2), 0, Math.sin((i / EACH) * Math.PI * 2)).applyQuaternion(tilt)
      else v.set(Math.cos(a) * r, y, Math.sin(a) * r)
      const far = kind === 'two' && i % 2 ? 0.5 : kind === 'ball' && i % 3 === 0 ? 0.62 : 0.9 + Math.random() * 0.1
      v.multiplyScalar(far).toArray(ways, i * 3)
    }
    const first = color ?? one(COLORS)
    bursts.push({ at: at.clone(), ways, colors: [new T.Color(first), new T.Color(one(COLORS.filter((c) => c !== first)))], age: 0, long: kind === 'willow' ? 3.8 : 2.6, wide, kind, size })
    heard('burst', at)
  }
  return {
    burst,
    /** Goes up from a spot, and off up there. */
    send(from: T.Vector3, high: number, wide: number, color?: string, size = 1) {
      const to = from.clone().add(v.set((Math.random() - 0.5) * high * 0.24, high, (Math.random() - 0.5) * high * 0.24))
      rockets.push({ from: from.clone(), to, age: 0, takes: 0.7 + high / 420, wide, color, size })
      heard('rise', from)
    },
    get busy() { return bursts.length + rockets.length > 0 },
    tick(seconds: number) {
      let n = 0
      const put = (color: T.Color) => { dummy.updateMatrix(); all.setMatrixAt(n, dummy.matrix); all.setColorAt(n++, color) }
      for (const r of rockets) {
        r.age += seconds
        const k = Math.min(1, r.age / r.takes)
        const at = (t: number, out: T.Vector3) => out.lerpVectors(r.from, r.to, 1 - (1 - t) ** 1.7)
        at(k, v); at(Math.max(0, k - 0.05), w)
        if (n >= MOST) continue
        dummy.position.copy(v)
        dummy.lookAt(w.lerp(v, 2))
        dummy.scale.set(1.6 * r.size, 1.6 * r.size, 15 * r.size)
        put(SPARK)
      }
      for (const r of rockets.filter((o) => o.age >= o.takes)) burst(r.to, r.wide, r.color, r.size)
      rockets = rockets.filter((o) => o.age < o.takes)
      for (const b of bursts) {
        b.age += seconds
        const k = b.age / b.long
        const out = 1 - Math.exp(-2.6 * b.age)
        const speed = Math.exp(-2.6 * b.age)
        const fall = (b.kind === 'willow' ? 15 : 7) * b.age * b.age * (b.wide / 90)
        // it is thickest as it opens, and thins away
        const thick = b.wide * 0.034 * Math.max(0, 1 - k ** 3)
        for (let i = 0; i < EACH && n < MOST; i++) {
          v.fromArray(b.ways, i * 3)
          dummy.position.copy(b.at).addScaledVector(v, b.wide * out)
          dummy.position.y -= fall
          w.copy(v).multiplyScalar(speed * 3.2 * b.wide)
          w.y -= (2 * fall) / Math.max(0.05, b.age)
          dummy.lookAt(v.copy(dummy.position).add(w))
          const long = Math.max(thick * 1.6, Math.min(b.wide * 0.55, w.length() * (b.kind === 'willow' ? 0.5 : 0.24)) * (1 - k * 0.6))
          dummy.scale.set(thick, thick, long)
          put(b.colors[b.kind === 'two' ? i % 2 : +(k > 0.45)])
        }
      }
      bursts = bursts.filter((b) => b.age < b.long)
      all.count = n
      all.visible = n > 0
      if (!n) return
      all.instanceMatrix.needsUpdate = true
      all.instanceColor!.needsUpdate = true
    },
    shift([x, z]: readonly [number, number]) {
      for (const b of bursts) b.at.x -= x, b.at.z -= z
      for (const r of rockets) for (const p of [r.from, r.to]) p.x -= x, p.z -= z
    },
    dispose() { all.removeFromParent(); all.dispose(); geometry.dispose(); material.dispose() },
  }
}
const SPARK = new T.Color('#fff1b8')
export type Fireworks = ReturnType<typeof buildFireworks>
