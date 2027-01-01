/**
 * What a rocket leaves behind: a flame that is longer than itself, a cloud that rolls out over the pad, and a rope of smoke up to where it is.
 * Whole puffs in clean colors, a few hundred of them, drawn all at once.
 */
import * as T from 'three'
import { still } from '@/scene/earth/land'

const { cos, sin, PI, max, min, exp } = Math
const ease = (k: number) => { const v = max(0, min(1, k)); return v * v * (3 - 2 * v) }
const roll = (n: number) => { const v = sin(n * 127.1 + 3.7) * 43758.5453; return v - Math.floor(v) }
const [HOT, WARM, WHITE, GRAY] = ['#ffb347', '#ffe2b0', '#fffdf6', '#d3d3df'].map((c) => new T.Color(c))
export type Plume = ReturnType<typeof buildPlume>
/**
 * path: where the engines are that many seconds after they were lit, in the frame of the group, in feet. r: how thick the rocket is. foot: how high
 * the pad is. until: when all of it is gone. rope: whether it leaves a trail up into the sky.
 */
export function buildPlume(o: { path: (t: number) => [x: number, y: number]; r: number; foot: number; until: number; rope?: boolean; /** Which way no cloud rolls, so that somebody there sees something: an angle, from the right around over the front. */ clear?: number }) {
  const root = new T.Group()
  const [G, N] = [110, o.rope === false ? 0 : 150]
  const g = new T.IcosahedronGeometry(1, 2)
  // two tones, by where the light is: what is under a cloud is a shade of its own
  const paint = still(new T.MeshBasicMaterial({ fog: false }))
  paint.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 side;').replace('#include <begin_vertex>', '#include <begin_vertex>\nside = normalize(mat3(instanceMatrix) * position);')
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 side;').replace('#include <opaque_fragment>', 'float k = dot(normalize(side), normalize(vec3(0.35, 0.85, 0.4)));\nfloat w = fwidth(k) + 0.01;\noutgoingLight *= mix(vec3(0.7, 0.7, 0.84), vec3(1.0), smoothstep(-0.12 - w, -0.12 + w, k));\n#include <opaque_fragment>')
  }
  paint.customProgramCacheKey = () => 'plume'
  const puffs = new T.InstancedMesh(g, paint, G + N)
  puffs.frustumCulled = false
  puffs.setColorAt(0, WHITE)
  root.add(puffs)
  // each piece of the rope is let go of at some height, further and further apart
  const left: { t: number; x: number; y: number }[] = []
  for (let t = 3, next = o.foot + 30; left.length < N && t < o.until; t += 0.05) { const [x, y] = o.path(t); if (y >= next) { left.push({ t, x, y }); next = y + 34 + (y - o.foot) * 0.032 } }
  const cone = (r: number, long: number, c: string) => { const m = new T.Mesh(new T.ConeGeometry(r, long, 18, 1, true).rotateX(PI).translate(0, -long / 2, 0), still(new T.MeshBasicMaterial({ color: c, side: T.DoubleSide, fog: false }))); m.frustumCulled = false; root.add(m); return m }
  const flames = [cone(o.r * 1.15, 1, '#ff8a2f'), cone(o.r * 0.85, 1, '#ffd35a'), cone(o.r * 0.5, 1, '#fffbe6')]
  const [m, p, q, s, c] = [new T.Matrix4(), new T.Vector3(), new T.Quaternion(), new T.Vector3(), new T.Color()]
  root.visible = false
  return {
    root, paint,
    /** t: seconds since they were lit, or less than nothing. lean: how far the rocket is from straight up. power: how hard it pushes, from 0 to 1. top: how high the engines are, if somebody knows better. */
    tick(t: number, lean = 0, power = 1, top?: number) {
      root.visible = t > 0 && t < o.until
      if (!root.visible) return
      const fade = 1 - ease((t - o.until * 0.72) / (o.until * 0.28))
      const [x, y] = o.path(t)
      const lit = min(1, t / 1.4) * power
      flames.forEach((f, i) => {
        const long = o.r * [11, 8, 5][i] * lit * (1 + 0.07 * sin(t * (41 + i * 13)) + 0.05 * sin(t * 67))
        f.visible = lit > 0.02
        f.position.set(x, top ?? y, 0); f.rotation.z = lean
        f.scale.set(0.5 + 0.5 * lit, max(0.01, long), 0.5 + 0.5 * lit)
      })
      for (let i = 0; i < G; i++) {
        const age = t - 0.3 - (i / G) * 9
        if (age <= 0) { puffs.setMatrixAt(i, m.makeScale(0, 0, 0)); continue }
        // mostly along the trench, and all around as well
        const a = (i % 3 ? (i % 2 ? 0 : PI) + (roll(i) - 0.5) * 1.1 : roll(i) * PI * 2)
        if (o.clear !== undefined && Math.abs(Math.atan2(sin(a - o.clear), cos(a - o.clear))) < 0.95) { puffs.setMatrixAt(i, m.makeScale(0, 0, 0)); continue }
        const far = o.r + (70 + 260 * roll(i + 50) * (i % 3 ? 1.25 : 0.7)) * (1 - exp(-age * 0.42))
        const size = (10 + 40 * roll(i + 90)) * (1 - exp(-age * 0.55)) * (1 + age * 0.012) * fade
        m.compose(p.set(cos(a) * far, max(0, o.foot - far * 0.12) + size * (0.35 + 0.5 * roll(i + 7)) + age * 1.6, sin(a) * far), q.setFromAxisAngle(s.set(0, 1, 0), i), s.set(size * 1.15, size * 0.9, size * 1.1))
        puffs.setMatrixAt(i, m)
        puffs.setColorAt(i, c.copy(HOT).lerp(WARM, ease(age / 1.2)).lerp(WHITE, ease((age - 0.8) / 2.2)).lerp(GRAY, ease((age - 14) / 30)))
      }
      for (let i = 0; i < N; i++) {
        const l = left[i]
        const age = l ? t - l.t : 0
        if (!l || age <= 0) { puffs.setMatrixAt(G + i, m.makeScale(0, 0, 0)); continue }
        const wide = 1 + (l.y - o.foot) * 0.0004
        const size = o.r * (0.9 + 2.6 * (1 - exp(-age * 0.35)) + age * 0.05) * wide * (0.8 + 0.4 * roll(i + 300)) * fade
        const drift = age * (1 + l.y * 0.0006)
        m.compose(p.set(l.x + (roll(i) - 0.5) * size * 0.7 + drift * 1.4, l.y - o.r * 2.2 - 16 * (1 - exp(-age)), (roll(i + 20) - 0.5) * size * 0.7 + drift * 0.7), q.setFromAxisAngle(s.set(0, 1, 0), i * 2.4), s.set(size, size * 1.15, size))
        puffs.setMatrixAt(G + i, m)
        puffs.setColorAt(G + i, c.copy(HOT).lerp(WARM, ease(age / 0.5)).lerp(WHITE, ease((age - 0.3) / 1)).lerp(GRAY, ease((age - 16) / 40)))
      }
      puffs.instanceMatrix.needsUpdate = true
      puffs.instanceColor!.needsUpdate = true
    },
    /** By day it is white, and in the dark only what is on fire is. */
    light(day: number) { paint.color.setRGB(0.34 + 0.66 * day, 0.36 + 0.64 * day, 0.5 + 0.5 * day) },
    dispose() { g.dispose(); paint.dispose(); puffs.dispose(); for (const f of flames) { f.geometry.dispose(); f.material.dispose() } root.removeFromParent() },
  }
}
