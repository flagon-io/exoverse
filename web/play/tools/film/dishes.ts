/** The dirty dishes, to judge them by. In the page of the film studio: `const d = await import('/dishes.ts'); await d.sheet()`. */
import * as T from 'three'
import { WARE } from '@/scene/things/yardware'
import { metal } from '@/scene/things/guns/kit'
import { pen } from '@/engine/paint/solid'
import { shots } from './goods'

export const sheet = (names = ['dish0', 'dish1', 'dish2']) => shots(names.flatMap((name) => [0.4, 2.2].map((turn) => ({
  name, high: 0.75, turn, look: 0.15,
  make: () => { const root = metal(WARE[name]!, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }), pen(0.9)); root.scale.setScalar(1); return { root, tick() {} } },
}))), [0], { size: [440, 360], columns: 3 })
