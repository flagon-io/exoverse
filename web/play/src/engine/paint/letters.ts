/** Letters for signs: a few straight strokes each, on a grid of four by six, broad enough to read from a car. */
import type { Color } from 'three'
import type { Point } from '@/rules/home/plan'
import type { Corner, Solid } from './solid'

/** Strokes from corner to corner; each number is a spot, first across from 0 to 4 and then up from 0 to 6. */
const STROKES: Record<string, string> = {
  '’': '26 14', '!': '26 22|20 21', '?': '05 16 36 45 44 23 22|20 21', '/': '00 46', $: '45 36 16 05 04 13 33 42 41 30 10 01|26 20',
  A: '00 04 26 44 40|02 42', B: '00 06 36 45 44 33 03|33 42 41 30 00', C: '45 36 16 05 01 10 30 41', D: '00 06 26 44 42 20 00', E: '46 06 00 40|03 33', F: '46 06 00|03 33', G: '45 36 16 05 01 10 30 41 43 23', H: '00 06|40 46|03 43', I: '20 26', J: '46 41 30 10 01', K: '00 06|46 03 40',
  L: '06 00 40', M: '00 06 23 46 40', N: '00 06 40 46', O: '10 01 05 16 36 45 41 30 10', P: '00 06 36 45 44 33 03', Q: '10 01 05 16 36 45 41 30 10|22 40', R: '00 06 36 45 44 33 03|23 40', S: '45 36 16 05 04 13 33 42 41 30 10 01', T: '06 46|26 20', U: '06 01 10 30 41 46', V: '06 20 46', W: '06 10 23 30 46', X: '00 46|06 40', Y: '06 23 46|23 20', Z: '06 46 00 40',
  '&': '40 04 05 16 25 24 01 10 20 42', '-': '13 33', '.': '10 11', '0': '10 01 05 16 36 45 41 30 10', '1': '04 26 20|10 30', '2': '05 16 36 45 44 00 40', '4': '30 36 02 42', '5': '46 06 03 33 42 41 30 10 01', '6': '45 36 16 05 01 10 30 41 42 33 03', '7': '06 46 10', '8': '13 04 05 16 36 45 44 33 13 02 01 10 30 41 42 33', '9': '43 13 04 05 16 36 45 41 30 10', '3': '05 16 36 45 44 33 42 41 30 10 01|33 13',
}
const wideOf = (c: string) => (c === ' ' ? 2.6 : c === 'I' || c === '.' ? 2.4 : 5.6)
/** How wide a line of letters is, for letters one foot high. */
export const lengthOf = (text: string) => ([...text].reduce((w, c) => w + wideOf(c), 0) - 1.6) / 6

/** Whether there is a letter for all of it. */
export const known = (text: string) => [...text].every((c) => c === ' ' || STROKES[c])

/** Writes a line around the middle of a face. place: a spot on that face, from there to the right and up. */
export function write(s: Solid, text: string, high: number, color: Color, place: (u: number, v: number) => Corner, bold = 0.55) {
  const unit = high / 6
  const half = unit * bold
  let x = (-lengthOf(text) * high) / 2
  for (const c of text) {
    const off = c === 'I' || c === '.' ? -1.2 : 0
    for (const stroke of (STROKES[c] ?? '').split('|')) {
      const q = stroke.split(' ').filter(Boolean).map((p): Point => [x + (+p[0] + off) * unit, (+p[1] - 3) * unit])
      q.slice(1).forEach(([u, v], i) => {
        const [a, b] = q[i]
        const l = Math.hypot(u - a, v - b) || 1
        const [dx, dy] = [((u - a) / l) * half, ((v - b) / l) * half]
        // a little past both ends, so that the corners are full
        const k = 0.8
        const corners = [[a - dx * k - dy, b - dy * k + dx], [a - dx * k + dy, b - dy * k - dx], [u + dx * k + dy, v + dy * k - dx], [u + dx * k - dy, v + dy * k + dx]].map(([p, r]) => place(p, r))
        s.triangles([corners[0], corners[1], corners[2], corners[0], corners[2], corners[3]], color)
      })
    }
    x += wideOf(c) * unit
  }
}
