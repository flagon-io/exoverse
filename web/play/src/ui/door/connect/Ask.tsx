'use client'
/**
 * /oauth/authorize: an app has sent somebody here, and wants to come in. The server only lets those see it who are signed in, looks at what
 * the app wrote into the address, and is the one that makes the answer. Nothing from the address is shown that it hasn't looked at.
 */
import { useEffect, useState } from 'react'
import { call } from '@/state/live'
import { type Asked, Question } from './Question'

export function Ask() {
  const [q, setQ] = useState<Asked>()
  const [wrong, setWrong] = useState('')
  const [say, setSay] = useState('')
  const [busy, setBusy] = useState(false)
  const [gone, setGone] = useState<{ to: string; allowed: boolean }>()
  useEffect(() => {
    call<Asked>('GET', `/api/connect${location.search}`).then((a) => (setQ(a), setWrong(a.wrong ?? '')), (e: Error) => setWrong(e.message))
  }, [])

  const answer = (allow: boolean, may: string[] = []) => {
    setBusy(true)
    setSay('')
    call<{ to: string }>('POST', '/api/connect', { query: location.search.slice(1), allow, may }).then(({ to }) => {
      setGone({ to, allowed: allow })
      location.assign(to)
    }, (e: Error) => (setSay(e.message), setBusy(false)))
  }
  if (gone)
    return (
      <>
        <h1 role="status">{gone.allowed ? 'It may come in' : 'It stays out'}</h1>
        <p>{gone.allowed ? `${q?.app} goes on by itself now. You can close this page, and end it any time in the settings.` : `Nothing was allowed. ${q?.app} knows.`}</p>
        <p className="aside"><a href={gone.to}>Nothing happened? Go back to {q?.app}</a></p>
      </>
    )
  if (wrong)
    return (
      <>
        <h1 role="alert">That didn’t work</h1>
        <p>{wrong.replace(/[.]?$/, '.')}</p>
        <p>Nothing was allowed.</p>
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
        <p className="aside">{q?.back ? <a href={q.back}>Back to {q.app}</a> : <a href="/">On to the game</a>}</p>
      </>
    )
  return (
    <form className="question" aria-busy={!q || busy} onSubmit={(e) => (e.preventDefault(), answer(true, new FormData(e.currentTarget).getAll('may') as string[]))}>
      {/* the address stays as it is, and the server leads back to it from the door */}
      <Question q={q} other={<button type="button" className="link" disabled={!q || busy} onClick={() => void call('POST', '/api/signout').then(() => location.reload(), (e: Error) => setSay(e.message))}>Not you?</button>}>
        {say && <p role="alert" className="refused">{say}</p>}
        <div className="answers">
          <button type="submit" className="primary" disabled={!q || busy}>Allow</button>
          <button type="button" disabled={!q || busy} onClick={() => answer(false)}>Not now</button>
        </div>
      </Question>
    </form>
  )
}
