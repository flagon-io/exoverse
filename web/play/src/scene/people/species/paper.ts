import * as T from 'three'
import { INK, paint, type Species, stroke, step } from './kit'

type P = [number, number, number]
/** A memo that was folded once too often, and then said something. */
export const paper: Species = {
  name: 'Foldwin', high: 5.8, wide: 1.9, skins: ['#f7f3e6', '#ffe79a', '#f8c4d4', '#c4e4f4'],
  make(b) {
    const sheet = (...all: P[]) => { const pts = all.slice(2).flatMap((p, i) => [all[0], all[i + 1], p]); const g = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute([...pts, ...pts.toReversed()].flat(), 3)); g.computeVertexNormals(); return g }
    b.part([0, 0, 0], (c) => {
      const fold = (color: typeof b.skin, ...p: P[]) => c.add(sheet(...p), color).ink([...p, p[0]])
      for (const k of [-1, 1]) {
        // from the neck down to a skirt, folded along the middle
        fold(k > 0 ? b.skin : b.dark, [0, 3.7, -0.9], [k * 1.15, 2.2, 0.1], [k * 0.8, 0.95, 0.0], [0, 0.85, -0.5])
        fold(b.light, [0, 3.7, -0.9], [k * 1.15, 2.2, 0.1], [0, 3.0, 0.9])
        fold(b.dark, [0, 3.0, 0.9], [k * 1.15, 2.2, 0.1], [k * 0.8, 0.95, 0.0], [0, 1.0, 0.7])
      }
      for (const y of [1.5, 1.8, 2.1, 2.4]) c.ink([[0.12, y, -0.62 - (y - 0.85) * 0.12], [0.55, y + 0.05, -0.4 - (y - 0.85) * 0.03]])
      c.add(stroke([[-0.55, 1.4], [-0.3, 1.62], [-0.34, 1.3], [-0.14, 1.5]], 0.07, -0.72, 0.1), paint('#d5402f'))
    })
    const wings = [-1, 1].map((k) => b.part([k * 0.7, 2.75, 0.1], (c) => { const w: P[] = [[0, 0.3, 0], [k * 1.5, 0.75, 0.3], [k * 1.2, -0.5, 0.1], [0, -0.4, 0]]; c.add(sheet(...w), k > 0 ? b.light : b.skin).ink([...w, w[0]], [[0, 0, 0], [k * 1.3, 0.2, 0.2]]) }))
    const head = b.part([0, 3.6, -0.5], (c) => {
      const fold = (color: typeof b.skin, ...p: P[]) => c.add(sheet(...p), color).ink([...p, p[0]])
      fold(b.skin, [-0.95, 1.5, -0.3], [0.95, 1.5, -0.3], [0.7, 0.2, -0.35], [0, -0.1, -0.4], [-0.7, 0.2, -0.35])
      for (const k of [-1, 1]) { fold(b.dark, [k * 0.95, 1.5, -0.3], [k * 0.7, 0.2, -0.35], [0, 0.5, 0.8]); fold(k > 0 ? b.light : b.dark, [k * 0.95, 1.5, -0.3], [k * 0.72, 2.15, 0.1], [k * 0.2, 1.5, -0.3]) }
      fold(b.light, [-0.95, 1.5, -0.3], [0.95, 1.5, -0.3], [0, 0.5, 0.8])
      // drawn on, by whoever was bored
      const line = (p: [number, number][], w = 0.09) => c.add(stroke(p, w, -0.42, 0.06), INK)
      const eye = b.one([0, 1, 2])
      for (const k of [-1, 1]) { if (eye === 0) line([[k * 0.56, 0.96], [k * 0.36, 1.2], [k * 0.16, 0.96]]); else if (eye === 1) { line([[k * 0.18, 0.84], [k * 0.54, 1.2]]); line([[k * 0.54, 0.84], [k * 0.18, 1.2]]) } else line([[k * 0.18, 1.0], [k * 0.36, 1.03], [k * 0.56, 1.0]], 0.13) }
      c.mouth([0.04, 0.5, -0.41], 0.6, 0.06)
    })
    const legs = [-0.4, 0.4].map((x) => b.part([x, 1.1, 0], (c) => { const [shin, foot]: P[][] = [[[-0.16, 0, 0], [0.05, -1.05, 0], [0.16, 0, 0]], [[0.05, -1.05, 0.1], [0.3, -1.06, -0.55], [-0.2, -1.06, -0.55]]]; c.add(sheet(...shin), b.dark).ink(shin).sole([0.05, -1.05, 0], (c) => c.add(sheet(...foot), b.light).ink([...foot, foot[0]])) }, b.ground))
    return (m) => {
      step(legs, m)
      wings.forEach((w, i) => (w.rotation.z = (i ? 1 : -1) * (Math.sin(m.time * 1.4) * 0.12 + m.going * Math.sin(m.phase * 2) * 0.5 + m.say * Math.sin(m.time * 8) * 0.3)))
      b.body.position.y = m.ride + m.rise * 0.1
      b.body.rotation.z = Math.sin(m.time * 1.2) * 0.04
      head.rotation.set(Math.sin(m.time * 0.8) * 0.06, Math.sin(m.time * 0.6) * 0.3, Math.sin(m.time * 1.0) * 0.1)
    }
  },
}
