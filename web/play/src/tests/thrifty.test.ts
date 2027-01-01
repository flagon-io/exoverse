import * as T from 'three'
import { describe, expect, it } from 'vitest'
import { NINE } from '@/game/places/assembly/nine'
import { buildPerson } from '@/scene/people/person'

const from = (at: [number, number, number], p: ReturnType<typeof buildPerson>) => {
  const camera = new T.PerspectiveCamera()
  camera.position.set(...at)
  camera.updateMatrixWorld(true)
  p.root.updateMatrixWorld(true)
  let n = 0
  p.root.traverse((o) => {
    if (!(o instanceof T.Mesh)) return
    o.onBeforeRender(null as never, null as never, camera, o.geometry, o.material, null as never)
    const { start, count } = o.geometry.drawRange
    n += (Math.min(count, o.geometry.index!.count - start)) / 3
  })
  return Math.round(n)
}

describe('somebody thrifty', () => {
  const all = Object.values(NINE)
  it('is drawn with less from behind and from far away', () => {
    for (const role of all) {
      const [full, p] = [buildPerson('#fff6e2', role), buildPerson('#fff6e2', role, undefined, undefined, { thrifty: true })]
      let whole = 0
      full.root.traverse((o) => { if (o instanceof T.Mesh) whole += o.geometry.index!.count / 3 })
      expect(from([0, 5, -10], p), `${role.id} from the front`).toBe(whole)
      expect(from([0, 5, 10], p), `${role.id} from behind`).toBeLessThan(whole - 1500)
      expect(from([0, 5, -30], p), `${role.id} from far away`).toBeLessThan(whole * 0.7)
      // and the face comes back
      expect(from([0, 5, -10], p)).toBe(whole)
    }
  })
  it('has nothing on under a closed coat, and still a neck and legs', () => {
    const many = all.map((role) => { let n = 0; buildPerson('#fff6e2', role).root.traverse((o) => { if (o instanceof T.Mesh) n += o.geometry.index!.count / 3 }); return Math.round(n) })
    for (const n of many) expect(n).toBeLessThan(13_000)
  })
})
