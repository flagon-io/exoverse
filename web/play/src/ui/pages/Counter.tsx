/** The counter of a Visitors' Bureau: what the clerk pays for what is not from here, and the orders on the board next to it. */
import { type CSSProperties, useEffect, useState } from 'react'
import { ALL_GOODS, GOODS, type Load } from '@/rules/things/goods'
import { dayOf, offer, orders, TIRED, tired } from '@/rules/story/money'
import { Lump } from '@/ui/hud/Belt'
import { note } from '@/state/game'
import { Sticker } from '@/ui/icons'
import { clock, story, deed, useStory } from '@/state/story'

export function Counter() {
  const s = useStory()
  const [now, setNow] = useState(clock)
  useEffect(() => { const t = setInterval(() => setNow(clock()), 20_000); return () => clearInterval(t) }, [])
  const mine = ALL_GOODS.filter((g) => s.goods[g])
  const sell = (what: Load) => {
    const had = story().cash
    if (!deed({ do: 'sell', what })) return note('The clerk looks at it, and then at you', 'goods')
    setNow(clock())
    note(`Sold  +$${story().cash - had}`, 'coin')
  }
  const all = mine.reduce((sum, g) => sum + offer(s, g, s.goods[g]!, now), 0)
  const board = orders(s, now)
  const left = Math.ceil((86_400 - (now % 86_400)) / 3600)
  return (
    <div className="counter">
      <section className="board">
        <header><h2>What you have on you</h2>{mine.length > 1 && <button onClick={() => sell(s.goods)}>Sell all of it<small>${all.toLocaleString('en-US')}</small></button>}</header>
        <ul>
          {mine.map((g) => {
            const bored = tired(s, g, now) / TIRED
            return (
              <li key={g} style={{ '--of': GOODS[g].color } as CSSProperties}>
                <Lump of={g} />
                <span><b>{s.goods[g]} {GOODS[g].name.toLowerCase()}</b><small>{bored < 0.1 ? 'They would love some' : bored < 0.6 ? 'They have had some of that today' : 'They have a whole drawer of it by now'}</small></span>
                <button onClick={() => sell({ [g]: 1 })}>One<small>${offer(s, g, 1, now)}</small></button>
                <button className="primary" onClick={() => sell({ [g]: s.goods[g] })}>All<small>${offer(s, g, s.goods[g]!, now).toLocaleString('en-US')}</small></button>
              </li>
            )
          })}
        </ul>
        {!mine.length && <p>Your pockets are empty. The clerk buys rocks, plants and whatever else comes from somewhere else. What is in your storage at home has to come along in your pockets.</p>}
        <p className="have">The more of one thing they get, the less they pay for it. A day later it is news again.</p>
      </section>
      <section className="board">
        <header><Sticker of="bag" size={44} color="#ffd16b" /><h2>Orders</h2><em>New ones in {left} {left === 1 ? 'hour' : 'hours'}</em></header>
        <ul>
          {board.map((o) => {
            const has = s.goods[o.good] ?? 0
            return (
              <li key={o.n} className={o.done ? 'shut' : undefined} style={{ '--of': GOODS[o.good].color } as CSSProperties}>
                <Lump of={o.good} />
                <span><b>{o.many} {GOODS[o.good].name.toLowerCase()}</b><small>{o.who}. {o.why}.</small></span>
                <em>{o.done ? 'Done' : `${Math.min(has, o.many)} of ${o.many}`}</em>
                {o.done ? <span /> : <button className="primary" disabled={has < o.many} onClick={() => (deed({ do: 'order', day: dayOf(now), n: o.n }) ? note(`${o.who} says thanks  +$${o.pays}`, 'coin') : setNow(clock()))}>Deliver<small>${o.pays.toLocaleString('en-US')}</small></button>}
              </li>
            )
          })}
        </ul>
      </section>
    </div>
  )
}
