import { expect, it } from 'vitest'
import { known } from '@/engine/paint/letters'
import { ITEMS } from '../story/money'
import { OPENS, whyShut } from './closed'
import { STOCK } from './stock'
import { isBar } from '../earth/brands'

it('has something to sell in every shop that is open, and sends nobody to one that is not', () => {
  for (const t of OPENS) expect(isBar(t) || STOCK[t], t).toBeTruthy()
  for (const o of Object.values(ITEMS)) for (const t of o.trades) expect(OPENS).toContain(t)
})
it('has a note for every closed door, not the same one all along a street, in letters there are', () => {
  for (const t of ['garage', 'bar'] as const) {
    const all = Array.from({ length: 200 }, (_, i) => whyShut(t, 8453183792 + i * 8))
    expect(new Set(all).size).toBeGreaterThan(t === 'bar' ? 3 : 15)
    for (const o of all) expect(known(o), o).toBe(true)
  }
})
