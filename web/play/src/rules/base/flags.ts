/** Flags that people make up themselves: a cut, a pattern in up to three colors, and a sign on it. */
import { z } from './zod'

export const SHAPES = { square: 'Straight', swallow: 'Swallowtail', pennant: 'Pennant', banner: 'Long' } as const
export const PATTERNS = { plain: 'Plain', bands: 'Bands', bars: 'Bars', half: 'Halves', slash: 'Slash', cross: 'Cross', wedge: 'Wedge', checks: 'Checks', rays: 'Rays', frame: 'Frame' } as const
export const SIGNS = { none: 'Nothing', planet: 'Planet', portal: 'Portal', star: 'Star', flask: 'Flask', house: 'House', rocket: 'Rocket', mug: 'Mug', bolt: 'Bolt', skull: 'Skull', heart: 'Heart', eye: 'Eye' } as const
export const DYES = ['#f4f1e8', '#1d1b2e', '#8a8fa8', '#d5402f', '#f0803c', '#ffd23f', '#58c14a', '#8dfc5a', '#35d0c4', '#7cc8ff', '#3558a8', '#6a4fd0', '#b25cff', '#ff7ab5', '#6b4a38', '#d9ccae']
const names = <T extends string>(o: Record<T, unknown>) => z.enum(Object.keys(o) as [T, ...T[]])
const dye = z.string().regex(/^#[0-9a-f]{6}$/)
export const FLAG = z.strictObject({ shape: names(SHAPES), pattern: names(PATTERNS), sign: names(SIGNS), /** The cloth, what is on it, and the sign. */ colors: z.tuple([dye, dye, dye]) })
export type Flag = z.infer<typeof FLAG>
/** The one somebody starts with, in their own color. */
export const firstFlag = (color: string): Flag => ({ shape: 'square', pattern: 'plain', sign: 'planet', colors: [color, '#1d1b2e', '#f4f1e8'] })
/** One out of a hat. roll: from 0 to 1. */
export function anyFlag(roll: () => number): Flag {
  const of = <T,>(all: readonly T[]) => all[Math.floor(roll() * all.length)]
  const [a, b] = [of(DYES), of(DYES)]
  // a sign that can't be told from the cloth is no use to anybody
  const light = (c: string) => [1, 3, 5].reduce((n, i) => n + parseInt(c.slice(i, i + 2), 16), 0) / 765
  const seen = DYES.filter((c) => Math.abs(light(c) - light(a)) > 0.3 && c !== b)
  return { shape: of(Object.keys(SHAPES) as Flag['shape'][]), pattern: of(Object.keys(PATTERNS) as Flag['pattern'][]), sign: of(Object.keys(SIGNS).slice(1) as Flag['sign'][]), colors: [a, b === a ? of(seen) : b, of(seen)] }
}
