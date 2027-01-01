'use client'
/** The mailbox of a universe that is still being built: one writes something down, and the server keeps it for the host. Nobody else ever reads it. */
import { type FormEvent, useEffect, useState } from 'react'
import { IDEA, ideaOf, PURPOSES, type WorksId, worksAt } from '@/rules/universes/works'
import { note, resume, setHud } from '@/state/game'
import { call } from '@/state/live'
import { useMe } from '@/state/me'

let at: WorksId = 'yours'
/** Opens the one that stands there. */
export function ideaBox(place: WorksId) {
  at = place
  setHud({ over: 'ideas' })
}
type Posted = { id: number; place: string; who: string; idea: string; at: number }
/** What is in all of them, for the host. */
function Inside() {
  const [all, setAll] = useState<Posted[] | null>(null)
  const [wrong, setWrong] = useState('')
  useEffect(() => { call<Posted[]>('GET', '/api/ideas').then(setAll, (e: Error) => setWrong(e.message)) }, [])
  return (
    <div className="panel">
      <h2>What is in it</h2>
      <p>Only you can see this, as the host. It is from all of the mailboxes.</p>
      {wrong && <p role="alert">{wrong}</p>}
      {all?.length === 0 && <p>Nothing yet. A spider, maybe.</p>}
      <ul>{all?.map((i) => <li key={i.id}><b>{i.who}</b>, {worksAt(i.place)?.name ?? i.place}, {new Date(i.at).toLocaleDateString('en-US')}: {i.idea}</li>)}</ul>
    </div>
  )
}
export function IdeaPage() {
  const me = useMe()
  const place = worksAt(at)!
  const [text, setText] = useState('')
  const [wrong, setWrong] = useState('')
  const [busy, setBusy] = useState(false)
  const left = IDEA.most - [...text.trim()].length
  const post = (e: FormEvent) => {
    e.preventDefault()
    const idea = ideaOf(text)
    if ('wrong' in idea) return setWrong(idea.wrong)
    setBusy(true)
    call('POST', '/api/ideas', { place: at, idea: idea.text }).then(() => {
      setText('')
      resume()
      note('It falls for a long time, and lands on paper', 'space')
    }, (e: Error) => setWrong(e.message)).finally(() => setBusy(false))
  }
  return (
    <div className="lots">
      <form className="panel" onSubmit={post}>
        <h2>{place.name}</h2>
        <p>{PURPOSES[place.is]}. {place.is === 'open' ? 'What should be here?' : 'What should it have in it?'}</p>
        <textarea aria-label="Your idea" rows={6} value={text} onChange={(e) => { setText(e.target.value); setWrong('') }} />
        <p>{left < 0 ? `${-left} letters too many` : `${left} letters left`}. Only the host of this world reads it, along with your username.</p>
        {wrong && <p role="alert">{wrong}</p>}
        <button className="primary" disabled={busy || !text.trim() || left < 0}>Drop it in</button>
      </form>
      {me?.host && <Inside />}
    </div>
  )
}
