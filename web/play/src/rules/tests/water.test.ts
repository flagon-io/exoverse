import { expect, test } from 'vitest'
import { inside } from '../home/house'
import type { Point } from '../home/plan'
import { area, type Element, readTile, ribbon } from '../earth/tile'

const way = (tags: Record<string, string>, line: Point[]): Element => ({ type: 'way', id: 1, tags, geometry: line.map(([lon, lat]) => ({ lon, lat })) })
const read = (all: Element[], here = (_p: Point) => true) => readTile(all, (p) => [p.lon, p.lat], here)
const CANAL: Point[] = [[0, 0], [300, 0], [600, 80]]

test('a canal is water with a bed, and what runs in a pipe is not to be seen', () => {
  const { channels, areas } = read([way({ waterway: 'canal' }, CANAL), way({ waterway: 'canal', tunnel: 'culvert' }, [[600, 80], [900, 80]])])
  expect(channels).toEqual([{ line: CANAL, width: 20 }])
  const wet = (x: number, z: number) => areas.some((a) => a.kind === 'water' && inside(a.outline, x, z))
  expect([wet(150, 0), wet(150, 9), wet(150, 12), wet(301, 1), wet(750, 80)]).toEqual([true, true, false, true, false])
})
test('a gravel way beside it is for walking, wherever it is a street elsewhere', () => {
  const beside = CANAL.map(([x, z]): Point => [x, z + 25])
  const [path] = read([way({ waterway: 'canal' }, CANAL), way({ highway: 'service', surface: 'gravel' }, beside)]).roads
  expect(path).toMatchObject({ kind: 'walk', soft: true, width: 10 })
  // also where the water goes under a street
  expect(read([way({ waterway: 'canal', tunnel: 'culvert' }, CANAL), way({ highway: 'service', surface: 'gravel' }, beside)]).roads[0].kind).toBe('walk')
  // paved, or far from the water, cars go there
  expect(read([way({ waterway: 'canal' }, CANAL), way({ highway: 'service' }, beside)]).roads[0]).toMatchObject({ kind: 'lane' })
  expect(read([way({ waterway: 'canal' }, CANAL), way({ highway: 'service', surface: 'gravel' }, beside.map(([x, z]) => [x, z + 300]))]).roads[0]).toMatchObject({ kind: 'lane', soft: true })
})
test('a line is shared out over tiles, each stretch to one of them', () => {
  const halves = [(p: Point) => p[0] < 300, (p: Point) => p[0] >= 300].map((here) => read([way({ waterway: 'canal' }, CANAL)], here))
  expect(halves.map((h) => h.channels.map((c) => c.line))).toEqual([[CANAL.slice(0, 2)], [CANAL.slice(1)]])
})
test('width in meters or feet, and a stream that is dry most of the year', () => {
  expect(read([way({ waterway: 'ditch', width: '2' }, CANAL)]).channels[0].width).toBeCloseTo(6.56)
  expect(read([way({ waterway: 'ditch', width: "12'" }, CANAL)]).channels[0].width).toBe(12)
  const { channels, areas } = read([way({ waterway: 'stream', intermittent: 'yes' }, CANAL)])
  expect(channels[0].dry).toBe(true)
  expect(areas.every((a) => a.kind === 'sand')).toBe(true)
})
test('the pieces of a ribbon meet without a gap or an overlap', () => {
  const total = ribbon([[0, 0], [100, 0], [100, 100]], 5).reduce((sum, q) => sum + area(q), 0)
  expect(total).toBeCloseTo(2000)
})
test('a street is as wide as the sidewalks beside it leave room for', () => {
  const street = way({ highway: 'residential' }, [[0, 0], [400, 0]])
  const walk = (z: number) => way({ highway: 'footway', footway: 'sidewalk' }, [[0, z], [400, z]])
  expect(read([street]).roads[0].width).toBe(30)
  expect(read([street, walk(20), walk(-23)]).roads[0].width).toBe(22)
  expect(read([street, walk(26)]).roads[0].width).toBe(34)
  // what crosses it says nothing, and neither does a path further off
  expect(read([street, way({ highway: 'footway' }, [[200, -60], [200, 60]]), walk(60)]).roads[0].width).toBe(30)
})
