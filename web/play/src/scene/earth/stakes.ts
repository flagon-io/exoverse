/** The little signs beside the mailboxes, which say whose lot it is. */
import * as T from 'three'
import { turned } from '@/rules/home/house'
import type { Point } from '@/rules/home/plan'
import { acres, lotName } from '@/state/lots'
import type { Neighborhood, Owned } from './neighborhood'

const [W, H] = [2.3, 1.45] // feet
const NEAR = 260
type Look = { material: T.Material; map: T.Texture }

export function startStakes(root: T.Object3D, hood: Neighborhood, metric: () => boolean) {
  const looks = new Map<string, Look>()
  const up = new Map<string, { o: T.Group; face: T.Mesh; says: string }>()
  const plate = new T.PlaneGeometry(W, H)
  /** The same words are only painted once. */
  function look(title: string, below: string, color: string): Look {
    const name = `${title}|${below}|${color}`
    const known = looks.get(name)
    if (known) return known
    const canvas = document.createElement('canvas')
    ;[canvas.width, canvas.height] = [460, 290]
    const c = canvas.getContext('2d')!
    c.fillStyle = '#231c30'
    c.fillRect(0, 0, 460, 290)
    c.fillStyle = '#fff6e2'
    c.fillRect(12, 12, 436, 266)
    c.fillStyle = color
    c.fillRect(12, 12, 436, 62)
    c.fillStyle = '#231c30'
    c.fillRect(12, 74, 436, 7)
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    const family = getComputedStyle(document.body).fontFamily
    let size = 84
    do c.font = `900 ${(size -= 4)}px ${family}`
    while (size > 24 && c.measureText(title).width > 400)
    c.fillText(title, 230, 150)
    c.font = `700 42px ${family}`
    c.fillText(below, 230, 230)
    const map = new T.CanvasTexture(canvas)
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 8
    const made = { map, material: new T.MeshLambertMaterial({ map, side: T.FrontSide }) }
    looks.set(name, made)
    return made
  }
  /** The lot a mailbox belongs to: the first one on the way from the street to the house. */
  function lotBehind(x: number, z: number, turn: number): Owned | null {
    for (let back = 4; back < 48; back += 6) {
      const lot = hood.plot(...turned(x, z, turn, [0, -back]))
      if (lot) return lot
    }
    return null
  }
  /** Whose lot is behind each mailbox, and until when that is believed: to find out takes a while, and nobody claims one in less. */
  const lots = new Map<string, { lot: Owned | null; until: number }>()
  const down = (name: string) => {
    up.get(name)?.o.removeFromParent()
    up.delete(name)
  }
  return {
    /** Puts up the signs around someone. boxes: the mailboxes there are, which way they face, and on which side of them there is no driveway. */
    around(me: { x: number; z: number }, boxes: Iterable<{ name: string; x: number; z: number; turn: number; side: 1 | -1 }>) {
      const near = new Set<string>()
      const now = performance.now()
      let asked = false
      if (lots.size > 400) lots.clear()
      for (const b of boxes) {
        if (Math.hypot(b.x - me.x, b.z - me.z) > NEAR) continue
        let known = lots.get(b.name)
        // no more than one in a picture
        if ((!known || now > known.until) && !asked) { asked = true; lots.set(b.name, (known = { lot: lotBehind(b.x, b.z, b.turn), until: now + 300 })) }
        if (!known) continue
        const { lot } = known
        if (!lot) continue
        near.add(b.name)
        const color = lot.whose === 'mine' ? '#ffd15c' : lot.of !== null ? '#ff785c' : '#4fc3a1'
        const [title, below] = [lot.of !== null || lot.whose === 'mine' ? lotName(lot) : 'Free to claim', acres(lot.acres, metric())]
        const says = `${title}|${below}|${color}`
        let s = up.get(b.name)
        if (!s) {
          const o = hood.thing('stake', (q, tone) => {
            for (const k of [-0.95, 0.95]) q.prism([[k - 0.07, -0.07], [k + 0.07, -0.07], [k + 0.07, 0.07], [k - 0.07, 0.07]], 0, 3.1, tone(0.28))
            q.prism([[-W / 2, -0.04], [W / 2, -0.04], [W / 2, 0.04], [-W / 2, 0.04]], 1.5, 1.5 + H, tone(0.1))
          })
          const face = new T.Mesh(plate)
          face.position.set(0, 1.5 + H / 2, 0.09)
          const back = new T.Mesh(plate)
          back.position.set(0, 1.5 + H / 2, -0.09)
          back.rotation.y = Math.PI
          o.add(face, back)
          root.add(o)
          up.set(b.name, (s = { o, face, says: '' }))
        }
        if (s.says !== says) {
          s.says = says
          const { material } = look(title, below, color)
          for (const o of s.o.children) if ((o as T.Mesh).geometry === plate) (o as T.Mesh).material = material
        }
        const at: Point = turned(b.x, b.z, b.turn, [2.2 * b.side, 0])
        s.o.position.set(at[0], 0, at[1])
        s.o.rotation.y = (-b.turn * Math.PI) / 180
      }
      for (const name of [...up.keys()]) if (!near.has(name)) down(name)
    },
    shift([x, z]: Point) {
      for (const { o } of up.values()) (o.position.x -= x), (o.position.z -= z)
    },
    dispose() {
      for (const name of [...up.keys()]) down(name)
      plate.dispose()
      for (const { map, material } of looks.values()) (map.dispose(), material.dispose())
    },
  }
}
