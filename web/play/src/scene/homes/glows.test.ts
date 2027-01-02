import * as T from 'three'
import { expect, it } from 'vitest'
import { Glows } from './glows'

it('lights one lamp of a floor and leaves the others dark', () => {
  const all = new Glows()
  const white = new T.Color(1, 1, 1)
  all.add('desk', new T.SphereGeometry(1, 8, 6), white)
  all.add('hall', new T.BoxGeometry(1, 1, 1).translate(9, 0, 0), white)
  const [mesh] = all.build(new T.LineBasicMaterial()) as [T.Mesh]
  all.set('hall', new T.Color(0.5, 0.25, 0))
  const ray = new T.Raycaster(new T.Vector3(0, 0, 9), new T.Vector3(0, 0, -1))
  const lit = (x: number) => {
    ray.ray.origin.x = x
    const [hit] = ray.intersectObject(mesh)
    const glow = mesh.geometry.getAttribute('glow')
    return [(mesh.userData.ends as [number, string][]).find(([last]) => hit.faceIndex! < last)![1], glow.getX(hit.face!.a), glow.getY(hit.face!.a)]
  }
  expect(lit(0)).toEqual(['desk', 0, 0])
  expect(lit(9.1)).toEqual(['hall', 0.5, 0.25])
  // nothing goes to the graphics card when nothing has changed
  const was = (mesh.geometry.getAttribute('glow') as T.BufferAttribute).version
  all.set('hall', new T.Color(0.5, 0.25, 0))
  expect((mesh.geometry.getAttribute('glow') as T.BufferAttribute).version).toBe(was)
})
