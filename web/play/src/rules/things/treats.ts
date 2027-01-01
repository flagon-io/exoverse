/** What nobody needs and everybody wants: the big things for the house and the yard that cost money (priced.ts). Shapes, as in furniture.ts. */
import { mesh, turnedOn } from '../home/fittings'
import type { Part, Tone } from '../home/furniture'
import { around, ball, box, oval, range, roll, round, sheet, soft, some, split, stop } from '../home/joinery'
import type { Point } from '../home/plan'

type Three = [x: number, y: number, z: number]
type Shape = (w: number, h: number, d: number) => Part[]
/** One of these in turn. */
const oneOf = (all: Tone[], k: number) => all[k % all.length]
const [STEEL, IRON, COAL, STONE, CREAM, OAK, CEDAR, GOLD] = ['steel', '#3a3a42', '#26252b', '#a49c90', '#f2ead8', 'wood:#a9743f', 'wood:#b8703d', '#e6b13a'] as const

/** A pole from one spot to another, thinner or thicker at its end, with so many sides. */
function pole(a: Three, b: Three, r: number, tone: Tone, end = r, n = 6, more: Partial<Part> = {}): Part {
  const way = b.map((v, i) => v - a[i]) as Three
  const long = Math.hypot(...way)
  const [x, y, z] = way.map((v) => v / long)
  const side: Three = Math.abs(y) > 0.9 ? [1, 0, 0] : [0, 1, 0]
  const cross = (p: Three, q: Three): Three => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]]
  const raw = cross(side, [x, y, z])
  const u = raw.map((v) => v / Math.hypot(...raw)) as Three
  const v = cross([x, y, z], u)
  const at = (c: Three, k: number, wide: number): Three => { const t = (k / n) * 2 * Math.PI; return [0, 1, 2].map((i) => c[i] + (u[i] * Math.cos(t) + v[i] * Math.sin(t)) * wide) as Three }
  return mesh([...range(n).map((k) => [at(a, k, r), at(a, k + 1, r), at(b, k + 1, end), at(b, k, end)]), range(n).map((k) => at(b, k, end)), range(n).map((k) => at(a, n - k, r))], tone, { crease: n > 6 ? 50 : 40, ...more })
}
/** Several spots in a row, joined. */
const wire = (all: Three[], r: number, tone: Tone): Part[] => all.slice(1).map((b, i) => pole(all[i], b, r, tone, r, 5, { bare: true }))
/** A ring lying flat. */
const hoop = (x: number, y: number, z: number, r: number, thick: number, tone: Tone, n = 18) => turnedOn([[r - thick, y - thick], [r + thick, y - thick], [r + thick, y + thick], [r - thick, y + thick], [r - thick, y - thick]], tone, [x, z], n, 1, { crease: 60 })
/** In the way as a whole, and not to be seen. */
const solid = (w: number, h: number, d: number): Part => box([-w / 2, w / 2], [0, h], [-d / 2, d / 2], 'none', stop)
const spin = (r: number, k: number, n: number): Point => [Math.cos((k / n) * 2 * Math.PI) * r, Math.sin((k / n) * 2 * Math.PI) * r]
/** A wheel that stands up and rolls to the front. */
const wheel = (x: number, r: number, z: number, tone: Tone, rim: Tone, thick = 0.18): Part[] => [roll(around(x, thick), [0, r * 2], around(z, r * 2), tone), roll(around(x, thick + 0.05), [r * 0.3, r * 1.7], around(z, r * 1.4), rim), roll(around(x, thick + 0.14), [r * 0.78, r * 1.22], around(z, r * 0.44), tone)]

export const TREATS: Record<string, Shape> = {
  firepit: (w, h, d) => {
    const n = 12
    return [
      round([-w * 0.38, w * 0.38], [0, h * 0.3], [-d * 0.38, d * 0.38], '#4a4541'),
      ...[0, 1].flatMap((row) => range(n).map((k) => box([w / 2 - 0.55, w / 2 - (k + row) % 3 * 0.03], [row * h * 0.46, (row + 1) * h * 0.46], [-w * 0.128, w * 0.128], oneOf(['#a49c90', '#8f877c', '#b3aa9c'], k * 2 + row), { turn: (k + row / 2) * (360 / n), ...(row && stop) }))),
      turnedOn([[w / 2 - 0.62, h * 0.92], [w / 2 + 0.04, h * 0.92], [w / 2 + 0.04, h], [w / 2 - 0.62, h], [w / 2 - 0.62, h * 0.92]], '#6f6860', [0, 0], n, d / w),
      ...range(4).map((k) => { const [x, z] = spin(w * 0.27, k, 4); return pole([x, h * 0.32, z], [-x * 0.18, h * 0.95, -z * 0.18], 0.13, 'wood:#7a4f30', 0.11) }),
    ]
  },
  hammock: (w, h, d) => {
    const [half, long] = [w / 2, w * 0.35]
    const curve = (x: number) => 0.18 + (h - 0.3) * (Math.abs(x) / half) ** 2.3
    const sag = (u: number) => h * 0.36 + h * 0.36 * u * u
    const wide = (u: number) => (d / 2) * (0.86 - 0.36 * u * u)
    const line = range(17).map((i) => -half + (w * i) / 16)
    const stripes: Tone[] = ['#d9583f', '#f4ead2', '#2f8a8c', '#f4ead2', '#eeb545', '#f4ead2', '#d9583f']
    return [
      sheet([...line.map((x): Point => [x, curve(x) + 0.12]), ...line.toReversed().map((x): Point => [x * 0.985, curve(x) - 0.14])], [-0.13, 0.13], OAK),
      ...[-1, 1].map((i) => box(around(i * w * 0.2, 0.32), [0, 0.2], [-d / 2, d / 2], OAK)),
      ...stripes.map((tone, k) => {
        const at = (i: number, m: number, up = 0): Three => { const u = i / 5 - 1; const v = (m / stripes.length) * 2 - 1; return [u * long, sag(u) + v * v * 0.55 + up, v * wide(u)] }
        const top = range(10).map((i) => [at(i, k), at(i, k + 1), at(i + 1, k + 1), at(i + 1, k)])
        return mesh([...top, ...top.map((f) => f.toReversed())], tone, { crease: 60 })
      }),
      ...[-1, 1].flatMap((i) => [-0.8, -0.3, 0.3, 0.8].map((v) => pole([i * long, sag(1) + v * v * 0.55, v * wide(1)], [i * (half - 0.16), curve(half) - 0.16, 0], 0.025, '#e9dcc0', 0.025, 4, { bare: true }))),
      box([-long, long], [0, h * 0.5], [-d * 0.36, d * 0.36], 'none', stop),
    ]
  },
  trampoline: (w, h, d) => [
    ...range(8).flatMap((k) => { const [x, z] = spin(w / 2 - 0.22, k + 0.5, 8); return [round(around(x, 0.17), [0, h - 0.12], around(z * (d / w), 0.17), STEEL)] }),
    ...range(4).map((k) => { const [[x, z], [u, v]] = [spin(w / 2 - 0.22, k * 2 + 0.5, 8), spin(w / 2 - 0.22, k * 2 + 1.5, 8)]; return pole([x, 0.1, z * (d / w)], [u, 0.1, v * (d / w)], 0.09, STEEL) }),
    turnedOn([[0, h - 0.13], [w / 2 - 0.9, h - 0.13], [w / 2 - 0.9, h - 0.09], [0, h - 0.09]], '#2d3040', [0, 0], 24, d / w),
    turnedOn([[w * 0.1, h - 0.088], [w * 0.13, h - 0.088], [w * 0.13, h - 0.08], [w * 0.1, h - 0.08]], '#f0b63c', [0, 0], 20, d / w, { bare: true }),
    turnedOn([[w / 2 - 0.95, h - 0.16], [w / 2, h - 0.16], [w / 2, h - 0.04], [w / 2 - 0.12, h], [w / 2 - 0.88, h], [w / 2 - 0.95, h - 0.06], [w / 2 - 0.95, h - 0.16]], '#3b8fc4', [0, 0], 24, d / w),
    solid(w * 0.72, h - 0.1, d * 0.72),
  ],
  /** A barrel to sweat in. It lies along its depth, with the door in front. */
  sauna: (w, h, d) => {
    const [r, mid, n] = [w / 2, h - w / 2 - 0.25, 20]
    const ring = (z: number, much: number) => range(n).map((k): Three => { const [x, y] = spin(much, k, n); return [x, mid + y, z] })
    const hull = (from: number, to: number, out: number, inner: number, tone: Tone): Part => {
      const [a, b, c, e] = [ring(from, out), ring(to, out), ring(from, inner), ring(to, inner)]
      return mesh(range(n).flatMap((k) => { const m = (k + 1) % n; return [[a[k], a[m], b[m], b[k]], [c[m], c[k], e[k], e[m]], [b[k], b[m], e[m], e[k]], [a[m], a[k], c[k], c[m]]] }), tone, { crease: 12 })
    }
    const wall = (z: number): Part[] => [sheet(oval(0, mid, r - 0.1, r - 0.1, n), [z - 0.08, z + 0.08], CEDAR)]
    const [door, foot, top] = [1.15, mid - r + 0.75, mid + r - 1.05]
    // the front is in four pieces around the door
    const front = d / 2 - 0.55
    const chord = (x: number) => Math.sqrt(Math.max(0, (r - 0.1) ** 2 - x * x))
    const cheek = (i: number): Part => { const xs = range(9).map((k) => door + ((r - 0.1 - door) * k) / 8); return sheet([...xs.map((x): Point => [i * x, mid + chord(x)]), ...xs.toReversed().map((x): Point => [i * x, mid - chord(x)])].slice(0, 17), [front - 0.08, front + 0.08], CEDAR, stop) }
    const lintel = (up: boolean): Part => { const xs = range(7).map((k) => -door + (2 * door * k) / 6); return sheet([...xs.map((x): Point => [x, up ? mid + chord(x) : mid - chord(x)]), [door, up ? top : foot], [-door, up ? top : foot]], [front - 0.08, front + 0.08], CEDAR, stop) }
    return [
      hull(-d / 2, d / 2, r, r - 0.14, CEDAR),
      ...[-0.36, 0, 0.3].map((z) => hull(z * d - 0.08, z * d + 0.08, r + 0.04, r, IRON)),
      ...wall(-d / 2 + 0.2), cheek(-1), cheek(1), lintel(true), lintel(false),
      box([-door + 0.06, door - 0.06], [foot + 0.04, foot + 1.1], around(front, 0.1), OAK), box([-door + 0.06, door - 0.06], [top - 0.22, top - 0.04], around(front, 0.1), OAK),
      ...[-1, 1].map((i) => box(around(i * (door - 0.14), 0.16), [foot + 0.04, top - 0.04], around(front, 0.1), OAK)),
      box([-door + 0.2, door - 0.2], [foot + 1.1, top - 0.22], around(front, 0.03), '#f3b765'), box(around(door - 0.3, 0.09), [foot + 1.3, foot + 2.2], [front + 0.05, front + 0.17], IRON),
      ...[-1, 1].map((i) => box(i < 0 ? [-r + 0.45, -r + 1.75] : [r - 1.75, r - 0.45], [foot + 0.95, foot + 1.12], [-d / 2 + 0.4, front - 0.3], OAK)),
      box([-0.6, 0.6], [foot, foot + 1.9], [-d / 2 + 0.35, -d / 2 + 1.35], IRON), ...range(9).map((k) => ball(around(-0.42 + (k % 3) * 0.42, 0.42), [foot + 1.8, foot + 2.15], around(-d / 2 + 0.55 + Math.floor(k / 3) * 0.3, 0.36), '#7d7873')),
      round(around(0, 0.36), [mid + r - 0.2, h + 0.1], around(-d / 2 + 0.85, 0.36), IRON), turnedOn([[0.36, h], [0, h + 0.3]], IRON, [0, -d / 2 + 0.85], 10),
      ...[-0.32, 0.26].map((z) => sheet([[-r * 0.8, 0], [r * 0.8, 0], [r * 0.72, mid - r * 0.68], [r * 0.4, mid - r * 0.9], [0, mid - r * 1.0], [-r * 0.4, mid - r * 0.9], [-r * 0.72, mid - r * 0.68]], around(z * d, 0.35), OAK)),
      box([-1.1, 1.1], [0, foot * 0.5], [d / 2 - 0.1, d / 2 + 0.6], OAK),
      box([-r, r], [0, h], [-d / 2, front], 'none', stop),
    ]
  },
  outdoorkitchen: (w, h, d) => {
    const top = Math.min(3, h - 0.9)
    const [a, b] = [-w / 2, w / 2]
    const z = d / 2 - 0.12
    return [
      box([a + 0.08, b - 0.08], [0, 0.22], [-d / 2 + 0.05, z - 0.18], COAL), box([a, b], [0.22, top - 0.16], [-d / 2, z], 'brick*0.6:#b9a48c', stop), box([a - 0.12, b + 0.12], [top - 0.16, top], [-d / 2 - 0.05, d / 2 + 0.05], '#e8e1d2', stop),
      // the grill, let into the worktop
      box([-w * 0.16, w * 0.2], [top - 0.75, top + 0.04], [-d / 2 + 0.3, z + 0.09], STEEL), ...range(4).map((k) => sheet(oval(-w * 0.1 + k * w * 0.08, top - 0.42, 0.11, 0.11, 10), [z + 0.09, z + 0.2], IRON)),
      { ...box([-w * 0.15, w * 0.19], [top + 0.04, h], [-d / 2 + 0.35, z], STEEL, stop), form: 'side', side: [[-d / 2 + 0.35, top + 0.04], [z, top + 0.04], [z - 0.04, top + 0.4], [z - 0.5, h - 0.08], [z - 0.9, h], [-d / 2 + 0.5, h], [-d / 2 + 0.35, h - 0.3]] },
      box([-w * 0.1, w * 0.14], [top + 0.3, top + 0.37], [z + 0.02, z + 0.12], IRON),
      ...split([-w * 0.15, w * 0.19], 2, 0.06).flatMap((x) => [box(x, [0.45, top - 0.9], [z, z + 0.05], STEEL), box(around((x[0] + x[1]) / 2, 0.5), [top - 1.1, top - 1.04], [z + 0.05, z + 0.13], IRON)]),
      // a small fridge, drawers, a sink
      box([w * 0.24, b - 0.3], [0.4, top - 0.35], [z, z + 0.06], COAL), box([w * 0.24 + 0.12, b - 0.42], [0.55, top - 0.5], [z + 0.06, z + 0.08], '#7fb7c4'), box(around(w * 0.24 + 0.1, 0.07), [1, 2], [z + 0.06, z + 0.16], STEEL),
      ...split([0.45, top - 0.35], 3, 0.07).flatMap((y) => [box([a + 0.35, -w * 0.2], y, [z, z + 0.05], 'wood:#8a5a34'), box(around((a + 0.35 - w * 0.2) / 2, 0.7), around((y[0] + y[1]) / 2, 0.06), [z + 0.05, z + 0.12], STEEL)]),
      box([a + 0.5, -w * 0.24], [top, top + 0.012], [-0.5, 0.55], STEEL), box([a + 0.6, -w * 0.24 - 0.1], [top + 0.012, top + 0.016], [-0.4, 0.45], '#8d959b'), ...wire([[a + 1.1, top, -0.75], [a + 1.1, top + 0.85, -0.75], [a + 1.1, top + 0.95, -0.4], [a + 1.1, top + 0.7, -0.2]], 0.05, IRON),
      soft([w * 0.27, w * 0.27 + 1.1], [top, top + 0.09], [-0.5, 0.4], OAK), ball(around(w * 0.27 + 0.4, 0.3), [top + 0.09, top + 0.36], around(-0.1, 0.3), '#d9432f'), ball(around(w * 0.27 + 0.75, 0.26), [top + 0.09, top + 0.32], around(0.1, 0.26), '#e8c23f'),
    ]
  },
  patioheater: (w, h, d) => [
    turnedOn([[0, 0], [w * 0.36, 0], [w * 0.36, 0.2], [w * 0.31, 0.35], [w * 0.29, 1.9], [w * 0.2, 2.2], [0, 2.25]], '#3c6a63', [0, 0], 14, d / w, stop), round(around(0, 0.2), [2.2, h - 1.5], around(0, 0.2), STEEL, stop),
    turnedOn([[0.16, h - 1.6], [0.42, h - 1.5], [0.42, h - 1.42], [0.34, h - 1.42]], IRON), round(around(0, 0.64), [h - 1.42, h - 0.72], around(0, 0.64), 'glow', { foot: 0.8 }), ...range(8).map((k) => { const [x, z] = spin(0.36, k, 8); return pole([x * 0.95, h - 1.42, z * 0.95], [x, h - 0.7, z], 0.025, IRON, 0.025, 4, { bare: true }) }),
    turnedOn([[w / 2, h - 0.62], [w / 2, h - 0.56], [w * 0.24, h - 0.2], [w * 0.08, h - 0.08], [0, h], [0, h - 0.12], [w * 0.22, h - 0.28], [w / 2, h - 0.62]], STEEL, [0, 0], 18, d / w),
  ],
  pergola: (w, h, d) => {
    const [x, z] = [w / 2 - 0.65, d / 2 - 0.65]
    const nose = (long: number, y: number): Point[] => [[-long / 2, y + 0.42], [-long / 2, y + 0.62], [long / 2, y + 0.62], [long / 2, y + 0.42], [long / 2 - 0.45, y], [-long / 2 + 0.45, y]]
    return [
      ...[-1, 1].flatMap((i) => [-1, 1].flatMap((k) => [box(around(i * x, 0.5), [0, h - 1.15], around(k * z, 0.5), OAK, stop), box(around(i * x, 0.72), [0, 0.35], around(k * z, 0.72), STONE), pole([i * x, h - 2.4, k * z], [i * (x - 1.3), h - 1.1, k * z], 0.12, OAK, 0.12, 4)])),
      ...[-1, 1].flatMap((k) => [-1, 1].map((i) => sheet(nose(w, h - 1.2), around(k * z + i * 0.33, 0.14), OAK))),
      ...range(9).map((k): Part => ({ form: 'side', x: around(-x + (2 * x * k) / 8, 0.15), y: [h - 0.58, h], z: [-d / 2, d / 2], side: nose(d, h - 0.6), tone: OAK })),
      // something climbs up one of the posts, and has got as far as the middle
      ...range(34).map((k) => { const t = k / 33; const up = Math.min(1, t * 1.9); const on = Math.max(0, t - 0.53) * 2.1; return ball(around(-x + on * x * 1.4 + (some(k) - 0.5) * 0.7, 0.55 + some(k + 9) * 0.3), around(0.4 + up * (h - 0.75) + (on ? 0.3 : 0), 0.4), around(z + (some(k + 5) - 0.6) * 0.7 - on * some(k + 3) * 2, 0.6), oneOf(['#4f9a4a', '#6bb04e', '#3f8450'], k)) }),
      ...range(7).map((k) => ball(around(-x + (some(k + 50) - 0.2) * x * 1.3, 0.3), around(h - 0.12 - some(k) * 0.3, 0.28), around(z - some(k + 2) * 1.6, 0.3), k % 2 ? '#e9709f' : '#f7c3d6')),
    ]
  },
  hoop: (w, h, d) => {
    const [y, z] = [h - 2.6, d / 2 - 0.85]
    const board = -d / 2 + 1.05
    const net = (t: number, k: number): Three => { const [x, v] = spin(0.72 - t * 0.28, k, 10); return [x, y - t * 1.35, z + v] }
    return [
      soft([-w * 0.4, w * 0.4], [0, 0.75], [-d / 2, -d / 2 + 1.7], '#33415e', stop), ...wheel(-w * 0.4, 0.28, -d / 2 + 1.5, COAL, STEEL), ...wheel(w * 0.4, 0.28, -d / 2 + 1.5, COAL, STEEL),
      box(around(0, 0.34), [0.7, h - 1.2], around(-d / 2 + 0.5, 0.34), '#33415e', stop), pole([0, h - 3.2, -d / 2 + 0.6], [0, h - 1.4, board - 0.05], 0.09, STEEL, 0.09, 4), pole([0, h - 2.5, -d / 2 + 0.6], [0, h - 0.8, board - 0.05], 0.09, STEEL, 0.09, 4),
      sheet([[-w / 2 + 0.3, h - 3], [w / 2 - 0.3, h - 3], [w / 2, h - 2.4], [w / 2, h - 0.5], [w / 2 - 0.5, h], [-w / 2 + 0.5, h], [-w / 2, h - 0.5], [-w / 2, h - 2.4]], [board - 0.08, board + 0.04], CREAM),
      ...([[[-0.8, 0.8], [y + 1.2, y + 1.3]], [[-0.8, 0.8], [y + 0.1, y + 0.2]], [[-0.8, -0.7], [y + 0.1, y + 1.3]], [[0.7, 0.8], [y + 0.1, y + 1.3]]] as const).map(([a, b]) => box([...a], [...b], [board + 0.04, board + 0.055], '#e2562f', { bare: true })),
      box(around(0, 0.5), [y - 0.12, y + 0.12], [board, z - 0.7], '#e2562f'), hoop(0, y, z, 0.76, 0.045, '#e2562f'),
      ...range(10).flatMap((k) => [...wire([net(0, k), net(0.5, k + 0.5), net(1, k + 1)], 0.014, '#fbf7ea'), ...wire([net(0, k), net(0.5, k - 0.5), net(1, k - 1)], 0.014, '#fbf7ea')]),
      ball(around(w * 0.36, 0.78), [0, 0.78], around(d / 2 - 0.5, 0.78), '#e8823a'),
    ]
  },
  swingset: (w, h, d) => {
    const x = w / 2 - 0.45
    const seats = [-w * 0.19, w * 0.19]
    return [
      pole([-x - 0.3, h - 0.2, 0], [x + 0.3, h - 0.2, 0], 0.17, OAK, 0.17, 8),
      ...[-1, 1].flatMap((i) => [...[-1, 1].map((k) => pole([i * (x + 0.05), 0, k * (d / 2 - 0.15)], [i * x, h - 0.15, k * 0.1], 0.15, OAK, 0.15, 8)), pole([i * x, h * 0.4, -d * 0.29], [i * x, h * 0.4, d * 0.29], 0.1, OAK, 0.1, 8), box(around(i * x, 0.4), [0, h * 0.8], [-d * 0.36, d * 0.36], 'none', stop)]),
      ...seats.flatMap((at, n) => [...[-1, 1].map((i) => pole([at + i * 0.72, 1.62, 0], [at + i * 0.72, h - 0.25, 0], 0.03, '#e9dcc0', 0.03, 5, { bare: true })), ...[-1, 1].map((i) => hoop(at + i * 0.72, h - 0.36, 0, 0.09, 0.03, STEEL, 8)), soft(around(at, 1.7), [1.5, 1.66], around(0, 0.72), n ? '#2f8a8c' : '#d9583f')]),
    ]
  },
  serverrack: (w, h, d) => {
    const [x, z] = [w / 2, d / 2]
    const post = 0.14
    const units = range(9)
    const [low, tall] = [0.42, (h - 0.9) / units.length]
    return [
      solid(w, h, d), box([-x, x], [0.12, 0.32], [-z, z], COAL), box([-x, x], [h - 0.2, h], [-z, z], COAL), box([-x, x], [0.32, h - 0.2], [-z, -z + 0.06], '#33323b'),
      ...[-1, 1].flatMap((i) => [box(i < 0 ? [-x, -x + post] : [x - post, x], [0.32, h - 0.2], [z - 0.16, z], COAL), box(i < 0 ? [-x, -x + 0.05] : [x - 0.05, x], [0.32, h - 0.2], [-z, z - 0.16], '#33323b'), box(i < 0 ? [-x + 0.1, -x + 0.4] : [x - 0.4, x - 0.1], [0, 0.12], around(0, d * 0.8), STEEL)]),
      // one drawer on top of the other, with a gap where one was meant to go
      ...units.filter((k) => k !== 5).flatMap((k): Part[] => {
        const y = low + k * tall
        const face = z - 0.07
        const lights = range(4).map((n) => box(around(x - post - 0.28 - n * 0.17, 0.08), around(y + tall * 0.46, 0.08), [face, face + 0.03], oneOf(['#58d08a', '#58d08a', '#f0b63c', '#4aa8e0'], n + k * 3), { bare: true }))
        const slots = range(5).map((n) => box(around(-x + post + 0.24 + n * 0.23, 0.13), [y + 0.12, y + tall - 0.18], [face, face + 0.02], COAL, { bare: true }))
        return [box([-x + post, x - post], [y, y + tall - 0.07], [-z + 0.2, face], oneOf(['#55565f', '#3d3e47', '#6b6d78'], k)), ...slots, ...lights]
      }),
      ...range(3).flatMap((k) => { const a = -x + 0.45 + k * 0.2; const y = low + 5 * tall; return wire([[a, y + tall + 0.15, z - 0.02], [a + 0.05, y + tall * 0.5, z + 0.1], [a + 0.35, y - 0.18, z - 0.02]], 0.028, oneOf(['#e4573d', '#4aa8e0', '#f0b63c'], k)) }),
    ]
  },
  /** The front is the player's side. Its screen is upright, for the picture that comes on it. */
  arcade: (w, h, d) => {
    const [back, front] = [-d / 2, d / 2]
    const pane = front - 1.28
    const side: Point[] = [[back, 0], [front - 0.5, 0], [front - 0.5, h * 0.48], [front, h * 0.53], [front, h * 0.6], [pane + 0.35, h * 0.66], [pane + 0.35, h * 0.84], [front - 0.62, h * 0.88], [front - 0.62, h], [back, h]]
    const x = w / 2 - 0.12
    return [
      ...[-1, 1].map((i): Part => ({ form: 'side', side, x: i < 0 ? [-w / 2, -x] : [x, w / 2], y: [0, h], z: [back, front], tone: '#5b3b8c', stop: true })),
      ...[-1, 1].flatMap((i): Part[] => ([[h * 0.12, '#f0b63c'], [h * 0.2, '#e4573d'], [h * 0.28, '#2fb3a5']] as const).map(([y, tone]): Part => ({ form: 'side', side: [[back + 0.15, y], [front - 0.65, y + 0.75], [front - 0.65, y + 1.05], [back + 0.15, y + 0.3]], x: i < 0 ? [-w / 2 - 0.012, -w / 2] : [w / 2, w / 2 + 0.012], y: [y, y + 1.05], z: [back + 0.15, front - 0.65], tone, bare: true }))),
      box([-x, x], [0.15, h * 0.48], [back + 0.05, front - 0.62], '#2b2438', stop), box([-x, x], [h * 0.48, h - 0.05], [back + 0.05, pane - 0.03], '#2b2438', stop),
      { ...box([-x, x], [h * 0.47, h * 0.62], [pane, front - 0.03], '#3a3050'), form: 'side', side: [[pane - 0.03, h * 0.47], [front - 0.12, h * 0.52], [front - 0.03, h * 0.545], [front - 0.03, h * 0.585], [pane - 0.03, h * 0.635]] },
      box([-x + 0.16, x - 0.16], [h * 0.665, h * 0.835], [pane - 0.03, pane + 0.02], 'screen'),
      ...[-1, 1].map((i) => box(i < 0 ? [-x, -x + 0.16] : [x - 0.16, x], [h * 0.63, h * 0.87], [pane - 0.03, pane + 0.06], COAL)), box([-x, x], [h * 0.835, h * 0.88], [pane - 0.03, pane + 0.06], COAL),
      box([-x, x], [h * 0.885, h - 0.08], [pane - 0.1, front - 0.7], 'glow'), ...range(5).map((k) => sheet(oval(-x + 0.25 + k * ((2 * x - 0.5) / 4), h * 0.94, 0.13, 0.13, k % 2 ? 5 : 3), [front - 0.7, front - 0.68], oneOf(['#e4573d', '#5b3b8c', '#2fb3a5', '#5b3b8c', '#e4573d'], k), { bare: true })),
      round(around(-w * 0.2, 0.05), [h * 0.6, h * 0.665], around(front - 0.52, 0.05), STEEL), ball(around(-w * 0.2, 0.2), around(h * 0.675, 0.2), around(front - 0.52, 0.2), '#e4573d'), ...range(3).map((k) => round(around(w * 0.08 + k * 0.27, 0.19), [h * 0.585, h * 0.612], around(front - 0.5, 0.19), oneOf(['#f0b63c', '#2fb3a5', '#e4573d'], k))),
      box(around(0, w * 0.42), [h * 0.1, h * 0.32], [front - 0.62, front - 0.57], COAL), ...[-1, 1].map((i) => box(around(i * w * 0.09, 0.2), [h * 0.24, h * 0.29], [front - 0.57, front - 0.54], '#e4573d')),
    ]
  },
  jukebox: (w, h, d) => {
    const half = w / 2
    const arch = (r: number, foot: number, n = 14): Point[] => [[-r, foot], [r, foot], ...range(n + 1).map((k): Point => { const a = (k / n) * Math.PI; return [Math.cos(a) * r, h - half + Math.sin(a) * r - (half - r) * 0.1] })]
    const z = d / 2
    const tube = (r: number, tone: Tone) => { const all = [[-r, 0.8, z] as Three, ...range(13).map((k): Three => { const a = Math.PI - (k / 12) * Math.PI; return [Math.cos(a) * r, h - half + Math.sin(a) * r, z] }), [r, 0.8, z] as Three]; return all.slice(1).map((b, i) => pole(all[i], b, 0.09, tone, 0.09, 6, { crease: 180, bare: true })) }
    return [
      sheet(arch(half, 0), [-z, z - 0.25], 'wood:#7c3f2a', stop), sheet(arch(half - 0.1, 0.12), [z - 0.25, z - 0.08], '#2c4f63'),
      ...tube(half - 0.24, 'glow'), ...tube(half - 0.45, '#ef7b4a'),
      sheet(arch(half - 0.62, h * 0.56), [z - 0.08, z - 0.05], '#f8dfa2'), sheet(oval(0, h * 0.72, 0.44, 0.44, 18), [z - 0.05, z + 0.01], '#25232b'), sheet(oval(0, h * 0.72, 0.15, 0.15, 12), [z + 0.01, z + 0.02], '#e4573d'), pole([0.62, h * 0.8, z], [0.2, h * 0.75, z + 0.05], 0.035, STEEL, 0.03, 5),
      box([-half + 0.62, half - 0.62], [h * 0.47, h * 0.545], [z - 0.08, z + 0.14], CREAM), ...range(7).map((k) => box(around(-half + 0.78 + k * ((w - 1.56) / 6), 0.13), [h * 0.49, h * 0.525], [z + 0.14, z + 0.2], k % 2 ? '#2fb3a5' : '#e4573d')),
      ...range(6).map((k) => box(around((k - 2.5) * 0.24, 0.1), [0.55, h * 0.43 - Math.abs(k - 2.5) * 0.1], [z - 0.08, z + 0.02], GOLD)),
      box([-half - 0.05, half + 0.05], [0, 0.3], [-z, z], COAL), box([-half + 0.05, half - 0.05], [0.3, 0.42], [-z, z + 0.02], GOLD),
    ]
  },
  /** The screen, and the box in front of it that throws the picture up from the floor. */
  projector: (w, h, d) => {
    const z = -d / 2 + 0.2
    return [
      box([-w / 2, w / 2], [1.05, h], [z - 0.07, z + 0.02], COAL, stop), box([-w / 2 + 0.16, w / 2 - 0.16], [1.21, h - 0.16], [z + 0.02, z + 0.035], '#f6f4ec', { bare: true }),
      ...[-1, 1].flatMap((i) => [box(around(i * w * 0.4, 0.16), [0, 1.1], around(z, 0.12), IRON), box(around(i * w * 0.4, 0.2), [0, 0.09], [-d / 2, d / 2 - 0.3], IRON)]),
      soft([-0.75, 0.75], [0.12, 0.62], [d / 2 - 0.85, d / 2], '#e9e3d4', stop), box([-0.6, 0.6], [0, 0.12], [d / 2 - 0.75, d / 2 - 0.1], IRON), box([-0.42, 0.42], [0.62, 0.66], [d / 2 - 0.68, d / 2 - 0.45], '#8fdcf2'), ...range(4).map((k) => box(around(-0.36 + k * 0.24, 0.12), [0.24, 0.46], [d / 2, d / 2 + 0.01], '#6d675d', { bare: true })),
    ]
  },
  popcorn: (w, h, d) => {
    const [x, z, low, high] = [w / 2 - 0.12, d / 2 - 0.1, 2.5, h - 0.75]
    return [
      ...[-1, 1].flatMap((i) => wheel(i * (w / 2 - 0.02), 0.95, -d / 2 + 0.75, '#c23a30', GOLD, 0.12)), ...[-1, 1].map((i) => box(around(i * (x - 0.15), 0.14), [0, 1.5], around(z - 0.2, 0.14), IRON)),
      box([-x + 0.12, x - 0.12], [0.95, low], [-z, z], '#d3402f', stop), box([-x, x], [low - 0.12, low], [-z - 0.08, z + 0.08], GOLD), ...range(3).map((k) => sheet([[-0.62 + k * 0.62, 1.75], [-0.42 + k * 0.62, 1.25], [-0.22 + k * 0.62, 1.75], [-0.42 + k * 0.62, 2.2]], [z, z + 0.02], CREAM, { bare: true })),
      // the glass is what one sees through: only its frame is there, and what lies in it
      ...[-1, 1].flatMap((i) => [-1, 1].map((k) => box(around(i * (x - 0.1), 0.1), [low, high], around(k * (z - 0.05), 0.1), GOLD))), box([-x + 0.1, x - 0.1], [low, low + 0.06], [-z + 0.05, z - 0.05], '#8d959b'), box([-x + 0.12, x - 0.12], [low, high], [-z, -z + 0.04], '#cfe3e4'),
      ...range(64).map((k) => { const a = some(k) * 7; const r = some(k + 40) ** 0.6; const [px, pz] = [Math.cos(a) * r * (x - 0.32), Math.sin(a) * r * (z - 0.3)]; return ball(around(px, 0.27), around(low + 0.14 + (1 - r) * 0.75, 0.25), around(pz, 0.27), k % 4 ? '#fbeec0' : '#f2cf6a') }),
      round(around(0, 0.7), [high - 0.75, high - 0.35], around(0, 0.7), STEEL, { foot: 0.75 }), round(around(0, 0.08), [high - 0.35, high], around(0, 0.08), STEEL),
      box([-x - 0.05, x + 0.05], [high, high + 0.16], [-z - 0.1, z + 0.1], GOLD), { ...box([-x, x], [high + 0.16, h], [-z - 0.05, z + 0.05], '#d3402f'), form: 'side', side: [[-z - 0.05, high + 0.16], [z + 0.05, high + 0.16], [z * 0.55, h], [-z * 0.55, h]] },
      pole([-x + 0.1, 2.2, -z], [-x + 0.1, 2.6, -z - 0.45], 0.05, IRON), pole([x - 0.1, 2.2, -z], [x - 0.1, 2.6, -z - 0.45], 0.05, IRON), pole([-x, 2.6, -z - 0.45], [x, 2.6, -z - 0.45], 0.06, OAK, 0.06, 8),
    ]
  },
  aquarium: (w, h, d) => {
    const [x, z, low] = [w / 2, d / 2, h * 0.46]
    const fish = (at: Three, long: number, way: 1 | -1, body: Tone, fin: Tone): Part[] => [
      ball(around(at[0], long), around(at[1], long * 0.58), around(at[2], long * 0.3), body), sheet([[at[0] - way * long * 0.4, at[1]], [at[0] - way * long * 0.82, at[1] + long * 0.3], [at[0] - way * long * 0.7, at[1]], [at[0] - way * long * 0.82, at[1] - long * 0.3]], around(at[2], 0.03), fin, { bare: true }),
      ball(around(at[0] + way * long * 0.28, 0.07), around(at[1] + long * 0.08, 0.07), around(at[2] + long * 0.12, 0.05), '#1d1b22'), box(around(at[0] + way * long * 0.02, long * 0.13), around(at[1], long * 0.52), around(at[2], long * 0.315), fin, { bare: true }),
    ]
    return [
      box([-x + 0.06, x - 0.06], [0, 0.18], [-z + 0.06, z - 0.12], COAL), box([-x, x], [0.18, low], [-z, z - 0.06], '#2c4f63', stop), ...split([-x + 0.06, x - 0.06], 3, 0.08).flatMap((u, k) => [box(u, [0.28, low - 0.12], [z - 0.06, z], '#376379'), ball(around(k < 2 ? u[1] - 0.14 : u[0] + 0.14, 0.11), around(low * 0.62, 0.11), [z, z + 0.1], GOLD)]),
      box([-x, x], [low, low + 0.14], [-z, z], COAL), box([-x, x], [h - 0.22, h], [-z, z], COAL), box([-x + 0.02, x - 0.02], [low + 0.14, h - 0.22], [-z + 0.02, -z + 0.06], '#58b9cf'), ...[-1, 1].flatMap((i) => [-1, 1].map((k) => box(around(i * (x - 0.04), 0.08), [low, h], around(k * (z - 0.04), 0.08), COAL))),
      ...[-1, 1].map((i) => box(around(i * (x - 0.05), 0.03), [low + 0.14, h - 0.22], [-z + 0.08, z - 0.08], '#7ccadb', { bare: true })), box([-x + 0.08, x - 0.08], [low + 0.14, low + 0.34], [-z + 0.06, z - 0.08], '#ecd08f'),
      ...range(9).map((k) => { const at = -x + 0.3 + some(k + 2) * (w - 0.6); return pole([at, low + 0.3, -z + 0.35 + some(k) * 0.3], [at + (some(k + 7) - 0.5) * 0.4, low + 0.6 + some(k + 4) * (h - low) * 0.5, -z + 0.4 + some(k) * 0.3], 0.07, k % 2 ? '#3f9a63' : '#6cc06a', 0.015, 5) }),
      ...[[-0.24, 0.5], [-0.12, 0.72], [-0.3, 0.3]].map(([u, s]) => ball(around(u * w, s), [low + 0.24, low + 0.24 + s * 0.7], around(0, s), '#8a7f8f')), round(around(w * 0.27, 0.6), [low + 0.3, low + 1.05], around(-0.05, 0.6), '#d98a5c', { foot: 1.1 }), box(around(w * 0.27, 0.22), [low + 0.32, low + 0.66], [0.22, 0.28], COAL), ...range(4).map((k) => { const [u, v] = spin(0.25, k + 0.5, 4); return box(around(w * 0.27 + u, 0.13), [low + 1.05, low + 1.2], around(-0.05 + v, 0.13), '#d98a5c') }),
      ...fish([-w * 0.1, low + (h - low) * 0.6, 0.3], 0.62, 1, '#ef7b3a', '#fdf3df'), ...fish([w * 0.12, low + (h - low) * 0.72, 0.05], 0.5, -1, '#f2c53d', '#3b6fb5'), ...fish([w * 0.36, low + (h - low) * 0.55, 0.35], 0.42, -1, '#d9478a', '#f7c3d6'), ...fish([-w * 0.36, low + (h - low) * 0.75, 0.2], 0.36, 1, '#5b7fe0', '#f2c53d'),
    ]
  },
  /** It looks up and away to its back, and one stands in front of it. */
  telescope: (w, h, d) => {
    const [y, lean] = [h * 0.7, 0.62]
    const way: Three = [0, Math.sin(lean), -Math.cos(lean)]
    const at = (t: number): Three => [0, y + way[1] * t, way[2] * t]
    const long = Math.min(d * 0.52, (h - y) / way[1])
    return [
      ...range(3).flatMap((k) => { const [x, z] = spin(1, k + 0.25, 3); const foot: Three = [x * w * 0.46, 0, z * w * 0.46]; return [pole(foot, [x * 0.14, y - 0.3, z * 0.14], 0.07, 'wood:#8a5a34', 0.09, 6), pole([foot[0] * 0.45, y * 0.52, foot[2] * 0.45], [0, y * 0.52, 0], 0.03, GOLD, 0.03, 4)] }),
      round(around(0, 0.5), [y - 0.42, y - 0.24], around(0, 0.5), GOLD), box(around(0, 0.2), [y - 0.24, y + 0.1], around(0, 0.2), IRON),
      pole(at(-d * 0.3), at(long - 0.7), 0.27, '#2f5d8c', 0.3, 14), pole(at(long - 0.7), at(long), 0.37, '#f2ead8', 0.37, 14), pole(at(long), at(long + 0.02), 0.3, '#8fdcf2', 0.3, 14), ...[-0.26, 0.05, 0.3].map((t) => pole(at(t * d - 0.05), at(t * d + 0.05), 0.33, GOLD, 0.33, 14)),
      pole(at(-d * 0.3 - 0.34), at(-d * 0.3), 0.13, GOLD, 0.19, 10), pole(at(-d * 0.3 - 0.44), at(-d * 0.3 - 0.34), 0.17, COAL, 0.17, 10), pole([0.2, at(-0.5)[1] + 0.32, at(-0.5)[2]], [0.2, at(0.5)[1] + 0.32, at(0.5)[2]], 0.07, GOLD, 0.08, 8),
      box([-w * 0.3, w * 0.3], [0, y], [-w * 0.3, w * 0.3], 'none', stop),
    ]
  },

  // ---------- for those with too much of it ----------
  fountain: (w, h, d) => {
    const s = d / w
    const bowls = [[0.5, 0, 1.35], [0.32, 0.36, 0.55], [0.21, 0.59, 0.42], [0.12, 0.78, 0.3]] as const
    return [
      turnedOn([[0, 0], [w / 2, 0], [w / 2, 0.3], [w / 2 - 0.22, 0.42], [w / 2 - 0.22, 1.05], [w / 2, 1.18], [w / 2, 1.38], [w / 2 - 0.5, 1.38], [w / 2 - 0.5, 0.5], [0, 0.5]], '#ded5c2', [0, 0], 16, s, stop), turnedOn([[w / 2 - 0.5, 1.12], [0, 1.12]], '#6fcfe2', [0, 0], 16, s),
      ...bowls.slice(1).flatMap(([r, y, deep], k) => { const [at, wide] = [y * h, r * w]; const under = k ? bowls[k][1] * h : 1; return [turnedOn([[0.62 - k * 0.12, under], [0.4 - k * 0.08, under + 0.35], [0.26 - k * 0.04, at - deep * 0.75], [0.42 - k * 0.08, at - deep * 0.6]], '#ded5c2', [0, 0], 12), turnedOn([[0.2, at - deep * 0.6], [wide * 0.6, at - deep * 0.42], [wide * 0.95, at - 0.08], [wide, at], [wide * 0.88, at], [wide * 0.8, at - 0.12]], '#ede5d3', [0, 0], 14), turnedOn([[wide * 0.85, at - 0.06], [0, at - 0.06]], '#8fdeed', [0, 0], 14)] }),
      // on top of it a fish, as surprised as anybody
      ball(around(0, 0.62), [h * 0.84, h * 0.84 + 0.95], around(0, 0.55), GOLD), sheet([[0, h * 0.84 + 0.1], [0.5, h * 0.8], [0.32, h * 0.84 + 0.18], [0.62, h * 0.84 + 0.42]], around(0, 0.08), GOLD), ball(around(-0.12, 0.17), around(h * 0.84 + 0.62, 0.17), [0.16, 0.32], CREAM), ball(around(-0.12, 0.07), around(h * 0.84 + 0.62, 0.07), [0.29, 0.35], COAL),
    ]
  },
  cannon: (w, h, d) => {
    const r = h * 0.32
    const [y, lean] = [h * 0.46, 0.5]
    const at = (t: number, up = 0): Three => [0, y + Math.sin(lean) * t + Math.cos(lean) * up, Math.cos(lean) * t - Math.sin(lean) * up]
    const long = d * 0.5
    return [
      ...[-1, 1].flatMap((i) => wheel(i * (w / 2 - 0.15), r * 1.2, 0, '#e4573d', '#f0b63c', 0.22)),
      roll([-w / 2 + 0.1, w / 2 - 0.1], around(r * 1.2, 0.24), around(0, 0.24), IRON), { ...box(around(0, w * 0.34), [0, y], [-d / 2, 0.5], '#3b8fc4', stop), form: 'side', side: [[0.5, r * 0.9], [0.35, y - 0.05], [-0.5, y - 0.1], [-d / 2, 0.25], [-d / 2, 0], [-d / 2 + 0.6, 0]] },
      pole(at(-long * 0.42), at(long * 0.75), w * 0.24, '#5b3b8c', w * 0.19, 16, stop), pole(at(long * 0.75), at(long), w * 0.24, GOLD, w * 0.26, 16), pole(at(long), at(long + 0.015), w * 0.19, COAL, w * 0.19, 16), ...[-0.3, 0.18].map((t) => pole(at(long * t - 0.09), at(long * t + 0.09), w * 0.265, GOLD, w * 0.265, 16)),
      ball(around(0, w * 0.46), around(at(-long * 0.42)[1], w * 0.46), around(at(-long * 0.42)[2], w * 0.46), '#5b3b8c'), ball(around(0, 0.34), around(at(-long * 0.72)[1], 0.34), around(at(-long * 0.72)[2], 0.34), GOLD), ...wire([at(-long * 0.3, w * 0.2), at(-long * 0.38, w * 0.34), at(-long * 0.52, w * 0.4)], 0.035, CREAM),
      ...range(5).map((k) => ball(around((some(k) - 0.5) * w * 0.28, 0.2), around(at(long)[1] + (some(k + 4) - 0.4) * 0.4, 0.2), around(at(long)[2] + 0.06, 0.2), oneOf(['#f0b63c', '#2fb3a5', '#e4573d', '#fbf7ea', '#d9478a'], k))),
    ]
  },
  gardenmoon: (w, h, d) => {
    const [r, y] = [w * 0.46, h - w * 0.46]
    const crater = (a: number, b: number, much: number): Part => { const n: Three = [Math.cos(b) * Math.sin(a), Math.sin(b), Math.cos(b) * Math.cos(a)]; const on = (t: number): Three => [n[0] * t, y + n[1] * t, n[2] * t]; return pole(on(r * 0.9), on(r * 1.008), much, '#b8b0bd', much * 0.86, 12) }
    return [
      turnedOn([[0, 0], [w * 0.42, 0], [w * 0.42, 0.3], [w * 0.34, 0.42], [w * 0.28, 1], [w * 0.36, 1.15], [w * 0.36, 1.35], [w * 0.2, 1.35], [w * 0.16, 1.22], [0, 1.22]], '#3f4a6b', [0, 0], 12, d / w, stop), round(around(0, w * 0.32), [1.22, 1.3], around(0, w * 0.32), 'glow'),
      ball(around(0, r * 2), around(y, r * 2), around(0, r * 2), '#dcd6df'), ...([[0.3, 0.3, 0.3], [-0.7, 0.1, 0.2], [0.9, -0.3, 0.24], [-0.2, -0.5, 0.17], [2.2, 0.4, 0.3], [3.4, -0.1, 0.24], [4.4, 0.5, 0.2], [-0.35, 0.8, 0.16], [1.6, 0.1, 0.15]] as const).map(([a, b, m]) => crater(a, b, m * r)),
      // a very small flag, from a very small somebody
      pole([0.1, y + r * 0.98, 0], [0.1, y + r + 0.5, 0], 0.015, STEEL, 0.015, 4), box([0.1, 0.42], [y + r + 0.3, y + r + 0.5], around(0, 0.02), '#e4573d', { bare: true }),
    ]
  },
  statue: (w, h, d) => {
    const [low, s] = [h * 0.26, (h * 0.74) / 6.5]
    const y = (n: number) => low + n * s
    const part = (x: number, at: number, wide: number, high: number, z: number, deep: number) => soft(around(x * s, wide * s), [y(at), y(at + high)], around(z * s, deep * s), GOLD)
    return [
      box([-w / 2, w / 2], [0, low * 0.22], [-d / 2, d / 2], '#efe9dc', stop), box([-w * 0.42, w * 0.42], [low * 0.22, low * 0.84], [-d * 0.42, d * 0.42], '#f8f4ea', stop), box([-w * 0.47, w * 0.47], [low * 0.84, low], [-d * 0.47, d * 0.47], '#efe9dc', stop), box([-w * 0.26, w * 0.26], [low * 0.38, low * 0.68], [d * 0.42, d * 0.44], GOLD),
      ...[-1, 1].flatMap((i) => [part(i * 0.42, 0, 0.7, 0.42, 0.14, 1.2), part(i * 0.4, 0.35, 0.56, 1.75, 0, 0.6)]), part(0, 1.95, 1.6, 1.95, 0, 0.95), part(0, 1.9, 1.66, 0.24, 0, 1),
      // a head as large as everybody's here, with a chin that is proud of itself
      part(0, 4.05, 1.62, 1.7, 0.02, 1.5), part(0, 5.35, 1.78, 0.6, -0.08, 1.66), ...[-1, 1].map((i) => ball(around(i * 0.34 * s, 0.36 * s), around(y(4.95), 0.42 * s), around(0.77 * s, 0.14 * s), '#fbe6a4')), part(0, 4.62, 0.26, 0.34, 0.84, 0.24), box(around(0, 0.6 * s), [y(4.38), y(4.46)], around(0.78 * s, 0.05 * s), '#a87a1e'),
      // one hand on the hip, the other one points at whatever is next
      pole([-0.8 * s, y(3.65), 0], [-1.42 * s, y(2.85), 0.1 * s], 0.25 * s, GOLD, 0.22 * s, 8), pole([-1.42 * s, y(2.85), 0.1 * s], [-0.82 * s, y(2.2), 0.3 * s], 0.22 * s, GOLD, 0.2 * s, 8), ball(around(-0.8 * s, 0.46 * s), around(y(2.2), 0.46 * s), around(0.32 * s, 0.46 * s), GOLD),
      pole([0.8 * s, y(3.6), 0], [1.3 * s, y(4.5), 0.3 * s], 0.25 * s, GOLD, 0.22 * s, 8), pole([1.3 * s, y(4.5), 0.3 * s], [1.5 * s, y(5.75), 0.5 * s], 0.22 * s, GOLD, 0.19 * s, 8), ball(around(1.52 * s, 0.48 * s), around(y(5.9), 0.48 * s), around(0.52 * s, 0.48 * s), GOLD), pole([1.52 * s, y(6), 0.52 * s], [1.62 * s, y(6.5), 0.62 * s], 0.1 * s, GOLD, 0.09 * s, 6),
      { ...box([-0.85 * s, 0.85 * s], [y(0.6), y(3.9)], [-1.1 * s, -0.45 * s], '#d49e2c'), form: 'side', side: [[-0.45 * s, y(3.9)], [-0.62 * s, y(3.8)], [-1.15 * s, y(0.7)], [-0.95 * s, y(0.6)], [-0.45 * s, y(3.2)]] },
    ]
  },
}
