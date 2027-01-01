/**
 * What one side of a wall is painted and made of, where that isn't like the rest of its room or of the house. In the form it belongs to its
 * wall, as `left` or `right` of whoever goes along it, so it goes wherever the wall goes. The game gets it as a line along the middle of
 * the wall, with the painted side at its left. internal/form/compile.go does the same.
 */
import type { Skin } from './form'
import type { Floor, Plan, Point } from './plan'

/** What it can be made of, and the color of each if nobody picks one. null: like the walls around it. */
export const SKINS: Record<NonNullable<Skin['made']>, { name: string; color: string | null }> = {
  paint: { name: 'Smooth paint', color: null }, plaster: { name: 'Plaster', color: null }, paper: { name: 'Wallpaper', color: '#cfe0c8' }, boards: { name: 'Boards', color: null }, planks: { name: 'Wood planks', color: '#a8744a' }, shingles: { name: 'Shingles', color: '#8a9a94' },
  brick: { name: 'Brick', color: '#b5694c' }, stone: { name: 'Cut stone', color: '#d8cdb8' }, tile: { name: 'Tiles', color: '#f4f1e8' }, concrete: { name: 'Concrete', color: '#b7b2a8' },
}
export type Laid = NonNullable<Plan['house']['skins']>[number]
/** What is on a wall there: p on the middle of it, out the way that side looks. floor: null for whichever is the highest. */
export function skinAt(skins: Laid[] | undefined, floor: string | null, p: Point, out: Point): Laid | undefined {
  const rank = (f: Floor) => ['base', 'main', 'up'].indexOf(f)
  return skins?.filter(([f, a, b]) => {
    const long = Math.hypot(b[0] - a[0], b[1] - a[1])
    const [u, v] = [(b[0] - a[0]) / long, (b[1] - a[1]) / long]
    const [x, z] = [p[0] - a[0], p[1] - a[1]]
    const k = x * u + z * v
    return (floor === null || f === floor) && k > -0.3 && k < long + 0.3 && Math.abs(x * v - z * u) < 0.12 && out[0] * v - out[1] * u > 0.95
  }).sort((s, t) => rank(t[0]) - rank(s[0]))[0]
}
