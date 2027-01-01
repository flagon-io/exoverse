/** Rain and snow, in strokes of ink around whoever is out in it. */
import * as T from 'three'
import { mix, WORLD, type Theme } from '@/engine/paint/solid'

export type Kind = 'clear' | 'cloudy' | 'fog' | 'rain' | 'snow'
const falls = (k: Kind) => k === 'rain' || k === 'snow'
const COUNT = 1700
const BOX = 70 // feet around the eyes
const HIGH = 46

export function startWeather(scene: T.Object3D, theme: Theme) {
  const p = WORLD[theme]
  const base = new Float32Array(COUNT * 4).map(() => Math.random())
  const points = new T.BufferAttribute(new Float32Array(COUNT * 6), 3)
  const material = new T.LineBasicMaterial({ color: mix(new T.Color(p.sky), new T.Color('#ffffff'), theme === 'dark' ? 0.4 : 0.55), depthWrite: false })
  const lines = new T.LineSegments(new T.BufferGeometry().setAttribute('position', points), material)
  lines.frustumCulled = false
  lines.visible = false
  scene.add(lines)
  let time = 0
  let lying = 0 // how much snow is on the ground
  let amount = 0
  let now: Kind = 'clear'
  return {
    lying: () => lying,
    /** hard: from 0 to 1. wind: feet a second. */
    tick(kind: Kind, at: T.Vector3, sheltered: (x: number, z: number) => boolean, seconds: number, hard = 0.8, wind = 7) {
      time += seconds
      if (amount < 0.02) now = kind
      amount += ((kind === now && falls(now) ? hard : 0) - amount) * (1 - Math.exp(-0.7 * seconds))
      lying = Math.max(0, Math.min(1, lying + (kind === 'snow' ? 0.03 : -0.05) * seconds))
      lines.visible = amount > 0.02
      if (!lines.visible) return
      const snow = now === 'snow'
      const [fall, slant] = snow ? [5.5, 0.5 + wind * 0.5] : [58, wind]
      const n = Math.floor(COUNT * amount)
      lines.geometry.setDrawRange(0, n * 2)
      const wrap = (v: number, size: number) => ((v % size) + size) % size
      for (let i = 0; i < n; i++) {
        const [a, b, c, k] = [base[i * 4], base[i * 4 + 1], base[i * 4 + 2], base[i * 4 + 3]]
        // each stays where it is in the world while one walks through
        const x = at.x + wrap(a * BOX * 2 + time * slant * (0.6 + k) + (snow ? Math.sin(time * 1.3 + i) * 1.4 : 0) - at.x, BOX * 2) - BOX
        const z = at.z + wrap(c * BOX * 2 - at.z, BOX * 2) - BOX
        const y = wrap(b * HIGH - time * fall * (0.75 + k * 0.5), HIGH) + Math.max(0, at.y - 18)
        const long = sheltered(x, z) ? 0 : snow ? 0.11 : 1.7
        points.setXYZ(i * 2, x, y, z)
        points.setXYZ(i * 2 + 1, x + (snow ? long : -slant * 0.03), y + long, z + (snow ? long * 0.4 : 0))
        if (!long) points.setXYZ(i * 2 + 1, x, y, z)
      }
      points.needsUpdate = true
    },
    dispose() {
      lines.removeFromParent()
      lines.geometry.dispose()
      material.dispose()
    },
  }
}
