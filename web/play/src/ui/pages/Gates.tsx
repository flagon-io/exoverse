/** The gates that have stamped somebody: where the blue in the portal gun goes, for nothing, from wherever they are. */
import { useEffect, useState } from 'react'
import type { Post } from '@/rules/base/answers'
import { aimAt, toGate } from '@/game/dial'
import { call } from '@/state/live'
import { useStory } from '@/state/story'

/** How many are on the list, the latest first. */
const MOST = 40
export const nameOf = (p: Post) => (p.capital?.here ? p.capital.city : (p.next?.name ?? 'A Bureau by the road'))
/** The ones that know somebody, as soon as they have answered. Empty for whoever has no portal gun yet. */
export function useGates(): { all: Post[] | null; wrong: string } {
  const { kit, stamps } = useStory()
  const [all, setAll] = useState<Post[] | null>(null)
  const [wrong, setWrong] = useState('')
  const of = kit.includes('portalgun') ? stamps.slice(-MOST).reverse().join() : ''
  useEffect(() => {
    if (!of) return
    let gone = false
    call<Post[]>('GET', `/api/world/bureaus?of=${of}`).then((posts) => !gone && setAll(posts), () => !gone && setWrong('The gates don’t answer right now.'))
    return () => void (gone = true)
  }, [of])
  return { all: of ? all : NONE, wrong }
}
const NONE: Post[] = []
export function Gates() {
  const { all, wrong } = useGates()
  if (all && !all.length) return null
  return (
    <>
      <h2>Gates that know you</h2>
      {!all && <p role={wrong ? 'alert' : 'status'}>{wrong || 'Asking the gates…'}</p>}
      <ul>
        {all?.map((p) => (
          <li key={p.id}>
            <button onClick={() => aimAt(toGate(nameOf(p), p.id, p.at, p.turn))}>
              <b>{nameOf(p)}</b>
              <span>{p.capital?.here ? `The capital of ${p.capital.name}, in blue` : 'The Bureau next to it, in blue'}</span>
            </button>
          </li>
        ))}
      </ul>
    </>
  )
}
