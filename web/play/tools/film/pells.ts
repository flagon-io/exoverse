/**
 * The Pells, the second people there were: small, round, violet and always on their way with a bowl. docs/comics/README.md: nobody ever gets to see a whole one.
 * There is something in front of the lower half of the face, or one sees them from behind. The front is at +z, and one is about five feet high here.
 */
import * as T from 'three'
import { worm } from '@/engine/paint/clay'
import { paint } from '@/scene/people/species/kit'
import { soft } from './hands'
import { blob } from './scenic'
import type { V } from './studio'

const [INK, CREAM] = ['#1d1836', '#fff6e0']
export type Pell = { dress: string; apron?: string; skin?: string; hair?: string; /** What is in front of the face. */ holds?: 'bowl' | 'bread' | 'ladle' | 'nothing'; look?: [number, number]; tip?: number }
export function pell(g: T.Object3D, { dress, apron = CREAM, skin = '#a585dc', hair = '#5a3f8a', holds = 'nothing', look = [0, 0.1], tip = 0 }: Pell) {
  soft(g, (c) => {
    // boots a good deal too large, since one walks a lot
    for (const s of [-1, 1]) c.add([blob(s * 0.62, 0.34, 0.25, 0.6, 0.72, 1.35)], paint('#7a4636')).add([new T.CylinderGeometry(0.42, 0.46, 0.7, 18).translate(s * 0.6, 0.75, 0)], paint('#93583f')).add([new T.TorusGeometry(0.43, 0.1, 8, 20).rotateX(Math.PI / 2).translate(s * 0.6, 1.1, 0)], paint(CREAM))
    // a body like an egg, in a dress, and most of the rest is head
    c.add([new T.LatheGeometry([[0, 0.8], [1.32, 0.86], [1.4, 1.1], [1.2, 1.9], [0.78, 2.6], [0, 2.75]].map(([a, b]) => new T.Vector2(a, b)), 34)], paint(dress))
    c.add([new T.LatheGeometry([[1.36, 0.95], [1.46, 1.12], [1.26, 1.92], [0.86, 2.55]].map(([a, b]) => new T.Vector2(a, b)), 26, -1.05, 2.1)], paint(apron))
    // the bow at the back
    c.add([blob(0, 1.95, -1.22, 0.2)], paint(apron))
    for (const s of [-1, 1]) c.add([new T.SphereGeometry(0.42, 16, 12).scale(1, 0.68, 0.42).rotateZ(s * 0.5).translate(s * 0.44, 2.05, -1.26)], paint(apron)).add(worm([[s * 0.08, 1.9, -1.26], [s * 0.3, 1.5, -1.42], [s * 0.34, 1.12, -1.5]], [0.1, 0.15, 0.13], { sides: 8, steps: 8 }), paint(apron))
    c.add([blob(0, 3.75, 0, 1.62, 0.88, 0.9)], paint(skin))
    // hair, in a bun that has a spoon in it
    c.add([new T.SphereGeometry(1.7, 34, 16, 0, Math.PI * 2, 0, 1.42).scale(1, 0.93, 0.95).rotateX(-0.52).translate(0, 3.8, -0.06)], paint(hair)).add([blob(0, 5.55, -0.3, 0.66, 0.9)], paint(hair))
    c.add(worm([[-1.15, 5.95, -0.2], [0.2, 5.6, -0.25], [1.1, 5.35, -0.2]], [0.08, 0.08, 0.08], { sides: 8, steps: 6 }), paint('#d8a060')).add([new T.SphereGeometry(0.3, 16, 12).scale(1.25, 0.8, 0.5).rotateZ(-0.3).translate(-1.35, 6.02, -0.2)], paint('#d8a060'))
    for (const s of [-1, 1]) {
      // small round ears
      c.add([blob(s * 1.6, 3.72, -0.1, 0.4, 1, 0.55)], paint(skin)).add([blob(s * 1.68, 3.72, 0.1, 0.24, 1, 0.4)], paint('#f0a0c8'))
      // large dark eyes with a good deal of light in them
      const e: V = [s * 0.62, 3.92, 1.22]
      c.add([blob(...e, 0.47, 1.18, 0.5)], paint(INK))
      const [x, y] = [e[0] + look[0] * 0.12, e[1] + look[1] * 0.12]
      c.add([blob(x - 0.12, y + 0.22, 1.44, 0.17, 1.1, 0.5), blob(x + 0.15, y - 0.2, 1.44, 0.09, 1, 0.5)], paint('#ffffff'))
      c.add(worm([[s * 0.36, 4.68, 1.2], [s * 0.66, 4.8, 1.14], [s * 0.94, 4.66, 1.04]], [0.05, 0.08, 0.05], { sides: 7, steps: 8 }), paint(hair))
      c.add([blob(s * 1.14, 3.42, 1.02, 0.34, 0.66, 0.4)], paint('#f08cc0'))
    }
    // the arms, and whatever is in the way
    const [hx, hy, hz] = holds === 'bowl' ? [1.42, 2.72, 1.75] : holds === 'bread' ? [0.95, 2.72, 1.75] : holds === 'ladle' ? [0.4, 2.62, 1.72] : [0.62, 2.0, 1.45]
    for (const s of [-1, 1]) c.add(worm([[s * 0.8, 2.4, 0.1], [s * 1.55, 2.05, 0.75], [s * hx, hy - 0.12, hz - 0.1]], [0.36, 0.34, 0.27], { sides: 14, steps: 12 }), paint(dress)).add([blob(s * hx, hy, hz, 0.36, 0.95)], paint(skin))
    if (holds === 'bowl') {
      const at = (o: T.BufferGeometry) => o.rotateZ(tip).translate(0, 2.05, 2.0)
      c.add([at(new T.LatheGeometry([[0.01, 0], [0.7, 0], [1.15, 0.3], [1.5, 0.95], [1.56, 1.22], [1.4, 1.22], [1.34, 1.02]].map(([a, b]) => new T.Vector2(a, b)), 38))], paint('#fffaf0')).add([at(new T.TorusGeometry(1.44, 0.09, 8, 38).rotateX(Math.PI / 2).translate(0, 0.86, 0))], paint('#e8604f')).add([at(new T.CylinderGeometry(1.38, 1.34, 0.1, 34).translate(0, 1.08, 0))], paint('#f0a03c'))
    }
    if (holds === 'bread') { c.add([new T.SphereGeometry(0.62, 24, 16).scale(2.1, 0.95, 1).rotateZ(tip).translate(0, 2.86, 1.98)], paint('#d8934a')); for (const i of [-1, 0, 1]) c.add([new T.SphereGeometry(0.2, 12, 8).scale(0.7, 1.7, 0.5).rotateZ(-0.5 + tip).translate(i * 0.62, 3.02 + i * tip * 0.6, 2.5 - Math.abs(i) * 0.08)], paint('#f8d490')) }
    if (holds === 'ladle') c.add(worm([[0.3, 1.5, 1.9], [0.1, 2.6, 1.9], [0, 3.0, 1.95]], [0.11, 0.11, 0.11], { sides: 9, steps: 8 }), paint('#8a94b0')).add([blob(0, 3.12, 1.85, 0.72, 0.72, 0.7)], paint('#aab4d0'))
  })
}
