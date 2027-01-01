/** Small things of the launch site that somebody uses. */
import * as T from 'three'
import type { Solid } from '@/engine/paint/solid'
import { thing } from '@/scene/space/surface'
import { lit } from '@/game/places/towns'

const box = (s: Solid, x: number, y: number, z: number, w: number, h: number, d: number, c: string) => s.add(new T.BoxGeometry(w, h, d).translate(x, y + h / 2, z), new T.Color(c), 30)
/** A lock on the wall that reads badges. */
export const swipe = () => ({ mid: 4.4, root: thing((s) => { box(s, 0, 3.5, 0, 1, 1.7, 0.3, '#333846'); box(s, 0, 3.7, 0.16, 0.7, 0.6, 0.05, '#1c2430'); box(s, 0, 4.38, 0.2, 0.84, 0.08, 0.2, '#ff8f45') }).add(lit((s) => { box(s, 0, 4.72, 0.18, 0.7, 0.26, 0.04, '#8dfc9a') })) })
/** A box that is heavier than it looks. */
export const carton = () => thing((s) => { box(s, 0, 0, 0, 2.1, 1.5, 1.5, '#c99a63'); box(s, 0, 0.6, 0, 2.14, 0.34, 1.54, '#ff8f45'); box(s, 0, 1.5, 0, 0.34, 0.03, 1.52, '#efe0c0'); for (const e of [-1, 1]) box(s, e * 1.06, 0.95, 0, 0.04, 0.2, 0.7, '#5a3f28') })
