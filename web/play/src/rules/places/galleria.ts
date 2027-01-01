/**
 * Who keeps the nine rooms in the Galleria in Milan: what they sell, what is over the door, and what stands in there. All of them are ours.
 * What one of them has out goes by its trade and its number, as in any other shop: see stock.ts. In the feet of the room, x along the front
 * and z out of it, from the wall of the arcade: whoever walks in goes to where z is below 0. How it looks: scene/earth/grand/keepers.ts.
 */
import type { Brand, Trade } from '../earth/brands'
import type { Fixture, Store } from '../things/stores'

/** wide, deep, high: of a room within its walls. door: how far in it begins. floor: how high one stands there. */
export const ROOM = { wide: 16.4, deep: 22, high: 11, door: 2.2, floor: 0.3 }
/** The room as a shop, wherever it stands. */
export const HALL: Omit<Store, 'x' | 'z' | 'turn'> = { w: ROOM.wide, d: ROOM.door + ROOM.deep, high: ROOM.high, top: 24, door: { u: 0, w: 13, h: 9 }, rest: [] }

export type Kept = { /** A number like that of a building. No building has one below zero. */ id: number; trade: Trade; brand: Brand; all: Fixture[] }
const till = (w: number, x = 0): Fixture => ({ kind: 'till', x, z: -16.4, w, d: 2.4, h: 3 })
const table = (x: number, z: number): Fixture => ({ kind: 'table', x, z, w: 3, d: 3, h: 2.5 })
/** What stands along the walls, behind whoever sells it and on both sides of whoever buys it. */
const back: Fixture = { kind: 'shelf', x: 0, z: -23.3, w: 15.4, d: 1.6, h: 7.4, face: 0 }
const side = (k: 1 | -1, z = -8.6, d = 10.4): Fixture => ({ kind: 'shelf', x: k * 7.45, z, w: 1.3, d, h: 7.4, face: k < 0 ? 90 : 270 })
/** Low enough to look over, and to one side: straight in from the door it stays free. */
const stand = (x: number, z = -8, w = 2.4, d = 4.4, h = 2.6): Fixture => ({ kind: 'rack', x, z, w, d, h })

const RUN: [trade: Trade, name: string, say: string, band: Brand['band'], ink: Brand['ink'], all: Fixture[]][] = [
  // two rooms with tables, right after one comes in from the square
  ['coffee', 'Caffe Seduti', 'Sit down. Standing is how it goes cold', '#a8433a', '#fff3d6', [till(9), back, table(-5.2, -7), table(5.2, -7)]],
  ['books', 'Page Eleven', 'The first ten are free', '#2f5d56', '#f6e3b0', [till(6, -1.4), back, side(-1), side(1), stand(3.7)]],
  ['ice', 'Slightly Leaning', 'Eat from the side it leans to', '#e88aa2', '#fff6e2', [till(10), back, table(-5.2, -7), stand(6.6, -6, 1.8, 3.4, 3)]],
  ['florist', 'Good Till Thursday', 'We never say which Thursday', '#5f7f45', '#fff3d6', [till(5.6, 1.6), back, side(-1), stand(-3.6, -8.2), stand(6.4, -7, 2.4, 6)]],
  ['trattoria', 'More Than Enough', 'You are thin. Sit', '#3f6b47', '#fff0c8', [till(9), back, table(-5.2, -7), table(5.2, -7)]],
  ['shoes', 'One of Each', 'The other one is in the back', '#7a4f86', '#fbe7c4', [till(5.6, 1.4), back, side(-1), side(1), stand(-3.7, -8, 2, 5, 1.7)]],
  ['furniture', 'Watts Left', 'All of it is on. Mind the bill', '#c98a2b', '#2f2a3a', [till(5.6, -1.4), back, side(1), stand(-6, -7.4, 3, 6, 2.2), stand(3.4, -8, 2, 4, 2.2)]],
  ['wine', 'The Second Bottle', 'The first one was for finding out', '#7d2f45', '#f7e3bd', [till(6, 1.4), back, side(-1), side(1), stand(-3.7, -8, 2.2, 4)]],
  ['bakery', 'Crumb by Crumb', 'It was all one loaf this morning', '#b9793a', '#fff6e2', [till(10), back, side(1, -7, 6), table(-5.2, -7)]],
]
/** In the order of the rooms: see ROOMS in scene/earth/grand/galleria.ts. */
export const KEPT: Kept[] = RUN.map(([trade, name, say, band, ink, all], i) => ({ id: -(4101 + i), trade, brand: { name, sign: name.toUpperCase(), say, band, ink }, all }))
