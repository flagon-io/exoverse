/** What stands on the floor of a shop for cars or motorcycles. Where is in rules/things/showroom.ts. */
import * as T from 'three'
import type { Brand } from '@/rules/earth/brands'
import { turned } from '@/rules/home/house'
import type { Point } from '@/rules/home/plan'
import { onWheels } from '@/rules/things/cars'
import type { Fixture } from '@/rules/things/stores'
import { OWN_PAINT, type Ride, RIDES } from '@/rules/things/vehicles'
import { neon, pen, roomPaint, Solid } from '@/engine/paint/solid'
import { stuff } from '@/engine/paint/tints'
import { still } from '@/scene/earth/land'
import type { Kit } from '@/scene/earth/landmarks'
import type { Dish } from '@/scene/things/articles'
import { scrapped } from '@/scene/things/wares'
import { board } from './towns'

const [FLOOR, STEEL, DARK, PAPER, INK] = [0.3, '#8f98a3', '#262a36', '#fbf6ea', '#2a2438']
/** One of them as it comes from the shop. paint: for a room with its lamps on, or for anywhere else. */
function ridePiece(s: Solid, ride: Ride, x: number, y: number, z: number, turn: number, mixed: (c: T.Color) => T.Color) {
  const { size: [w, d, h], paint = OWN_PAINT[ride] } = RIDES[ride]
  for (const p of onWheels(ride, w, h, d)) {
    const own = stuff(p.tone)
    const color = p.lamp ? (p.lamp === 'head' ? '#fff1cf' : '#c4392f') : own ?? (p.tone === 0.03 ? paint : null)
    s.part(p, x, y, z, turn, mixed(color ? new T.Color(color) : new T.Color(PAPER).lerp(new T.Color(INK), typeof p.tone === 'number' ? p.tone : 1)))
  }
}
/** The same by itself, for its picture on the list. */
export function rideModel(ride: Ride): Dish {
  const s = new Solid()
  ridePiece(s, ride, 0, 0, 0, 180, (c) => c)
  const root = new T.Group().add(...s.build(still(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })), still(pen(0.8))))
  return { root, left: () => {}, tick: () => {}, dispose: () => scrapped(root) }
}

/** Draws it if it is a stand, and says whether it did. */
export function standPiece(k: Kit, f: Fixture, brand: Brand): boolean {
  if (f.kind !== 'stand' || !f.ride) return false
  const top = FLOOR + f.h
  const [w, d, h] = RIDES[f.ride].size
  k.box(f.x, f.z, f.w, f.d, FLOOR, top, roomPaint(DARK))
  // light all around its foot
  for (const e of [-1, 1]) { k.box(f.x, f.z + e * (f.d / 2 + 0.03), f.w, 0.06, FLOOR + 0.1, FLOOR + 0.24, neon(brand.ink)); k.box(f.x + e * (f.w / 2 + 0.03), f.z, 0.06, f.d, FLOOR + 0.1, FLOOR + 0.24, neon(brand.ink)) }
  ridePiece(k.s, f.ride, f.x, top, f.z, 180 + (f.face ?? 0), roomPaint)
  const [a, b] = [f.w / 2, f.d / 2]
  const box = ([[-a, -b], [a, -b], [a, b], [-a, b]] as Point[]).map(([u, v]): Point => [f.x + u, f.z + v])
  k.solid(box, 0, top)
  const [p, q] = [w / 2, d / 2]
  k.solid(([[-p, -q], [p, -q], [p, q], [-p, q]] as Point[]).map((o) => turned(f.x, f.z, f.face ?? 0, o)), top, top + h)
  const [x, z] = cardAt(f)
  k.box(x, z, 0.12, 0.12, FLOOR, FLOOR + 3, roomPaint(STEEL))
  k.box(x, z, 0.8, 0.8, FLOOR, FLOOR + 0.1, roomPaint(STEEL))
  return true
}
/** Where the card with its name is: at the corner that is closest to the door. */
const cardAt = (f: Fixture): Point => [f.x - f.w / 2 + 0.5, f.z + f.d / 2 + 0.8]
/** The cards, which are of paper and not of the room. */
export function standCards(all: Fixture[], brand: Brand): T.Object3D[] {
  return all.flatMap((f) => {
    if (f.kind !== 'stand' || !f.ride) return []
    const [x, z] = cardAt(f)
    const { name, price } = RIDES[f.ride]
    return [[name.toUpperCase(), 0.34, 3.5], [`$${price.toLocaleString('en-US')}`, 0.42, 3.06]].map(([text, high, y]) => {
      const o = board(text as string, high as number, brand.ink, brand.band)
      o.position.set(x, FLOOR + (y as number), z + 0.1)
      return o
    })
  })
}
