/** What there is to drive, how each one drives, and what it costs. */
export type Ride = 'car' | 'perennial' | 'detour' | 'fuse' | 'sunday' | 'cart' | 'moto' | 'sport' | 'van' | 'monster'
export type Spec = {
  name: string
  price: number
  say: string
  size: [w: number, d: number, h: number]
  /** Feet a second, every second, when it starts; and at most, which takes a long straight road: what is left of the pull fades towards it. */
  pull: number
  top: number
  /** How sharply it turns, against a car, and how much of a slide its tires stop. */
  lock: number
  grip: number
  /** Half as high as its wheels, and how far it is from axle to axle. */
  wheel: number
  base: number
  /** How far in front of its middle the driver sits. */
  ahead: number
  /** Where the eyes are, and how far the camera stays behind. */
  eye: number
  back: number
  /** Whoever drives in the open is seen: how high the seat is, and how far behind the middle. */
  seat?: [high: number, back: number]
  /** Two wheels, and no roof. */
  bike?: true
  /** Has a place of its own at the first house, in its plan. Once somebody owns it that is where it stands. */
  own?: true
  paint?: string
  /** Which shop has one on its floor. The others are only on the list. */
  sold?: 'luxury' | 'cycles'
}
export const RIDES: Record<Ride, Spec> = {
  car: { name: 'Car', price: 0, say: 'Gets you there.', size: [6.1, 15.4, 4.8], pull: 17, top: 165, lock: 1, grip: 9, wheel: 1.07, base: 9.15, ahead: 0, eye: 4, back: 17 },
  perennial: { name: 'Perennial', price: 0, say: 'It will outlive all of us.', size: [5.6, 14.9, 4.8], pull: 15, top: 155, lock: 1.02, grip: 9, wheel: 1, base: 8.6, ahead: 0.1, eye: 3.95, back: 17, own: true, paint: '#b9bec4' },
  detour: { name: 'Detour', price: 950, say: 'The one for the long way home.', size: [6, 16, 4.75], pull: 21, top: 195, lock: 1, grip: 10, wheel: 1.12, base: 9.5, ahead: -0.9, eye: 3.85, back: 18, own: true, paint: '#565b63', sold: 'luxury' },
  fuse: { name: 'Short Fuse', price: 700, say: 'Two cylinders and no patience.', size: [2.5, 6.8, 3.75], pull: 34, top: 205, lock: 1.28, grip: 10.5, wheel: 1, base: 4.8, ahead: 0, eye: 5, seat: [2.66, 0.95], back: 13, bike: true, own: true, paint: '#2e3138', sold: 'cycles' },
  sunday: { name: 'Slow Sunday', price: 350, say: 'In no hurry, and shiny about it.', size: [2.8, 7.3, 3.7], pull: 20, top: 125, lock: 1.2, grip: 9.5, wheel: 1.02, base: 5.15, ahead: 0, eye: 4.8, seat: [2.16, 0.95], back: 13, bike: true, own: true, paint: '#f3f2ec', sold: 'cycles' },
  cart: { name: 'Golf cart', price: 150, say: 'Slow, and turns on a dime.', size: [4, 8, 6], pull: 12, top: 36, lock: 1.5, grip: 11, wheel: 0.75, base: 5.5, ahead: 0, eye: 4.6, seat: [2.58, 1.1], back: 14 },
  moto: { name: 'Motorbike', price: 500, say: 'Fits between everything.', size: [2.6, 7, 4], pull: 30, top: 190, lock: 1.25, grip: 10, wheel: 1.07, base: 4.85, ahead: 0, eye: 5.2, seat: [3, 0.8], back: 13, bike: true, sold: 'cycles' },
  sport: { name: 'Sports car', price: 1200, say: 'Low, wide and very fast.', size: [6.5, 14.6, 3.95], pull: 32, top: 275, lock: 1.05, grip: 11, wheel: 1.12, base: 8.7, ahead: -0.6, eye: 3.3, back: 17, sold: 'luxury' },
  van: { name: 'Delivery van', price: 800, say: 'Parcels pay half as much again.', size: [6.8, 19, 8.4], pull: 14, top: 130, lock: 0.95, grip: 8, wheel: 1.14, base: 11.9, ahead: 3.1, eye: 6.1, back: 23 },
  monster: { name: 'Monster truck', price: 2500, say: 'Rolls over parked cars.', size: [10.4, 18, 10.4], pull: 24, top: 125, lock: 1.05, grip: 7, wheel: 2.75, base: 11.2, ahead: 0.6, eye: 9.1, back: 27 },
}
/** What those come in that have no paint of their own above. */
export const OWN_PAINT: Record<string, string> = { cart: '#f7f3e6', moto: '#e7c06f', sport: '#8fc0d8', van: '#f4f0e4', monster: '#a8cf9d' }
/** What a shop has on its floor, the dearest first. A new one is there as soon as it says so above. */
export const soldAt = (trade?: string) => (Object.keys(RIDES) as Ride[]).filter((r) => RIDES[r].sold && RIDES[r].sold === trade).sort((a, b) => RIDES[b].price - RIDES[a].price)
/** What is about on the streets, none of it for sale. Few, since each is a model of its own. long: too long for a stall, so it only ever drives. */
export type Street = 'hatch' | 'sedan' | 'wagon' | 'crossover' | 'family' | 'pickup' | 'shuttle'
export const STREET: Record<Street, Pick<Spec, 'size' | 'wheel' | 'base' | 'ahead' | 'eye'> & { long?: true }> = {
  hatch: { size: [6, 14.2, 4.85], wheel: 1.05, base: 8.7, ahead: 0, eye: 4 },
  sedan: { size: [6.1, 15.4, 4.8], wheel: 1.07, base: 9.15, ahead: 0, eye: 4 },
  wagon: { size: [6, 15.8, 4.95], wheel: 1.07, base: 9.2, ahead: 0.1, eye: 4.05 },
  crossover: { size: [6.2, 15, 5.5], wheel: 1.18, base: 8.85, ahead: 0.3, eye: 4.6 },
  family: { size: [6.5, 16.4, 5.85], wheel: 1.28, base: 9.6, ahead: 1.2, eye: 4.95 },
  pickup: { size: [6.3, 17.6, 5.9], wheel: 1.3, base: 10.6, ahead: 1.2, eye: 5 },
  shuttle: { size: [6.8, 19, 8.4], wheel: 1.14, base: 11.9, ahead: 3.1, eye: 6.1, long: true },
}
/** What everybody has from the start, wherever they live. All others have to be bought. */
export const FIRST_CAR: Ride = 'perennial'
/** Whether some furniture of a plan is a thing to drive, which drives off by itself. */
export const drives = (kind: string) => kind === 'car' || !!RIDES[kind as Ride]?.own
export const rideOf = (kind?: string): Spec => RIDES[(kind ?? 'car') as Ride] ?? RIDES.car
