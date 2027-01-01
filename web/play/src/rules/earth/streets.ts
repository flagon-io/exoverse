/** What streets are called: on the signs at their corners, and for whoever wants to know where they are. */
import type { Point } from '../home/plan'
import type { Road } from './tile'

const SHORT: Record<string, string> = {
  STREET: 'ST', AVENUE: 'AVE', DRIVE: 'DR', ROAD: 'RD', LANE: 'LN', BOULEVARD: 'BLVD', COURT: 'CT', CIRCLE: 'CIR', PARKWAY: 'PKWY', HIGHWAY: 'HWY', PLACE: 'PL', TERRACE: 'TER', COVE: 'CV', SQUARE: 'SQ',
  NORTH: 'N', SOUTH: 'S', EAST: 'E', WEST: 'W', FREEWAY: 'FWY', EXPRESSWAY: 'EXPY',
}
/** The way it is on a sign: short, and in capitals. Null if it is in letters that we can't write. */
export function signed(name: string): string | null {
  const words = name.normalize('NFD').replace(/[̀-ͯ'’]/g, '').replace(/ß/g, 'ss').toUpperCase().split(/\s+/).filter(Boolean)
  // a direction at the front is short, but a street that is called North keeps its name
  const text = words.map((w, i) => (words.length > 1 && (i > 0 || /^(NORTH|SOUTH|EAST|WEST)$/.test(w)) ? (SHORT[w] ?? w) : w)).join(' ')
  return text.length < 25 && /^[A-Z0-9 .&-]+$/.test(text) ? text : null
}

export type Corner = { at: Point; /** Each with the way along its street, in degrees clockwise from the x axis. */ names: [text: string, turn: number][] }
const drives = (r: Road) => !!r.name && !r.over && (r.kind === 'street' || r.kind === 'main')
/** Where a sign goes: at the corner of two streets that are called something else, one for each crossing. own: those that this piece of the map answers for. */
export function corners(own: Road[], all: Road[]): Corner[] {
  const nodes = new Map<string, { at: Point; ways: { name: string; to: Point; half: number }[] }>()
  const mine = new Set(own.filter(drives).flatMap((r) => r.line.map((p) => p.join())))
  for (const r of all) if (drives(r)) r.line.forEach((at, i) => {
    const key = at.join()
    if (!mine.has(key)) return
    const n = nodes.get(key) ?? { at, ways: [] }
    nodes.set(key, n)
    for (const q of [r.line[i - 1], r.line[i + 1]]) {
      const l = q ? Math.hypot(q[0] - at[0], q[1] - at[1]) : 0
      if (l > 1) n.ways.push({ name: r.name!, to: [(q[0] - at[0]) / l, (q[1] - at[1]) / l], half: r.width / 2 })
    }
  })
  const out: Corner[] = []
  for (const { at, ways } of nodes.values()) {
    const a = ways[0]
    const b = ways.find((w) => a && w.name !== a.name && Math.abs(w.to[0] * a.to[1] - w.to[1] * a.to[0]) > 0.35)
    if (!a || !b) continue
    // out of both streets, which takes longer the more slanted they meet
    const slant = Math.abs(a.to[0] * b.to[1] - a.to[1] * b.to[0])
    const [u, v] = [(b.half + 5) / slant, (a.half + 5) / slant]
    const p: Point = [at[0] + a.to[0] * u + b.to[0] * v, at[1] + a.to[1] * u + b.to[1] * v]
    // where the two halves of a wide street cross another, one sign is enough
    if (out.some((o) => Math.hypot(o.at[0] - p[0], o.at[1] - p[1]) < 90)) continue
    const names = [a, b].flatMap((w): Corner['names'] => { const text = signed(w.name); return text ? [[text, (Math.atan2(w.to[1], w.to[0]) * 180) / Math.PI]] : [] })
    if (names.length) out.push({ at: p, names })
  }
  return out
}

/** The street that somebody is on, or the closest one. on: whether they are on it and not next to it. */
export function streetAt(roads: Iterable<Road>, x: number, z: number, reach = 400): { name: string; on: boolean } | null {
  let best: { name: string; far: number } | null = null
  for (const r of roads) {
    if (!r.name || r.kind === 'walk') continue
    for (let i = 1; i < r.line.length; i++) {
      const [[a, b], [c, d]] = [r.line[i - 1], r.line[i]]
      if (Math.min(a, c) - reach > x || Math.max(a, c) + reach < x || Math.min(b, d) - reach > z || Math.max(b, d) + reach < z) continue
      const [p, q] = [c - a, d - b]
      const k = Math.max(0, Math.min(1, ((x - a) * p + (z - b) * q) / (p * p + q * q || 1)))
      const far = Math.max(0, Math.hypot(x - a - p * k, z - b - q * k) - r.width / 2)
      if (far < Math.min(reach, best?.far ?? Infinity)) best = { name: r.name, far }
    }
  }
  return best && { name: best.name, on: best.far < 8 }
}
/** The next street that crosses the one somebody is at, as the lower half of a sign at a corner has it. */
export function crossingAt(roads: Iterable<Road>, name: string, x: number, z: number, reach = 700): string | null {
  const named = [...roads].filter((r) => r.name && r.kind !== 'walk')
  const mine = named.filter((r) => r.name === name)
  let best: { name: string; far: number } | null = null
  for (const r of named) {
    if (r.name === name) continue
    for (const [a, b] of r.line) {
      const far = Math.hypot(a - x, b - z)
      // two streets that meet have a point in common there
      if (far < Math.min(reach, best?.far ?? Infinity) && mine.some((m) => m.line.some(([c, d]) => Math.abs(c - a) < 3 && Math.abs(d - b) < 3))) best = { name: r.name!, far }
    }
  }
  return best?.name ?? null
}
/** Where on earth, the way it is written on a map. */
export const tellSpot = ({ lat, lon }: { lat: number; lon: number }) => `${Math.abs(lat).toFixed(5)}° ${lat < 0 ? 'S' : 'N'}, ${Math.abs(lon).toFixed(5)}° ${lon < 0 ? 'W' : 'E'}`
