/** What the story needs and a home doesn't have: said where nobody can miss it, for as long as it lasts, and put right with one click. */
import { useState } from 'react'
import type { SavedLayout } from '@/rules/base/answers'
import { fill } from '@/rules/home/fill'
import { raise } from '@/rules/home/house'
import { EMPTY, type Item, type Layout, original, rulesOf } from '@/rules/home/layout'
import { type Lack, tell } from '@/rules/home/needs'
import type { Plan } from '@/rules/home/plan'
import { call } from '@/state/live'

/** Everything that stands in a home with that layout, without working out its walls. */
export const furnished = (plan: Plan, l: Layout = EMPTY): Item[] => [...original(plan).filter((i) => !l.removed.includes(i.key)).map((i) => ({ ...i, ...l.moved[i.key] })), ...l.added]
/** The layout that a home is furnished by, if any. here: the home one lives in. */
const at = (home: string, here = false) => (here ? '' : `?home=${home}`)
export const layoutOn = (home: string, here?: boolean) => call<SavedLayout[]>('GET', `/api/layouts${at(home, here)}`).then((all) => all.find((l) => l.on) ?? null)
/** Adds what is missing to the furniture of a home, as few things as do it, and says what there was no room for. */
export async function addMissing(home: string, plan: Plan, here?: boolean): Promise<Lack[]> {
  const on = await layoutOn(home, here)
  const house = raise(plan, 'draft.')
  const { added, left } = fill(house, rulesOf(house).furnish(on?.data ?? EMPTY))
  if (!added.length) return left
  const data: Layout = { ...(on?.data ?? EMPTY), added: [...(on?.data.added ?? []), ...added] }
  if (on) await call('PUT', `/api/layouts/${on.id}${at(home, here)}`, { revision: on.revision, data })
  else {
    const made = await call<SavedLayout>('POST', `/api/layouts${at(home, here)}`, { name: 'Furniture', data })
    await call('PUT', `/api/house${at(home, here)}`, { layout: made.id })
  }
  return left
}

/** The number that `tell` names: what stops the story, and only without any of that the rest. */
export const countOf = (all: Lack[]) => all.filter((l) => l.stops).length || all.length

/** Each of them: what, and for which quest. onAdd: picks it, ready to be put down. */
export function Lacking({ all, onAdd }: { all: Lack[]; onAdd?: (l: Lack) => void }) {
  return (
    <ul className="lacks">
      {all.map((l) => (
        <li key={l.id} data-stops={l.stops || undefined}>
          <span><b>{l.what}</b><small>{l.stops ? `The story stops at “${l.name}”` : `For “${l.name}”. ${l.instead}`}</small></span>
          {onAdd && <button onClick={() => onAdd(l)}>{l.add ? 'Add one' : 'To the walls'}</button>}
        </li>
      ))}
    </ul>
  )
}
/** Over the picture in the Editor. */
export function Missing({ all, onAdd, onFill }: { all: Lack[]; onAdd: (l: Lack) => void; onFill: () => void }) {
  const [open, setOpen] = useState(false)
  if (!all.length) return null
  return (
    <section className="missing" data-stops={all[0].stops || undefined} aria-label="What the story needs">
      <button className="tell" aria-expanded={open} onClick={() => setOpen(!open)}><span role="status">{tell(all)}</span><i>{open ? 'Close' : 'Show'}</i></button>
      {open && <div><Lacking all={all} onAdd={(l) => { setOpen(false); onAdd(l) }} />{all.some((l) => l.add) && <button className="tall" onClick={() => { setOpen(false); onFill() }}>Add {all.length > 1 ? 'all of it' : 'it'} for me</button>}</div>}
    </section>
  )
}
/** Before somebody moves into a home where the story would stop. onFill: only for a home of one's own. */
export function Sure({ all, busy, onFill, onBack, onAnyway }: { all: Lack[]; busy?: boolean; onFill?: () => void; onBack: () => void; onAnyway: () => void }) {
  return (
    <div className="sure" role="alertdialog" aria-label="Something is missing in this home">
      <h3>{tell(all)}</h3>
      <Lacking all={all} />
      <div className="row">
        {onFill && <button className="primary" autoFocus disabled={busy} onClick={onFill}>{busy ? 'Carrying it in…' : 'Add what’s missing'}</button>}
        <button className="tall" autoFocus={!onFill} disabled={busy} onClick={onBack}>Go back</button>
        <button className="tall" disabled={busy} onClick={onAnyway}>Move in anyway</button>
      </div>
      {onFill && <p>It goes where there is room, and you can move all of it later.</p>}
    </div>
  )
}
