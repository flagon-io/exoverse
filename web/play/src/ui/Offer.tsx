/** What one's own AI has to say while one plays: it wants to read a home, or it has one to walk around in. Nothing changes before one says so. */
import { useEffect, useState } from 'react'
import type { Draft, Offered } from '@/rules/base/answers'
import { bare } from '@/rules/home/bare'
import { note, useHud } from '@/state/game'
import { call, onChanged, useServer } from '@/state/live'
import { flush, stayPut } from '@/state/me'
import { rehomed } from '@/state/reset'
import { recount } from '@/state/story'
import { useWork } from './door/Parts'
import { Window } from './Window'

/** A home that nobody ever changed a wall of is only a plan, and taking one apart is work for a browser. */
async function read() {
  const all = await call<{ id: string }[]>('GET', '/api/unread')
  if (!all.length) return
  const { open } = await import('@/rules/home/opening')
  for (const { id } of all) {
    const d = await call<Draft>('GET', `/api/drafts/${id}`)
    await call('PUT', `/api/unread/${id}`, { revision: d.revision, form: { ...open(d.craft ? d.plan : bare(d.plan, d.off)).form, name: d.name } })
  }
}

/** onLook: opens it in the Editor. Nothing is answered by that, so it asks again afterwards. */
export function Offer({ afoot = false, onLook }: { afoot?: boolean; onLook: (id: string) => void }) {
  const { over } = useHud()
  const { data: o, load } = useServer<Offered | null>('/api/offer', 'offer')
  const { run, busy, said } = useWork()
  const [later, setLater] = useState('')
  useEffect(() => {
    let now = Promise.resolve()
    const stop = [onChanged('unread', () => void (now = now.then(read).catch(() => {}))), onChanged('story', () => void recount())]
    return () => stop.forEach((s) => s())
  }, [])
  const which = o && `${o.id} ${o.revision}`
  // whoever walks around hears of it, and answers once the game waits
  const waits = afoot && !over
  useEffect(() => { if (waits && which && which !== later) note('Your AI has a new version of your house. Esc to see it') }, [waits, which, later])
  if (!o || which === later || waits || (afoot && over !== 'menu')) return null
  const go = async () => {
    // what lies around is told from the front door, and the server has to have all of it before the door moves
    await flush()
    await stayPut(() => call('POST', `/api/drafts/${o.id}/home`, { revision: o.revision }))
    rehomed('/', o.home ? 'Here is what your AI made of it' : `You live in ${o.name} now`, afoot)
  }
  return (
    <Window name={o.home ? 'Your AI has a new version of your house' : `Your AI has built ${o.name}`} kind="asked" onClose={() => setLater(which!)}>
      <p>“{o.say}”</p>
      <ul>
        <li>{o.home ? 'Your house changes to it, and you start at your front door.' : 'It goes on your lot, and you start at its front door. The house you have now waits in the Editor.'}</li>
        <li>Your story, your money and your things stay as they are.</li>
        <li>How it was before is in the Editor, if you want it back.</li>
      </ul>
      {said}
      <div className="row">
        <button className="primary" disabled={busy} onClick={() => void run(go)}>{busy ? 'Putting it up…' : 'Walk around in it'}</button>
        <button disabled={busy} onClick={() => onLook(o.id)}>Look at it in the Editor</button>
        <button disabled={busy} onClick={() => void run(() => call('DELETE', '/api/offer').then(load))}>Not now</button>
      </div>
    </Window>
  )
}
