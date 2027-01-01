/**
 * What stands in the lab, as furniture is drawn: in parts, at the size that it has in labplan.ts. A better future, and somebody lives in it: large plain
 * shapes in cream and dark blue, brass where hands go, and light where something happens. What moves there is drawn by game/lab/labparts.ts on top of
 * this, so in here is only what stands still. What is in LIT shines by itself.
 */
import type { Part, Tone } from '../home/furniture'
import { around, ball, books, box, oval, range, roll, round, sheet, soft, some, type Span, stop } from '../home/joinery'
import type { Point } from '../home/plan'
import { CASK, DESK, STILL, tapAt, TUBE, TUBES } from './machine'

type Ware = (w: number, h: number, d: number) => Part[]
export const [CREAM, NAVY, DEEP, BRASS, COPPER, STEEL, WARM, TEAL, RED, INKY] = ['#f1e6cf', '#3a4478', '#262c52', '#e0a549', '#d07f4a', '#aeb9c9', '#d8a26a', '#3f9c9c', '#d9503f', '#1d1a2e'] as const
/** Glass that shines: cold, warm, and the color of what has been brewed here. */
export const [ICE, GLOW, ROSE] = ['#86ecff', '#ffd98a', '#ff8fb4'] as const
export const LIT = new Set<Tone>([ICE, GLOW, ROSE])

/** Something turned on a lathe: how wide it is at which height, from its foot up. */
export function turnedOut(profile: Point[], tone: Tone, [cx, cz]: Point = [0, 0], n = 20, crease = 34, more: Partial<Part> = {}): Part {
  const at = ([r, y]: Point, i: number): [number, number, number] => { const a = (i / n) * Math.PI * 2; return [cx + Math.cos(a) * r, y, cz + Math.sin(a) * r] }
  const faces = profile.slice(1).flatMap((b, k) => { const a = profile[k]; return range(n).map((i) => [at(a, i), at(b, i), at(b, i + 1), at(a, i + 1)].filter((p, j, all) => j === 0 || p.some((v, m) => Math.abs(v - all[j - 1][m]) > 1e-6))).filter((f) => f.length > 2) })
  const [r, ys] = [Math.max(...profile.map((p) => p[0])), profile.map((p) => p[1])]
  return { form: 'mesh', x: [cx - r, cx + r], y: [Math.min(...ys), Math.max(...ys)], z: [cz - r, cz + r], tone, faces, crease, ...more }
}
/** A pipe along some points, as thick as said. */
export function pipe(points: [number, number, number][], r: number, tone: Tone, n = 8, more: Partial<Part> = {}): Part {
  const rings = points.map((p, k) => {
    const [a, b] = [points[Math.max(0, k - 1)], points[Math.min(points.length - 1, k + 1)]]
    const l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 1
    const t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l, (b[2] - a[2]) / l]
    const up = Math.abs(t[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]
    const cross = (p: number[], q: number[]) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]]
    const s = cross(t, up); const m = Math.hypot(...s); const u = s.map((v) => v / m); const v = cross(u, t)
    return range(n).map((i): [number, number, number] => { const g = (i / n) * Math.PI * 2; return [0, 1, 2].map((j) => p[j] + (u[j] * Math.cos(g) + v[j] * Math.sin(g)) * r) as [number, number, number] })
  })
  const faces = rings.slice(1).flatMap((b, k) => range(n).map((i) => [rings[k][i], rings[k][(i + 1) % n], b[(i + 1) % n], b[i]]))
  const all = rings.flat()
  const span = (j: number): Span => [Math.min(...all.map((p) => p[j])), Math.max(...all.map((p) => p[j]))]
  return { form: 'mesh', x: span(0), y: span(1), z: span(2), tone, faces: [...faces, rings[0].toReversed(), rings[rings.length - 1]], crease: 60, ...more }
}
/** A smooth way from one end to the other, hanging or bent, in so many pieces. */
export const curve = (a: [number, number, number], b: [number, number, number], c: [number, number, number], n = 8): [number, number, number][] => range(n + 1).map((i) => { const k = i / n; return [0, 1, 2].map((j) => (1 - k) ** 2 * a[j] + 2 * k * (1 - k) * b[j] + k * k * c[j]) as [number, number, number] })
const flat = (side: Point[], y: Span, tone: Tone, more: Partial<Part> = {}): Part => ({ ...box([Math.min(...side.map((p) => p[0])), Math.max(...side.map((p) => p[0]))], y, [Math.min(...side.map((p) => p[1])), Math.max(...side.map((p) => p[1]))], tone), form: 'flat', side, ...more })
/** A ring that stands up, in the plane of its front. */
export const hoop = (x: number, y: number, r: number, thick: number, z: Span, tone: Tone, n = 40, from = 0, to = 360): Part[] => range(n).map((i) => {
  const at = (k: number, l: number): Point => { const a = ((from + ((to - from) * k) / n) * Math.PI) / 180; return [x + Math.cos(a) * l, y + Math.sin(a) * l] }
  return sheet([at(i, r), at(i + 1, r), at(i + 1, r + thick), at(i, r + thick)], z, tone, { bare: i % 5 !== 0 })
})
const bottle = (x: number, y: number, z: number, r: number, h: number, tone: Tone): Part[] => [round(around(x, r * 2), [y, y + h * 0.66], around(z, r * 2), tone), { ...round(around(x, r * 2), [y + h * 0.66, y + h * 0.8], around(z, r * 2), '#dff3f5'), foot: 1 }, round(around(x, r * 0.9), [y + h * 0.8, y + h], around(z, r * 0.9), WARM)]
export const mug = (x: number, y: number, z: number, tone: Tone = RED): Part[] => [round(around(x, 0.36), [y, y + 0.42], around(z, 0.36), tone), round(around(x, 0.28), [y + 0.42, y + 0.425], around(z, 0.28), '#4a2c20', { bare: true }), box([x + 0.17, x + 0.32], [y + 0.1, y + 0.32], around(z, 0.07), tone)]
const paper = (x: number, y: number, z: number, w: number, d: number, turn: number, tone: Tone = '#fdf8ea'): Part[] => [box(around(x, w), [y, y + 0.012], around(z, d), tone, { turn, bare: false })]

// ---------- the gate ----------
/** A round frame that one walks out of: how high its middle is, and how wide it is inside. */
export const GATE = { y: 5.4, r: 4.5 } as const
// ---------- the drawers ----------
/** The wall of drawers: so many next to each other and on top of each other. */
export const DRAWERS = { across: 9, up: 7, foot: 1.1, top: 1.5 } as const
/** The fronts come last among the parts of the wall: each has a face, a handle and a card. */
export const FRONT_PARTS = DRAWERS.across * DRAWERS.up * 3
export const drawerAt = (w: number, h: number, i: number, j: number) => { const [a, b] = [(w - 1.6) / DRAWERS.across, (h - DRAWERS.foot - DRAWERS.top) / DRAWERS.up]; return { x: -w / 2 + 0.8 + (i + 0.5) * a, y: DRAWERS.foot + (j + 0.5) * b, w: a - 0.16, h: b - 0.16 } }
/** Whether a drawer that comes out at x and y, and the arm around it, would come out at somebody: me is where they stand, to its right and in front. Above a head there is room. */
export const inFace = ([x, z]: readonly [number, number], at: number, y: number) => z > 0 && z < 6.5 && y < 8.5 && Math.abs(x - at - 0.5) < 2.7
/** Which one it gets for somebody who stands at x: the closest that comes out beside them. */
export const drawerBeside = (w: number, h: number, x: number): [number, number] => {
  const far = (i: number) => Math.abs(drawerAt(w, h, i, 4).x - x)
  return [range(DRAWERS.across).filter((i) => { const o = drawerAt(w, h, i, 4); return !inFace([x, 1], o.x, o.y) }).sort((a, b) => far(a) - far(b))[0], 4]
}
const FRONTS: Tone[] = ['#f1e6cf', '#f1e6cf', '#e6d5b4', '#8fb9c4', '#f1e6cf', '#e8a77c', '#f1e6cf', '#c9d6c4', '#e6d5b4', '#e6c25c']
/** What color the front of one of them has. */
export const frontOf = (i: number, j: number) => FRONTS[(i * 7 + j * 3 + ((i * j) % 4)) % FRONTS.length]
// ---------- the finds ----------
export const FINDS = { across: 6, up: 3, foot: 1.7 } as const
export const findAt = (w: number, h: number, i: number) => { const [a, b] = [(w - 1.2) / FINDS.across, (h - FINDS.foot - 1) / FINDS.up]; const [u, v] = [i % FINDS.across, Math.floor(i / FINDS.across)]; return { x: -w / 2 + 0.6 + (u + 0.5) * a, y: FINDS.foot + (FINDS.up - 1 - v) * b, w: a, h: b } }
// ---------- the tank ----------
export const TANK = { r: 2.5, foot: 1.9, top: 9.8 } as const

export const LABWARE: Record<string, Ware> = {
  labgate: (w, h, d) => [
    flat([[-w * 0.46, -d / 2], [w * 0.46, -d / 2], [w * 0.4, d / 2], [-w * 0.4, d / 2]], [0, 0.5], NAVY, stop),
    ...hoop(0, GATE.y, GATE.r, 0.75, [-0.8, 0.8], CREAM, 40), ...hoop(0, GATE.y, GATE.r + 0.75, 0.3, [-0.55, 0.55], NAVY, 40), ...hoop(0, GATE.y, GATE.r - 0.08, 0.14, [-0.86, 0.86], ICE, 40),
    ...range(8).map((i): Part => { const a = (i * 45 + 22.5) * (Math.PI / 180); return ball(around(Math.cos(a) * (GATE.r + 0.42), 0.4), around(GATE.y + Math.sin(a) * (GATE.r + 0.42), 0.4), [0.65, 1], BRASS) }),
    ...[-1, 1].flatMap((k): Part[] => [box(around(k * 4.5, 1.5), [0, 3.4], [-1.1, 1.1], NAVY, stop), box(around(k * 4.5, 1.7), [3.4, 3.7], [-1.2, 1.2], BRASS), box(around(k * (GATE.r + 0.5), 0.6), [3.7, h * 0.5], [-0.4, 0.4], 'none', stop)]),
    box(around(3.95, 0.8), [2.3, 2.7], [1.1, 1.16], ICE),
  ],
  labbench: (w, h, d) => {
    const [rx, rz, top] = [w / 2, d / 2, 3.15]
    return [
      flat(oval(0, 0, rx * 0.74, rz * 0.7, 28), [0, 0.35], DEEP), flat(oval(0, 0, rx * 0.8, rz * 0.77, 28), [0.35, 0.5], GLOW, { bare: true }),
      flat(oval(0, 0, rx * 0.82, rz * 0.8, 28), [0.5, 2.5], CREAM), flat(oval(0, 0, rx * 0.835, rz * 0.82, 28), [1.7, 1.86], BRASS, { bare: true }), flat(oval(0, 0, rx * 0.86, rz * 0.85, 28), [2.5, 2.72], ICE, { bare: true }),
      flat(oval(0, 0, rx, rz, 28), [2.72, top], WARM), flat(oval(0, 0, rx * 0.9, rz * 0.87, 28), [top, top + 0.03], '#e3b47e', { bare: true }),
      box([-rx * 0.8, rx * 0.8], [0, top], [-rz * 0.72, rz * 0.72], 'none', stop), box([-rx * 0.52, rx * 0.52], [0, top], [-rz * 0.95, rz * 0.95], 'none', stop),
      // doors of brass handles all around the front
      ...[-3.2, -1.1, 1.1, 3.2].map((x) => box(around(x, 0.7), [2, 2.12], [rz * (Math.abs(x) > 2 ? 0.66 : 0.78), rz * (Math.abs(x) > 2 ? 0.72 : 0.83)], BRASS)),
      // the mast, and the wheel on it that everything hangs from
      round(around(0, 1.7), [top, top + 0.3], around(-1.4, 1.7), NAVY), round(around(0, 0.62), [top + 0.3, h - 0.5], around(-1.4, 0.62), CREAM), round(around(0, 0.86), [5.4, 5.7], around(-1.4, 0.86), BRASS), round(around(0, 2.1), [h - 0.6, h - 0.15], around(-1.4, 2.1), NAVY), round(around(0, 1.3), [h - 0.15, h], around(-1.4, 1.3), ICE),
      // what somebody was in the middle of
      box([-4.7, -3.5], [top, top + 0.55], [0.4, 1.7], RED), roll([-4.9, -3.3], [top + 0.55, top + 0.85], [0.8, 1.1], STEEL), box([-4.5, -3.7], [top + 0.55, top + 0.95], [1.3, 1.55], STEEL),
      ...paper(-1.6, top + 0.03, 1.9, 2.3, 1.6, 8, '#3f62a8'), ...paper(-1.5, top + 0.045, 1.9, 1.9, 0.05, 8, '#dfeaff'), ...paper(-1.7, top + 0.045, 2.2, 1.4, 0.05, 20, '#dfeaff'), ...paper(-1.2, top + 0.045, 1.6, 0.9, 0.05, 60, '#dfeaff'),
      round(around(1.9, 1.9), [top, top + 0.22], around(1.3, 1.9), NAVY), round(around(1.9, 1.5), [top + 0.22, top + 0.3], around(1.3, 1.5), ICE),
      ...mug(4, top, 1.5), box([3, 3.7], [top, top + 0.12], [2.1, 2.5], '#f4c542', { turn: 12 }), roll([0.1, 0.9], [top, top + 0.12], [2.7, 2.82], RED), box([-3.2, -2.5], [top, top + 0.3], [-2.2, -1.5], NAVY, { turn: 20 }), box([-3.1, -2.6], [top + 0.3, top + 0.34], [-2.1, -1.6], ICE, { turn: 20 }),
      ...books([-5, -3.4], top, [-1.5, -0.7], 0.9, 5),
    ]
  },
  labdrawers: (w, h, d) => [
    box([-w / 2, w / 2], [0, 0.7], [-d / 2, d / 2 - 0.3], DEEP, stop), box([-w / 2, w / 2], [0.7, h - 1.1], [-d / 2, d / 2 - 0.5], NAVY, stop), box([-w / 2 - 0.1, w / 2 + 0.1], [h - 1.1, h - 0.7], [-d / 2, d / 2], BRASS),
    box([-w / 2, w / 2], [h - 0.7, h], [-d / 2, d / 2 - 0.5], CREAM), box([-w / 2 + 0.4, w / 2 - 0.4], [0.72, 0.86], [d / 2 - 0.5, d / 2 - 0.4], GLOW, { bare: true }),
    ...[-1, 1].map((k) => box(around(k * (w / 2 - 0.35), 0.7), [0.7, h - 1.1], [-d / 2, d / 2 - 0.2], CREAM, stop)),
    // the two rails that the arm runs on
    roll([-w / 2 + 0.1, w / 2 - 0.1], [h - 0.62, h - 0.42], [d / 2 - 0.1, d / 2 + 0.1], STEEL), roll([-w / 2 + 0.1, w / 2 - 0.1], [0.36, 0.56], [d / 2 - 0.1, d / 2 + 0.1], STEEL),
    ...range(DRAWERS.up).flatMap((j) => range(DRAWERS.across).flatMap((i): Part[] => { const o = drawerAt(w, h, i, j); const z = d / 2 - 0.5; return [box(around(o.x, o.w), around(o.y, o.h), [z, z + 0.12], frontOf(i, j)), box(around(o.x, 0.62), [o.y - 0.1, o.y + 0.02], [z + 0.12, z + 0.26], BRASS), box(around(o.x, 0.8), [o.y + 0.14, o.y + 0.38], [z + 0.12, z + 0.14], '#fdf8ea', { bare: true })] })),
  ],
  labfinds: (w, h, d) => [
    box([-w / 2, w / 2], [0, 0.9], [-d / 2, d / 2], DEEP, stop), box([-w / 2, w / 2], [0.9, h], [-d / 2, -d / 2 + 0.4], '#4a5590', stop), box([-w / 2, w / 2], [0.9, h], [-d / 2, d / 2 - 0.4], 'none', stop),
    box([-w / 2 - 0.1, w / 2 + 0.1], [h - 0.5, h], [-d / 2, d / 2], BRASS), ...[-1, 1].map((k) => box(around(k * (w / 2 - 0.3), 0.6), [0.9, h - 0.5], [-d / 2, d / 2 - 0.1], CREAM)),
    ...range(FINDS.up).flatMap((j): Part[] => { const y = findAt(w, h, j * FINDS.across).y; return [box([-w / 2 + 0.6, w / 2 - 0.6], [y - 0.24, y], [-d / 2 + 0.4, d / 2 - 0.2], WARM), box([-w / 2 + 0.6, w / 2 - 0.6], [y - 0.36, y - 0.24], [d / 2 - 0.7, d / 2 - 0.45], GLOW, { bare: true })] }),
    // under each glass a foot and a card, whether there is something on it or not
    ...range(FINDS.up * FINDS.across).flatMap((i): Part[] => { const o = findAt(w, h, i); return [round(around(o.x, 2), [o.y, o.y + 0.22], around(0.15, 2), NAVY), box(around(o.x, 1.1), [o.y + 0.02, o.y + 0.2], [1.14, 1.18], '#fdf8ea')] }),
  ],
  labmachine: (w, _, d) => [
    // the ring stands at the back, in the middle, and the Still in front of its left foot. All of it is drawn where they live: game/lab/labring.ts
    flat([[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2 - 3], [w / 2 - 4, d / 2], [-w / 2 + 4, d / 2], [-w / 2, d / 2 - 3]], [0, 0.4], NAVY),
    flat([[-w / 2 + 0.6, -d / 2 + 0.4], [w / 2 - 0.6, -d / 2 + 0.4], [w / 2 - 0.6, d / 2 - 3.2], [w / 2 - 4.2, d / 2 - 0.5], [-w / 2 + 4.2, d / 2 - 0.5], [-w / 2 + 0.6, d / 2 - 3.2]], [0.4, 0.55], '#5a669c'),
    ...hoop(0, 11, 8.7, 1.9, [-4.4, -2.6], '#8fa4b8', 30), ...[-1, 1].map((k) => box(around(k * 8, 4), [0.55, 7], [-5.2, -1.6], NAVY, stop)),
    turnedOut(([[0, 1.2], [3.6, 1.2], [4.2, 2.2], [4.4, 3.8], [3.9, 5.6], [2.6, 7.2], [1.4, 8.4], [1, 9.6], [1.3, 10.8], [0.6, 11.8], [0, 12]] as Point[]).map(([r, y]): Point => [r * 0.73, 0.55 + (y - 0.55) * 0.73]), COPPER, [STILL.u, STILL.z]),
    round(around(STILL.u, 6.8), [0.55, 1.2], around(STILL.z, 6.8), DEEP, stop), round(around(CASK.u, 2.3), [0.55, 3.6], around(CASK.z, 2.3), WARM, stop),
  ],
  labtubes: (w, _, d) => [
    box([-w / 2, w / 2], [0, 0.35], [-d / 2, d / 2], DEEP, stop), box([-w / 2, w / 2], [0.35, 12.6], [-d / 2, -d / 2 + 0.2], NAVY, stop),
    ...TUBES.flatMap(({ u }) => [round(around(u, 1.6), [0.35, TUBE.from], around(TUBE.z, 1.6), NAVY, stop), round(around(u, 1.5), [TUBE.from, TUBE.to], around(TUBE.z, 1.5), '#aeb9c9'), round(around(u, 1.7), [TUBE.to, TUBE.to + 0.5], around(TUBE.z, 1.7), BRASS)]),
    box(around(DESK.u, DESK.w), [0.35, DESK.top - 0.25], around(DESK.z, DESK.d), NAVY, stop), box(around(DESK.u, DESK.w + 0.3), [DESK.top - 0.25, DESK.top], around(DESK.z, DESK.d + 0.3), BRASS),
    ...TUBES.map((_, i) => round(around(tapAt(i), 0.5), [DESK.top, DESK.top + 1.9], around(DESK.z, 0.5), '#aeb9c9')),
  ],
  labjar: (w, h, d) => [
    // a shelf in the wall, with a lamp over it, and next to it a chair for whoever reads to her
    box([-w / 2, w / 2], [2.7, 3.05], [-d / 2, d / 2], WARM, stop), ...[-1, 1].flatMap((k): Part[] => [box(around(k * (w / 2 - 0.5), 0.35), [0, 2.7], [-d / 2, d / 2 - 0.3], CREAM, stop)]), box([-w / 2, w / 2], [0.7, 0.9], [-d / 2, d / 2 - 0.3], WARM),
    box([-w / 2, w / 2], [3.05, h], [-d / 2, -d / 2 + 0.15], '#4a5590'), ...hoop(0, 5.3, 2.1, 0.22, [-d / 2 + 0.15, -d / 2 + 0.3], BRASS, 30), sheet(oval(0, 5.3, 2.1, 2.1, 30), [-d / 2 + 0.15, -d / 2 + 0.18], '#5d6aa8', { bare: true }),
    pipe(curve([w / 2 - 0.7, 3.05, -0.7], [w / 2 - 0.4, 8.8, -0.7], [0.5, 8.2, 0.1]), 0.09, BRASS), turnedOut([[1.05, 7.3], [0.4, 8.1], [0.12, 8.3]], RED, [0.4, 0.1], 18), turnedOut([[0, 7.25], [0.42, 7.35], [0.42, 7.6], [0, 7.9]], GLOW, [0.4, 0.1], 12, 60, { bare: true }),
    ...books([-w / 2 + 0.3, -w / 2 + 1.6], 0.9, [-d / 2 + 0.2, 0.4], 1.2, 9), ...books([0.4, 1.9], 0.9, [-d / 2 + 0.2, 0.4], 1.3, 4), ...mug(-2.3, 3.05, 0.5, TEAL), ...paper(2.1, 3.05, 0.5, 0.8, 0.6, 12),
    round(around(0, 2.2), [3.05, 3.2], around(0.1, 2.2), BRASS),
  ],
  labtank: (w, h, d) => {
    const { r, foot, top } = TANK
    return [
      round([-w / 2, w / 2], [0, 0.6], [-d / 2, d / 2], DEEP, stop), turnedOut([[w * 0.45, 0.6], [w * 0.43, 1.2], [r + 0.2, foot - 0.2], [r + 0.2, foot]], CREAM, [0, 0], 26), round([-w / 2 + 0.2, w / 2 - 0.2], [0.62, 0.78], [-d / 2 + 0.2, d / 2 - 0.2], ICE, { bare: true }),
      round(around(0, r * 2 + 0.5), [foot, foot + 0.3], around(0, r * 2 + 0.5), BRASS), round(around(0, r * 2 + 0.5), [top - 0.3, top], around(0, r * 2 + 0.5), BRASS),
      turnedOut([[r + 0.2, top], [r + 0.3, top + 0.6], [r - 0.4, top + 1.3], [1, h - 0.4], [0, h - 0.3]], CREAM, [0, 0], 26), round(around(0, 0.8), [h - 0.4, h], around(0, 0.8), NAVY),
      ...[45, 135, 225, 315].map((a) => { const g = (a * Math.PI) / 180; return round(around(Math.cos(g) * (r + 0.1), 0.26), [foot, top], around(Math.sin(g) * (r + 0.1), 0.26), BRASS) }),
      round(around(0, r * 2), [foot, top], around(0, r * 2), 'none', stop), box([-0.9, 0.9], [1.05, 1.65], [r + 0.2, r + 0.42], NAVY), box([-0.7, 0.7], [1.17, 1.53], [r + 0.42, r + 0.46], '#fdf8ea'),
      pipe(curve([w * 0.4, 0.5, 0], [w * 0.62, 6, 0], [1.2, h - 0.7, 0]), 0.22, COPPER),
    ]
  },
  labscreens: (w, h, d) => [
    // a desk that goes around whoever sits at it, and a heap of screens that somebody keeps adding to
    flat([[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [w / 2 - 2.4, d / 2], [w / 2 - 3.6, 0.6], [-w / 2 + 3.6, 0.6], [-w / 2 + 2.4, d / 2], [-w / 2, d / 2]], [2.6, 2.9], WARM), box([-w / 2 + 0.3, w / 2 - 0.3], [0, 2.6], [-d / 2 + 0.2, 0.2], CREAM, stop), box([-w / 2 + 0.3, w / 2 - 0.3], [0.2, 0.34], [0.2, 0.26], ICE, { bare: true }),
    ...[-1, 1].flatMap((k): Part[] => [box(around(k * (w / 2 - 1.3), 1.9), [0, 2.6], [0, d / 2 - 0.2], NAVY, stop), ...[0.5, 1.2, 1.9].map((y) => box(around(k * (w / 2 - 1.3), 0.6), [y, y + 0.1], [d / 2 - 0.2, d / 2 - 0.08], BRASS))]),
    ...SCREENS.flatMap(([x, y, sw, sh, z]): Part[] => [soft(around(x, sw), [y, y + sh], [z - 1.4, z], CREAM), box(around(x, sw - 0.4), [y + 0.35, y + sh - 0.2], [z, z + 0.03], INKY), box(around(x + sw / 2 - 0.5, 0.22), [y + 0.1, y + 0.24], [z, z + 0.05], RED), box(around(x, sw * 0.4), [y - 0.14, y], [z - 1, z - 0.4], NAVY)]),
    box([-1.6, 1.4], [2.9, 3.02], [-0.1, 0.55], NAVY), box([-1.45, 1.25], [3.02, 3.06], [0, 0.45], CREAM), ...mug(-4.4, 2.9, 0.9, '#f4c542'), ...mug(-5.1, 2.9, 1.3, TEAL), ...paper(4.6, 2.9, 1.1, 1.1, 0.8, 15), ...paper(4.8, 2.915, 1, 1.1, 0.8, -8), box([2, 2.35], [2.9, 3.05], [0, 0.4], RED),
    // a dish, for what comes in
    pipe([[w / 2 - 1.3, h - 2, -1.2], [w / 2 - 1.3, h - 0.9, -1.2]], 0.1, STEEL), turnedOut([[0, h - 1], [0.9, h - 0.8], [1.4, h - 0.3]], CREAM, [w / 2 - 1.3, -1.2], 18),
  ],
  labkettle: (w, h, d) => [
    box([-w / 2, w / 2], [0.3, 2.9], [-d / 2, d / 2 - 0.15], TEAL, stop), box([-w / 2, w / 2], [0, 0.3], [-d / 2, d / 2 - 0.4], DEEP), box([-w / 2 - 0.1, w / 2 + 0.1], [2.9, 3.1], [-d / 2, d / 2], WARM), ...[-1.75, 0, 1.75].flatMap((x): Part[] => [box(around(x, 1.6), [0.5, 2.7], [d / 2 - 0.15, d / 2 - 0.08], '#54b3b0'), box(around(x + 0.5, 0.12), [1.6, 2.2], [d / 2 - 0.08, d / 2 + 0.05], BRASS)]),
    // a basin on the left, and a plate that has been warm since the fifties
    box([-2.3, -0.7], [3.1, 3.16], [-0.8, 0.7], STEEL), box([-2.15, -0.85], [3.161, 3.17], [-0.65, 0.55], '#5f7086'), pipe(curve([-1.5, 3.1, -0.85], [-1.5, 5, -0.9], [-1.5, 4.2, -0.1]), 0.09, BRASS), round(around(1.3, 1.3), [3.1, 3.2], around(0, 1.3), INKY), round(around(1.3, 0.9), [3.2, 3.22], around(0, 0.9), ROSE, { bare: true }),
    // a shelf with cups on hooks
    box([-w / 2, w / 2], [5.3, 5.45], [-d / 2, -d / 2 + 0.9], WARM), ...[-1, 1].map((k) => box(around(k * (w / 2 - 0.2), 0.2), [3.1, h], [-d / 2, -d / 2 + 0.2], CREAM)), ...[-1.9, -1.1, -0.3].flatMap((x, i) => mug(x, 5.45, -0.65, ([RED, '#f4c542', NAVY] as Tone[])[i])), ...bottle(0.7, 5.45, -0.65, 0.22, 0.85, '#8a4a1c'), ...bottle(1.4, 5.45, -0.65, 0.26, 0.7, '#cfe0a0'), ...bottle(2.1, 5.45, -0.65, 0.2, 0.95, '#e8d8b0'),
  ],
  labboard: (w, h, d) => [
    ...[-1, 1].flatMap((k): Part[] => [box(around(k * (w / 2 - 0.3), 0.3), [0.4, h], around(0, 0.3), WARM, stop), box(around(k * (w / 2 - 0.3), 0.36), [0.3, 0.6], [-d / 2, d / 2], WARM), ...[-1, 1].map((z) => roll(around(k * (w / 2 - 0.3), 0.2), [0, 0.4], around(z * (d / 2 - 0.2), 0.4), INKY))]),
    box([-w / 2 + 0.5, w / 2 - 0.5], [2.3, h - 0.2], around(0, 0.3), '#2f5b52', stop), ...[[2.1, 2.35], [h - 0.35, h - 0.1]].map(([a, b]) => box([-w / 2 + 0.45, w / 2 - 0.45], [a, b], around(0, 0.45), WARM)), box([-1.6, 1.4], [2.35, 2.45], [0.2, 0.65], WARM), ...[-1.2, -0.4, 0.5].map((x, i) => roll([x, x + 0.4], [2.45, 2.55], [0.35, 0.45], (['#fdf8ea', '#ffe08a', '#ffb0c0'] as Tone[])[i])),
    // a door that opens into a door, a sum, and something that was crossed out
    ...[1, 0.72, 0.5, 0.34].flatMap((k, i) => line(oval(-2.2 + i * 0.12, 5.2, 1.7 * k, 1.9 * k, 22), true)),
    ...[7.2, 6.6, 6, 5.4].flatMap((y, i) => [box([0.6, 1.7 + some(i) * 2.2], [y, y + 0.07], [0.15, 0.17], '#e9f2ea', { bare: true }), box([0.6, 1.1], [y - 0.22, y - 0.16], [0.15, 0.17], '#e9f2ea', { bare: true })]), ...line([[0.7, 4.6], [3.6, 3.3]]), ...line([[0.7, 3.3], [3.6, 4.6]]),
    box([2.6, 3.7], [6.9, 7.9], [0.15, 0.18], '#ffe08a', { turn: 0 }),
  ],
  labdesk: (w, h, d) => [
    box([-w / 2, w / 2], [2.7, 2.95], [-d / 2, d / 2], WARM, stop), ...[-1, 1].map((k) => box(around(k * (w / 2 - 0.8), 1.4), [0, 2.7], [-d / 2 + 0.1, d / 2 - 0.2], NAVY, stop)),
    // a hatch, half done, on a stand, and the plans for it
    ...hoop(-1.2, 4.4, 1.05, 0.3, [-0.5, -0.2], STEEL, 24), box([-2.2, -0.2], [2.95, 3.1], [-0.7, 0], INKY), ...range(5).map((i): Part => { const a = (i * 72 * Math.PI) / 180; return sheet([[-1.2 + Math.cos(a) * 1.05, 4.4 + Math.sin(a) * 1.05], [-1.2 + Math.cos(a + 1.1) * 1.05, 4.4 + Math.sin(a + 1.1) * 1.05], [-1.2 + Math.cos(a + 0.9) * 0.35, 4.4 + Math.sin(a + 0.9) * 0.35]], [-0.4, -0.34], '#5f7086') }),
    ...paper(1.6, 2.95, 0.4, 1.8, 1.2, 10, '#3f62a8'), ...paper(1.6, 2.965, 0.4, 1.3, 0.05, 30, '#dfeaff'), ...paper(1.8, 2.965, 0.6, 0.9, 0.05, -20, '#dfeaff'), ...books([1.6, 3], 2.95, [-1.3, -0.5], 1, 2), ...mug(0.5, 2.95, 0.9, TEAL),
    round(around(2.9, 0.5), [2.95, 3.05], around(0.9, 0.5), RED), pipe(curve([2.9, 3, 0.9], [3.2, 5.6, 0.9], [2.1, 5.2, 0.5]), 0.06, RED), turnedOut([[0.5, 4.8], [0.15, 5.4], [0, h]], RED, [2.1, 0.5], 14), round(around(2.1, 0.5), [4.82, 4.9], around(0.5, 0.5), GLOW, { bare: true }),
  ],
  labplant: (w, h) => [
    turnedOut([[0.8, 0], [1.05, 0.9], [1.2, 1.8], [1.05, 1.8], [0.95, 1.55], [0, 1.55]], CREAM, [0, 0], 18), box([-1, 1], [0, 1.8], [-1, 1], 'none', stop), round(around(0, 2.14), [0.9, 1.06], around(0, 2.14), BRASS, { bare: true }),
    ...range(11).map((i): Part => { const a = i * 2.4; const [l, y] = [0.9 + (i % 4) * 0.24, h * (0.5 + (i % 5) * 0.12)]; const [c, s] = [Math.cos(a), Math.sin(a)]; const p = (k: number, side: number): [number, number, number] => [c * l * k - s * side, 1.5 + (y - 1.5) * Math.sin(k * 1.75), s * l * k + c * side]; const q = [p(0.05, 0.06), p(0.45, 0.42), p(0.8, 0.36), p(1.15, 0), p(0.8, -0.36), p(0.45, -0.42), p(0.05, -0.06)]; return { form: 'mesh', x: [-w / 2, w / 2], y: [1.5, h], z: [-w / 2, w / 2], tone: i % 3 ? '#4f9e63' : '#7cc46a', faces: [[q[0], q[1], q[5], q[6]], [q[1], q[2], q[4], q[5]], [q[2], q[3], q[4]]], lines: [[p(0.05, 0), p(0.45, 0), p(0.8, 0), p(1.15, 0)], [...q, q[0]]], bare: true } }),
  ],
  labcrates: (w, h, d) => [
    box([-w / 2, 0.2], [0, 2.6], [-d / 2, d / 2 - 0.6], WARM, stop), box([-w / 2, 0.2], [1.1, 1.4], [d / 2 - 0.6, d / 2 - 0.54], '#b97f4a'), box([0.5, w / 2], [0, 1.9], [-d / 2 + 0.4, d / 2], TEAL, stop), box([0.5, w / 2], [0.8, 1.1], [d / 2, d / 2 + 0.05], CREAM), box([-w / 2 + 0.3, 0.1], [2.6, 4.4], [-d / 2 + 0.2, 1], CREAM, { turn: 7, stop: true }), box([-w / 2 + 0.9, -0.5], [3.1, 3.7], [1, 1.05], RED, { turn: 7 }),
    round(around(1.5, 1.2), [1.9, 3.1], around(0.2, 1.2), NAVY), round(around(1.5, 0.8), [3.1, 3.2], around(0.2, 0.8), ICE, { bare: true }), pipe(curve([-1.2, 4.4, 0], [-0.8, h + 0.6, 0.4], [0.6, 3.4, 1.2]), 0.12, '#f4c542'),
  ],
}
/** The five screens: x, y, width, height, and how far to the front. */
export const SCREENS: [x: number, y: number, w: number, h: number, z: number][] = [[-3.9, 3.04, 3.4, 2.7, -0.5], [0, 3.04, 3.9, 3, -0.7], [3.9, 3.04, 3.2, 2.5, -0.4], [-2.1, 6, 3.1, 2.3, -0.8], [1.6, 6.2, 3.4, 2.6, -0.6]]
/** A line of chalk. */
function line(side: Point[], closed = false): Part[] {
  return (closed ? side : side.slice(0, -1)).map((a, i) => { const b = side[(i + 1) % side.length]; const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; const [u, v] = [(-(b[1] - a[1]) / l) * 0.035, ((b[0] - a[0]) / l) * 0.035]; return sheet([[a[0] + u, a[1] + v], [b[0] + u, b[1] + v], [b[0] - u, b[1] - v], [a[0] - u, a[1] - v]], [0.15, 0.17], '#e9f2ea', { bare: true }) })
}
