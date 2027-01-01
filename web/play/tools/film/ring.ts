/**
 * What makes a ring a portal: a piece of the blue glass, set into the stone at the top of it, and held there by two claws. A solid piece only ever opens
 * on its other half, so a ring goes to one place, and stays shut without it. docs/story.md, "The glass".
 */
import type { Mark } from '@/scene/kit/marks'
import type { V } from './studio'

const INK = '#2b2438'
/** at: the middle of the ring, r: how large it is, to the middle of its frame. glass: its color, or null where somebody has taken it out. */
export function keystone(m: Mark, [x, y, z]: V, r: number, stone: string, glass: string | null, claws = '#e0b050') {
  const k = Math.max(0.42, r * 0.2)
  const up = (a: number, b: number): [number, number] => [x + a * k, y + r + b * k]
  // one in from the frame, and wider at the top, so that it can't fall through
  m.cut([up(-0.62, -0.62), up(0.62, -0.62), up(1.02, 1.5), up(-1.02, 1.5)], z, 1.5 * k, stone)
  m.cut([up(-1.18, 1.42), up(1.18, 1.42), up(1.18, 1.72), up(-1.18, 1.72)], z, 1.7 * k, stone)
  m.cut([up(-0.44, -0.36), up(0.44, -0.36), up(0.72, 1.2), up(-0.72, 1.2)], z, 1.58 * k, INK)
  if (!glass) return m
  // rough all around, as it came out of the ground
  m.cut([up(-0.1, -0.3), up(0.36, -0.06), up(0.5, 0.66), up(0.16, 1.12), up(-0.38, 0.98), up(-0.52, 0.3)], z, 1.9 * k, glass)
  for (const s of [-1, 1]) m.sheen([up(-0.06, 0.02), up(0.16, 0.5), up(0.02, 0.92), up(-0.3, 0.74), up(-0.34, 0.34)], z + s * 0.96 * k, '#d4efff')
  for (const s of [-1, 1]) for (const [a, b] of [[-0.66, 0.92], [0.5, -0.12]] as const) m.bar([...up(a, b), z + s * 0.9 * k], [...up(a * 0.42, b * 0.6 + 0.16), z + s * 1.06 * k], 0.2 * k, claws)
  return m
}
