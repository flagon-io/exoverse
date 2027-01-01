import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import * as T from 'three'
import { middle } from './tile'
import { MODELED, outlineOf, sideOf, topOf, wrongWith } from './modeled'

// What a pull request with a new building has to pass, next to what the server checks. The messages are for whoever wrote the file.
const dir = new URL('../../../../../content/buildings/', import.meta.url)
const files = readdirSync(dir).flatMap((d) => readdirSync(new URL(`${d}/`, dir)).map((f) => `${d}/${f}`))
const all = files.map((file) => ({ file, got: MODELED.safeParse(JSON.parse(readFileSync(new URL(file, dir), 'utf8'))) }))

describe('content/buildings', () => {
  it('has only files that can be read', () => expect(all.flatMap((b) => (b.got.success ? [] : [`${b.file}: ${b.got.error.message}`]))).toEqual([]))
  it('has every building once', () => { const ids = all.map((b) => b.got.data?.id); expect(new Set(ids).size).toBe(ids.length) })
  it.each(all.flatMap(({ file, got }) => (got.data ? [{ file, b: got.data }] : [])))('$file makes sense', ({ b }) => {
    expect(wrongWith(b)).toEqual([])
    expect(topOf(b)).toBeGreaterThan(8)
    expect(b.credit.every((c) => /^(CC0|CC BY(-SA)? \d\.\d|Public domain)$/.test(c.license)), 'a license we may use').toBe(true)
  })
})
it('knows which side a wall is on', () => {
  const box = outlineOf({ at: [-10, -20, 10, 20], to: 5, front: 'x' }, [])
  expect(box.map((a, i) => sideOf(a, box[(i + 1) % 4]))).toEqual(['n', 'e', 's', 'w'])
  // the other way around it comes out the same
  const back = outlineOf({ outline: [[-10, 20], [10, 20], [10, -20], [-10, -20]], to: 5, front: 'x' }, [])
  expect(new Set(back.map((a, i) => sideOf(a, back[(i + 1) % 4])))).toEqual(new Set(['n', 'e', 's', 'w']))
  expect(T.ShapeUtils.area(back.map(([x, y]) => new T.Vector2(x, y)))).toBeGreaterThan(0)
  expect(middle(box)).toEqual([0, 0])
  expect(outlineOf({ at: [0, 0, 10, 10], cut: 2, to: 5, front: 'x' }, [])).toHaveLength(8)
})
