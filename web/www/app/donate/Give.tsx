'use client'
import { useState } from 'react'

type Gifts = { once: number[]; month: number[]; least: number; most: number }
const box = 'cursor-pointer border-4 border-ink px-5 py-3 text-center has-focus-visible:outline-4 has-focus-visible:outline-goo'
const on = (yes: boolean) => (yes ? 'bg-goo text-ink' : 'bg-night hover:bg-ink')

/** How much, and how often. One of the suggested amounts, or any other. It is an ordinary form, and Stripe's own page comes after it. */
export function Give({ gifts, open, monthly }: { gifts: Gifts; open: boolean; monthly: boolean }) {
  const [every, setEvery] = useState<'once' | 'month'>('once')
  const [much, setMuch] = useState(String(gifts.once[1]))
  const [own, setOwn] = useState(false)
  const turn = (to: 'once' | 'month') => { setEvery(to); if (!own) setMuch(String(gifts[to][1])) }
  const number = Number(much.replace(',', '.'))
  const fine = /^\d{1,5}([.,]\d{1,2})?$/.test(much) && number >= gifts.least && number <= gifts.most
  return (
    <form action="/donate/go" method="post" className="mt-12 grid max-w-[40em] gap-7 border-4 border-ink bg-deep p-6 shadow-block sm:p-9">
      <input type="hidden" name="amount" value={much} />
      <fieldset className="grid grid-cols-2">
        <legend className="mb-3 text-dim">How often?</legend>
        {(['once', 'month'] as const).map((k) => (
          <label key={k} className={`loud text-[1.4em] first-of-type:-mr-1 ${box} ${on(every === k)} ${k === 'month' && !monthly ? 'pointer-events-none opacity-50' : ''}`}>
            <input type="radio" name="every" value={k} checked={every === k} disabled={k === 'month' && !monthly} onChange={() => turn(k)} className="sr-only" />{k === 'once' ? 'Once' : 'Every month'}
          </label>
        ))}
      </fieldset>
      <fieldset>
        <legend className="mb-3 text-dim">How much?</legend>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {gifts[every].map((n) => (
            <label key={n} className={`loud text-[1.6em] ${box} ${on(!own && much === String(n))}`}>
              <input type="radio" name="suggested" checked={!own && much === String(n)} onChange={() => { setOwn(false); setMuch(String(n)) }} className="sr-only" />${n}
            </label>
          ))}
        </div>
        <label className={`mt-3 flex items-center gap-3 border-4 px-5 py-2 focus-within:border-goo ${own ? 'border-goo' : 'border-ink'} bg-night`}>
          <span className="shrink-0 text-dim">Or any other amount</span><span className="loud ml-auto text-[1.6em]">$</span>
          <input inputMode="decimal" autoComplete="off" value={own ? much : ''} placeholder="0" maxLength={8} onChange={(e) => { setOwn(true); setMuch(e.target.value.trim()) }} className="loud w-[4.5em] bg-transparent text-[1.6em] outline-none" />
        </label>
        <p className="mt-2 min-h-[1.5em] text-[0.88em] text-dim" role="status">{own && much && !fine ? `Anything from $${gifts.least} to $${gifts.most}.` : ''}</p>
      </fieldset>
      <button disabled={!open || !fine} className="loud border-4 border-ink bg-goo px-8 py-4 text-[1.7em] text-ink shadow-block enabled:cursor-pointer enabled:hover:brightness-110 disabled:opacity-60">
        {!open ? 'Opens soon' : fine ? `Give $${much}${every === 'month' ? ' a month' : ''}` : 'Give'}
      </button>
      <p className="-mt-2 text-[0.88em] text-dim">In US dollars. You pay on Stripe’s own page, which comes next.</p>
    </form>
  )
}
