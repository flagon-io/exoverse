/** Driving, the arcade way: it steers like a car, slides with the handbrake on, and stops for walls, trees and closed garage doors. */
import type { Point } from '../home/plan'
import { rect, turned } from '../home/house'
import { rideOf, STREET } from '../things/vehicles'
import { type Open, push, steady, support } from './walk'

/** yaw: the way it faces, in radians, as for a walker. w, d and h: its size. */
export type Car = { key: string; x: number; y: number; z: number; yaw: number; vx: number; vz: number; steer: number; w: number; d: number; h: number; spare: number; /** What it is; an ordinary car when missing. */ kind?: string; vy: number; /** How far its nose is up, and how long it has been in the air. */ pitch: number; air: number }
/** From -1 to 1. steer: to the right. */
export type Wheel = { gas: number; steer: number; hand: boolean; /** How well the road holds: 1 when it is dry. */ hold?: number; /** How many feet the road climbs over a foot ahead. */ hill?: number }
/** Width, length and height of the cars that are about, and of those that fit into a stall. */
export const CARS = Object.values(STREET).map((s) => s.size)
export const PARKED = Object.values(STREET).filter((s) => !s.long).map((s) => s.size)
const BACK = 18
const LONG = 9.2 // from axle to axle
const STEP = 0.8
const HOLD = 95 // feet a second, every second, sideways

export const degreesOf = (yaw: number) => (-yaw * 180) / Math.PI
/** A parked car from the furniture of a plan, whose turn is that of its back. */
export const parked = (key: string, x: number, y: number, z: number, turn: number, [w, d, h]: [number, number, number]): Car => ({ key, x, y, z, yaw: (-(turn + 180) * Math.PI) / 180, vx: 0, vz: 0, steer: 0, w, d, h, spare: 0, vy: 0, pitch: 0, air: 0 })
export const outlineOf = (c: Car): Point[] => rect(-c.w / 2, -c.d / 2, c.w, c.d).map((p) => turned(c.x, c.z, degreesOf(c.yaw), p))
export const block = (c: Car) => ({ kind: 'thing', outline: outlineOf(c), low: c.y, high: c.y + c.h })
/** How far a bike leans into a bend, going this fast. Anything with four wheels stays level. */
export const leanOf = (c: Car, speed: number) => (rideOf(c.kind).bike ? -Math.max(-0.6, Math.min(0.6, speed * Math.tan(c.steer) * 0.02)) : 0)
/** How fast it goes forward. */
export const pace = (c: Car) => -c.vx * Math.sin(c.yaw) - c.vz * Math.cos(c.yaw)

function tick(c: Car, want: Wheel, t: number, open: Open) {
  const { pull: PULL, top: TOP, lock: sharp, grip, wheel } = rideOf(c.kind)
  const flying = c.air > 0.05
  if (flying) want = { gas: 0, steer: want.steer, hand: false } // nothing to push against
  const ahead = (): Point => [-Math.sin(c.yaw), -Math.cos(c.yaw)]
  let [fx, fz] = ahead()
  let go = c.vx * fx + c.vz * fz
  let slip = c.vz * fx - c.vx * fz
  // turns less sharply the faster it goes, and never harder than its tires hold
  const lock = Math.min((0.62 * sharp) / (1 + Math.abs(go) / 26), Math.atan((HOLD * sharp * LONG) / (go * go || 1)))
  c.steer += (want.steer * lock - c.steer) * (1 - Math.exp(-9 * t))
  const against = want.gas * go < 0
  if (want.gas) go += want.gas * (against ? 40 * (want.hold ?? 1) : PULL * (1 - Math.abs(go) / (want.gas > 0 ? TOP : BACK))) * t
  else if (!flying) go -= Math.sign(go) * Math.min(Math.abs(go), (2.5 + Math.abs(go) * 0.12) * t)
  // downhill it runs by itself, once it rolls
  if (want.hill && !flying && !want.hand && (want.gas || Math.abs(go) > 1.5)) go -= 26 * want.hill * t
  if (want.hand) go -= Math.sign(go) * Math.min(Math.abs(go), 20 * t)
  if (flying) c.yaw -= want.steer * 0.7 * t // a little say in how it lands
  else c.yaw -= ((go * Math.tan(c.steer * (want.hand ? 1.35 : 1))) / LONG) * t
  // it keeps moving the way it did, until the tires pull it straight
  const [ox, oz] = [fx, fz]
  ;[fx, fz] = ahead()
  const [vx, vz] = [ox * go - oz * slip, oz * go + ox * slip]
  go = vx * fx + vz * fz
  slip = (vz * fx - vx * fz) * Math.exp(-(flying ? 0 : want.hand ? 1.6 : grip) * (want.hold ?? 1) ** 2 * t)
  c.vx = fx * go - fz * slip
  c.vz = fz * go + fx * slip
  c.x += c.vx * t
  c.z += c.vz * t
  // large wheels climb onto things
  const step = Math.max(STEP, wheel > 2 ? 5.2 : 0)
  const radius = c.w / 2 - 0.15
  for (const along of [c.d / 2 - radius, 0, radius - c.d / 2]) {
    const [px, pz] = [c.x + fx * along, c.z + fz * along]
    const p = { x: px, y: c.y, z: pz }
    push(p, open, radius, c.h, step)
    const [dx, dz] = [p.x - px, p.z - pz]
    const far = Math.hypot(dx, dz)
    if (far < 1e-6) continue
    c.x += dx
    c.z += dz
    c.yaw += Math.max(-0.02, Math.min(0.02, ((fz * along * dx - fx * along * dz) / 40)))
    const into = (c.vx * dx + c.vz * dz) / far
    if (into < 0) {
      c.vx -= (dx / far) * into * 1.15 // and bounces a little
      c.vz -= (dz / far) * into * 1.15
    }
  }
  const axle = rideOf(c.kind).base / 2 // a bike's wheels are closer together, and it only stands on what is under them
  const under = [1, -1].map((k) => support(c.x + fx * k * axle, c.z + fz * k * axle, c.y, step, 2.6))
  const [front, rear] = under.map((h, i) => (Number.isFinite(h) ? h : under[1 - i]))
  if (!Number.isFinite(front)) return
  const ground = (front + rear) / 2
  c.vy -= 32 * t
  const next = c.y + c.vy * t
  if (next > ground + 0.02 && (c.air || next > ground + 0.12 || c.vy > 2)) {
    c.y = next
    c.air += t
    c.pitch += (Math.atan2(c.vy, Math.abs(go) + 12) - c.pitch) * (1 - Math.exp(-1.8 * t))
    return
  }
  const climb = (ground - c.y) / t
  if (climb > Math.max(3, Math.abs(go) * 0.7)) {
    // a step, not a slope
    c.y += (ground - c.y) * (1 - Math.exp(-16 * t))
    c.vy = 0
  } else {
    c.vy = Math.max(0, climb)
    c.y = ground
  }
  c.air = 0
  c.pitch += (Math.atan2(front - rear, axle * 2) - c.pitch) * (1 - Math.exp(-14 * t))
}
export const drive = (c: Car, want: Wheel, seconds: number, open: Open = () => false) => steady(c, seconds, (t) => tick(c, want, t, open))

/** Room to get out on: the driver's side, or else wherever there is some. */
export function besides(c: Car, open: Open): Point {
  const door = 0.5 - rideOf(c.kind).ahead
  for (const [u, v] of [[-c.w / 2 - 1.2, door], [c.w / 2 + 1.2, door], [0, c.d / 2 + 1.5], [0, -c.d / 2 - 1.5]] as Point[]) {
    const [x, z] = turned(c.x, c.z, degreesOf(c.yaw), [u, v])
    const p = { x, y: c.y, z }
    push(p, open)
    if (Math.hypot(p.x - x, p.z - z) < 0.3) return [x, z]
  }
  return [c.x, c.z]
}
