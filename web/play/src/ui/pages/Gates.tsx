/** The gates that have stamped somebody: where the blue in the portal gun goes, for nothing, from wherever they are. */
import { cityOf } from '@/rules/places/capitol'
import { useEffect, useState } from 'react'
import type { Post } from '@/rules/base/answers'
import { aimAt, SHELVES, shelved, toGate } from '@/game/dial'
import { call } from '@/state/live'
import { useStory } from '@/state/story'

/** How many are on the list, the latest first. */
const MOST = 40
/** What a gate is called that is under a capitol, and of which region that is. */
export const regionIn = (p: Post) => (p.capital?.here ? p.capital.region : undefined)
export const nameOf = (p: Post) => (p.capital?.here ? `The capitol, ${cityOf(p.capital.region, p.capital.city)}` : ([p.name, p.road].filter(Boolean).join(', ') || 'A Bureau by the road'))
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
  const shelves = shelved(useStory())
  if (all && !all.length && !shelves) return null
  return (
    <>
      <h2>Gates that know you</h2>
      {!all && <p role={wrong ? 'alert' : 'status'}>{wrong || 'Asking the gates…'}</p>}
      <ul>
        {shelves && <li><button onClick={() => aimAt(SHELVES)}><b>{SHELVES.name}</b><span>Behind every closet, in blue</span></button></li>}
        {all?.map((p) => (
          <li key={p.id}>
            <button onClick={() => aimAt(toGate(nameOf(p), p.id, regionIn(p)))}>
              <b>{nameOf(p)}</b>
              <span>{p.capital?.here ? `The counter under it, for all of ${p.capital.name}, in blue` : 'The Bureau under it, in blue'}</span>
            </button>
          </li>
        ))}
      </ul>
    </>
  )
}
