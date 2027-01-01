/** What moves and glows on a gun: the fluid in its tank, the door it holds open by a hair, and the little screen. */
import * as T from 'three'
import type { Dial, Pour } from '@/game/dial'
import { still } from '@/scene/earth/land'

const PASS = 'varying vec2 at; varying vec3 where; void main() { at = uv * 2.0 - 1.0; where = position;\n#include <begin_vertex>\n#include <project_vertex>\n}'
const HEAD = 'uniform float time, full, slosh, charge, open; uniform vec3 tint, up; uniform vec2 size; varying vec2 at; varying vec3 where; float hash(float n) { return fract(sin(n * 91.345) * 47453.5453); }'
/** It lies level however the gun is held, and looks different from above. */
const JUICE = /* glsl */ `${HEAD}
  void main() {
    float reach = size.x + size.y * abs(up.z);
    float h = dot(where, up) / reach, wave = sin(where.z * 26.0 + time * 3.1) * (0.03 + slosh * 0.2) + sin(where.z * 47.0 - time * 4.7 + where.x * 30.0) * (0.015 + slosh * 0.08);
    float top = full * 2.0 - 1.0 + wave;
    if (full < 0.005 || h > top) discard;
    vec3 pale = mix(tint, vec3(1.0), 0.62), c;
    if (!gl_FrontFacing) c = mix(tint, vec3(1.0), 0.34);
    else {
      float way = sin(where.z * 30.0 - time * (1.2 + charge * 14.0) + sin(h * 5.0 + time * 1.3) * 1.5), w = fwidth(way) + 0.01;
      c = mix(tint * 0.62, tint, smoothstep(-0.4 - w, -0.4 + w, way));
      for (int i = 0; i < 7; i++) {
        float n = float(i), b = fract(hash(n) + time * (0.12 + 0.2 * hash(n + 9.0) + charge));
        vec2 p = vec2(where.z - (hash(n + 4.0) * 2.0 - 1.0) * size.y, (h - mix(-0.9, top, b)) * size.x);
        if (length(p) < 0.006 + 0.008 * hash(n + 2.0)) c = pale;
      }
      if (h > top - 0.1) c = pale;
    }
    gl_FragColor = vec4(mix(c, vec3(1.0), charge * 0.45), 1.0);
  }`
/** The door in its mouth: a slit as long as nothing happens, and as wide as it gets just before it shoots. */
const DOOR = /* glsl */ `${HEAD}
  void main() {
    float r = length(at) * (1.0 + 0.05 * sin(atan(at.y, at.x) * 5.0 + time * 9.0) * open);
    if (r > 1.0) discard;
    float way = sin(atan(at.y, at.x) * 3.0 + log(max(r, 0.03)) * 5.0 + time * 8.0), w = fwidth(way) + 0.01;
    vec3 c = mix(mix(tint, vec3(1.0), 0.75), mix(tint * 0.7, mix(tint, vec3(1.0), 0.4), smoothstep(-w, w, way)), smoothstep(0.1, 0.35, open));
    if (r < 0.2 + 0.25 * charge) c = vec3(1.0);
    if (r > 0.86) c = mix(tint, vec3(1.0), 0.7);
    gl_FragColor = vec4(c, 1.0);
  }`
export function juices() {
  const uniforms = { time: { value: 0 }, full: { value: 0 }, slosh: { value: 0 }, charge: { value: 0 }, open: { value: 0 }, tint: { value: new T.Color('#5fe6c0') }, up: { value: new T.Vector3(0, 1, 0) }, size: { value: new T.Vector2(0.08, 0.15) } }
  const goo = (fragmentShader: string) => still(new T.ShaderMaterial({ uniforms, vertexShader: PASS, fragmentShader, side: T.DoubleSide }))
  const all = {
    juice: goo(JUICE), door: goo(DOOR),
    /** Whatever is lit in the color of the fluid, and what is so hot that it is white. */
    lit: still(new T.MeshBasicMaterial({ color: '#5fe6c0' })), hot: still(new T.MeshBasicMaterial({ color: '#ffffff' })),
    /** Around that, in its color. */
    rim: still(new T.MeshBasicMaterial({ color: '#5fe6c0', side: T.BackSide })),
    glass: still(new T.MeshBasicMaterial({ color: '#dff4ff', transparent: true, opacity: 0.17, depthWrite: false })),
    shine: still(new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.72, depthWrite: false, side: T.DoubleSide })),
    /** Lamps that have a color of their own, whatever is in the tank. */
    lamp: still(new T.MeshBasicMaterial({ vertexColors: true })),
    lens: still(new T.MeshBasicMaterial({ color: '#ffd873', transparent: true, opacity: 0.3, depthWrite: false, side: T.DoubleSide })),
  }
  return { uniforms, ...all, dispose() { for (const m of Object.values(all)) m.dispose() } }
}
export type Juices = ReturnType<typeof juices>

/** The little screen at the back: where the next door goes, and what it is made of. */
export function screen() {
  const canvas = document.createElement('canvas')
  ;[canvas.width, canvas.height] = [384, 224]
  const p = canvas.getContext('2d')!
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  const material = still(new T.MeshBasicMaterial({ map }))
  const face = getComputedStyle(document.body).getPropertyValue('--display').trim() || 'system-ui, sans-serif'
  return {
    material,
    draw(d: Pick<Dial, 'name'>, pour: Pour | null) {
      const color = pour?.color ?? '#ff6b57'
      p.fillStyle = '#12142a'
      p.fillRect(0, 0, 384, 224)
      p.fillStyle = color
      p.fillRect(0, 0, 384, 12)
      p.textBaseline = 'alphabetic'
      // as large as fits, on two lines if it has to be
      const words = d.name.toUpperCase().split(' ')
      let size = 74
      let rows = [words.join(' ')]
      const fit = (w: number) => { p.font = `700 ${size}px ${face}`; return rows.every((t) => p.measureText(t).width <= w) }
      while (size > 44 && !fit(348)) size -= 4
      if (!fit(348) && words.length > 1) {
        // cut where both halves are about as long
        const cuts = words.slice(1).map((_, i) => [words.slice(0, i + 1).join(' '), words.slice(i + 1).join(' ')])
        rows = cuts.reduce((a, b) => (Math.max(...b.map((t) => t.length)) < Math.max(...a.map((t) => t.length)) ? b : a))
        size = 62
      }
      while (size > 24 && !fit(348)) size -= 3
      p.fillStyle = '#ffffff'
      rows.forEach((t, i) => p.fillText(t, 18, (rows.length > 1 ? 66 : 92) + i * (size + 2)))
      p.fillStyle = color
      p.font = `700 40px ${face}`
      p.fillText(!pour ? 'EMPTY' : pour.puddle ? 'PUDDLE' : pour.fluid ? pour.fluid.toUpperCase() : 'WAY HOME', 18, 196)
      p.textAlign = 'right'
      p.font = `700 56px ${face}`
      if (!pour || (pour.fluid && pour.fluid !== 'blue')) p.fillText(String(pour?.left ?? 0), 366, 200)
      else p.fillText('∞', 366, 198)
      p.textAlign = 'left'
      map.needsUpdate = true
    },
    dispose() { map.dispose(); material.dispose() },
  }
}
