/** What is in the way about something that is drawn. The sums are in rules/home/shell.ts. */
import * as T from 'three'
import { turned } from '@/rules/home/house'
import type { Point } from '@/rules/home/plan'
import { shell, type Shell } from '@/rules/home/shell'
import type { Bare } from '@/rules/play/walk'

/** The shells of everything one sees of it, as it stands in its own space. Leave out what lights up, moves or has no body. */
export function shellsOf(root: T.Object3D, skip: (o: T.Mesh) => boolean = () => false): Shell[] {
  const out: Shell[] = []
  root.updateWorldMatrix(true, true)
  const back = root.matrixWorld.clone().invert()
  const p = new T.Vector3()
  const go = (o: T.Object3D) => {
    if (!o.visible && o !== root) return
    if (o instanceof T.Mesh && !(o instanceof T.InstancedMesh) && !skip(o)) {
      const at = (o.geometry as T.BufferGeometry).getAttribute('position')
      const m = back.clone().multiply(o.matrixWorld)
      const all = new Float32Array(at.count * 3)
      for (let i = 0; i < at.count; i++) p.fromBufferAttribute(at, i).applyMatrix4(m).toArray(all, i * 3)
      const s = shell(all)
      if (s) out.push(s)
    }
    for (const c of o.children) go(c)
  }
  go(root)
  return out
}
/** Puts shells somewhere in the world. yaw: as the thing itself is turned, in radians. */
export const placed = (all: Shell[], x: number, y: number, z: number, yaw: number): Bare[] =>
  all.map((s) => ({ kind: 'thing', outline: s.outline.map((p): Point => turned(x, z, (-yaw * 180) / Math.PI, p)), low: s.low + y, high: s.high + y }))
