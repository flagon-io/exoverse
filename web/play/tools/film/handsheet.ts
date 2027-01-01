/** All that a hand can do, from both sides and with something in it: what to look at after changing hands.ts. Not for any page. */
import { Group } from 'three'
import { grab, hand, type Dressed, type Pose } from './hands'
import { build, lens, type Panel, stage } from './scarf'
import type { V } from './studio'

const HERS: Dressed = ['#d9a878', '#4f9a86', '#7fc0ac']
export const SHEET: Record<string, Panel> = {
  hands: { size: [2000, 1000], share: 1, make: () => {
    const { scene } = stage({ sky: ['#ffe9bd', '#ffe9bd'], sun: '#fff0cc', way: [-0.55, 0.85, 0.75], power: 0.8, over: '#fffaf0', under: '#d8a878', much: 0.86, shade: 22 })
    build(scene, (m) => m.box(0, -20, -3, 90, 60, 1, '#ffd98f', true))
    const who = (['flat', 'open', 'rest', 'point', 'fist', 'hold', 'pinch', 'key', 'card'] as Pose[]).flatMap((pose, i) => [1, -1].flatMap((look) => {
      const at: V = [-9.6 + i * 2.4, look > 0 ? 1.4 : -1.6, 0]
      const all = [hand(scene, { pose, at, to: [0, 1, 0], palm: [look * 0.35, 0, look], side: 1, from: [at[0], at[1] - 1.5, 0], colors: HERS, rolled: 0.5 })]
      if (pose === 'hold' || pose === 'pinch' || pose === 'key' || pose === 'card') {
        all.pop()!.removeFromParent()
        const along: V = pose === 'hold' ? [1, 0.1, 0.2] : pose === 'pinch' ? [1, 0.5, 0] : pose === 'card' ? [-1, 0.6, 0] : [0.1, 1, 0.1]
        all.push(grab(scene, { pose, on: at, along, to: [0, 1, 0], palm: [look * 0.35, 0, look], side: 1, from: [at[0], at[1] - 2.4, 0], colors: HERS, rolled: 0.5 }))
        const [x, y, z] = at
        all.push(build(scene, (m) => m.bar([x - along[0] * 0.8, y - along[1] * (pose === 'key' ? 0.3 : 0.8), z - along[2] * 0.8], [x + along[0], y + along[1], z + along[2]], pose === 'hold' ? 0.22 : 0.12, '#4f7fd0')))
      }
      return all
    }))
    return { scene, camera: lens(30, [0, 0.4, 20], [0, 0.4, 0]), reach: 100, who, tick: () => {} }
  } },
  // a knife, as one holds it over a loaf: from above behind the hand, as one sees one's own, then from the left, the right and the front
  knife: { size: [2000, 1000], share: 1, make: () => {
    const { scene } = stage({ sky: ['#ffe9bd', '#ffe9bd'], sun: '#fff0cc', way: [-0.55, 0.85, 0.75], power: 0.8, over: '#fffaf0', under: '#d8a878', much: 0.86, shade: 22 })
    build(scene, (m) => m.box(0, -20, -8, 90, 60, 1, '#ffd98f', true))
    const who = [[0.85, 0], [0.1, 1.45], [0.1, -1.45], [0.3, 3.1]].map(([down, around], i) => {
      const [out, own] = [new Group(), new Group()]
      out.position.set(-7.2 + i * 4.8, 0, 0); out.rotation.x = down; own.rotation.y = around; out.add(own); scene.add(out)
      build(own, (m) => m.box(0, -0.31, -2.6, 0.12, 0.62, 3.4, '#e4ecf2', true).box(0, -0.25, 0, 0.32, 0.5, 1.8, '#7a5238', true))
      grab(own, { pose: 'knife', on: [0, 0, 0.05], along: [0, 0, -1], to: [-0.26, -0.71, -0.65], palm: [-0.94, 0.34, 0], side: 1, from: [3.6, 1.9, 4.4], size: 1.15, colors: HERS })
      return out
    })
    return { scene, camera: lens(30, [0, 0.4, 20], [0, 0, 0]), reach: 100, who, tick: () => {} }
  } },
}
