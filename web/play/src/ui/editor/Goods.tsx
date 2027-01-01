'use client'
/**
 * What costs money in a home, and paying for it. Whoever shows a home to furnish puts <GoodsBar> over it, and a <Price> on each thing of the
 * catalogue. Anything can be put down. In the home one lives in, what isn't paid for is only seen here until it is, and everything else is
 * saved. The server counts: this only shows it.
 */
import { useEffect, useMemo, useState } from 'react'
import { type Item, type Layout, type Model, type Rules } from '@/rules/home/layout'
import { countPriced, type Many, type Owes, owes, PRICED, pricedAs } from '@/rules/home/priced'
import { god } from '@/state/god'
import type { Layouts } from '@/state/layouts'
import { call, useServer } from '@/state/live'
import { usePurse } from '@/state/purse'
import { settled as earned, recount } from '@/state/story'

/** Goods as the server has them. bare: only what a layout adds counts, as in the lab. */
type Has = { owned: Many; came: Many; mine: boolean; lived: boolean; bare: boolean }
const dollars = (n: number) => `$${n.toLocaleString('en-US')}`

/** home: which one, one's own if nothing is said, or 'lab'. */
export function useGoods(home?: string) {
  const { data, error, load } = useServer<Has>(`/api/goods${home ? `?home=${home}` : ''}`, 'layouts')
  return useMemo(() => ({
    has: data ?? null, error, load,
    /** What there is to pay for in there, of everything that stands in it. */
    owes: (items: readonly Item[]): Owes => (data ? owes(countPriced(data.bare ? items.filter((i) => i.key.startsWith('new.')) : items), data.came, data.owned) : { all: [], total: 0 }),
  }), [data, error, load])
}
export type Goods = ReturnType<typeof useGoods>

/** What something of the catalogue costs, and how many one has. Nothing for what is free. */
export function Price({ of, goods }: { of: Pick<Model, 'kind' | 'size'>; goods: Goods }) {
  const id = pricedAs({ kind: of.kind, w: of.size[0] })
  if (!id) return null
  const [own, came] = [goods.has?.owned[id] ?? 0, goods.has?.came[id] ?? 0]
  return <small className="tag"><b>{dollars(PRICED[id].price)}</b>{own > 0 ? <span>Yours: {own}</span> : came > 0 ? <span>{came} came with it</span> : null}</small>
}

type Props = {
  goods: Goods
  /** Everything that stands there now, as it is shown. */
  items: readonly Item[]
  /** For the home one lives in: who keeps its layouts, and its rules. Leave them out for a draft. */
  keeper?: Layouts
  rules?: Rules
  /** For a draft: what it has to be paid for. */
  before?: string
  /** Once it is paid. */
  onPaid?: () => void
}
/** What isn't paid for, and a button that pays. Nothing while there is nothing to pay. */
export function GoodsBar({ goods, items, keeper, rules, before = 'Before you can live here', onPaid }: Props) {
  const { cash } = usePurse()
  const [busy, setBusy] = useState(false)
  const [wrong, setWrong] = useState('')
  const { has, owes: count } = goods
  const lived = !!has?.lived
  // what is only tried stays here, and goes when this does
  useEffect(() => {
    if (keeper && rules && lived) keeper.pricing((l: Layout) => count(rules.furnish(l)))
  }, [keeper, rules, lived, count])
  useEffect(() => () => keeper?.pricing(null), [keeper])
  const { all, total } = count(items)
  useEffect(() => setWrong(''), [total])
  if (!has || !total) return null
  const short = god() ? 0 : total - cash
  const pay = async () => {
    setBusy(true)
    setWrong('')
    try {
      await earned() // what was just earned counts as well
      const own = Object.fromEntries(all.map((o) => [o.id, (has.owned[o.id] ?? 0) + o.many]))
      await call('POST', '/api/goods', { own, pay: total })
      await Promise.all([goods.load(), recount()])
      onPaid?.()
    } catch (e) {
      setWrong((e as Error).message)
    }
    setBusy(false)
  }
  return (
    <section className="unpaid" aria-label="Not paid for yet">
      <h2>{lived ? 'Only trying' : before}</h2>
      <ul>{all.map((o) => <li key={o.id}><span>{o.many > 1 && `${o.many} × `}{o.name}</span><b>{dollars(o.many * o.price)}</b></li>)}</ul>
      {has.mine ? <>
        <button className="primary wide" disabled={busy || short > 0} onClick={() => void pay()}>{busy ? 'Paying…' : `Buy for ${dollars(total)}`}</button>
        <p>{short > 0 ? `You have ${dollars(cash)}, ${dollars(short)} to go.` : `You have ${dollars(cash)}. What you buy stays yours, in any home.`}{lived && ' Until then nobody else sees it, and it goes when you leave.'}</p>
      </> : <p>Only whoever the home belongs to can buy for it. Nobody else sees this, and it goes when you leave.</p>}
      {wrong && <p className="wrong" role="alert">{wrong}</p>}
    </section>
  )
}
