import { expect, it, vi } from 'vitest'
import type { Item, Layout } from '@/rules/home/layout'
import { countPriced, type Many, owes } from '@/rules/home/priced'

// a server with one layout that is on, in the home somebody lives in
const sent: Layout[] = []
let there: { id: string; name: string; revision: number; on: boolean; data: Layout }
vi.mock('@/state/me', () => ({ me: () => null }))
vi.mock('@/state/live', () => ({
  onChanged: () => () => {},
  call: async (how: string, _: string, what?: { data?: Layout }) => {
    if (how === 'GET') return [structuredClone(there)]
    if (what?.data) { sent.push(what.data); there = { ...there, data: structuredClone(what.data), revision: there.revision + 1 } }
    return structuredClone(there)
  },
}))
const at = (kind: string, n: number): Item => ({ key: `new.${n}`, kind, layer: 'main', x: n, y: 0, z: 0, turn: 0, w: 3, d: 2, h: 3 })
const kinds = (l?: Layout) => l?.added.map((i) => i.kind)

it('saves what is paid for, shows the rest here, and saves that once it is paid', async () => {
  vi.stubGlobal('localStorage', { getItem: () => null, setItem() {}, removeItem() {} })
  const empty = { moved: {}, removed: [], added: [] }
  there = { id: 'l', name: 'Idea 1', revision: 1, on: true, data: empty }
  const { layoutsIn } = await import('@/state/layouts')
  const keeper = layoutsIn('h')
  let owned: Many = {}
  const price = () => keeper.pricing((l) => owes(countPriced(l.added), {}, owned))
  await keeper.make(false)
  sent.length = 0
  price()
  const add = (i: Item) => keeper.edit((l) => ({ ...l, added: [...l.added, i] }))
  const flushed = () => vi.waitFor(() => { if (!sent.length) throw new Error('nothing yet') }, 3000)
  add(at('bed', 1))
  add(at('hottub', 2))
  await flushed()
  expect(kinds(sent.at(-1))).toEqual(['bed'])
  expect(kinds(keeper.activeLayout()?.data)).toEqual(['bed', 'hottub'])
  // paid
  owned = { hottub: 1 }
  sent.length = 0
  price()
  await flushed()
  expect(kinds(sent.at(-1))).toEqual(['bed', 'hottub'])
  // one more is tried, and nobody pays: it is gone afterwards, and the rest isn't
  sent.length = 0
  add(at('hottub', 3))
  await flushed()
  keeper.pricing(null)
  await vi.waitFor(() => expect(kinds(keeper.activeLayout()?.data)).toEqual(['bed', 'hottub']))
  expect(kinds(there.data)).toEqual(['bed', 'hottub'])
})
