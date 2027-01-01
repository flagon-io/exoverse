import { expect, it } from 'vitest'
import { features } from './mvt'

// a tile put together by hand: every part is its number, its length and what is in it
const part = (n: number, ...all: number[]) => [n * 8 + 2, all.length, ...all]
const text = (n: number, s: string) => part(n, ...new TextEncoder().encode(s))
const point = [...part(2, 0, 0), 3 * 8, 1, ...part(4, 9, 0x80, 0x20, 0x80, 0x40)] // one tag, a point at 2048, 4096
const layer = (name: string, last = false) => { const rest = [...part(2, ...point), ...text(3, 'class'), ...part(4, ...text(1, name + '!')), 5 * 8, 0x80, 0x20]; return part(3, ...(last ? [...rest, ...text(1, name)] : [...text(1, name), ...rest])) }

it('reads what is in every layer, or only in those one asks for', () => {
  const tile = new Uint8Array([...layer('water'), ...layer('poi'), ...layer('park')])
  const all = features(tile)
  expect(all.map((f) => [f.layer, f.type, f.tags.class, f.rings])).toEqual(['water', 'poi', 'park'].map((l) => [l, 1, `${l}!`, [[[0.5, 1]]]]))
  expect(features(tile, new Set(['water', 'park']))).toEqual(all.filter((f) => f.layer !== 'poi'))
})
it('leaves a layer out that only says its name at the end', () => {
  expect(features(new Uint8Array([...layer('poi', true), ...layer('water', true)]), new Set(['water'])).map((f) => f.tags.class)).toEqual(['water!'])
})
