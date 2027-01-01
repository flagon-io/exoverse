'use client'
import { useState } from 'react'
import { download, whole } from '@/engine/base/download'
import { leaveForGood, sure, useMe } from '@/state/me'
import { useWork } from '@/ui/door/Parts'
import { Block } from './Frame'

/** Everything there is about somebody, in one file. */
export function YourData() {
  const me = useMe()
  const { run, busy, said } = useWork()
  const [done, setDone] = useState(false)
  return (
    <Block title="Your data" say="Everything this world keeps about you, in one file: your homes, story, belongings, friends, and what you wrote. No passwords in it. It says where your home stands, so think before you send it to anybody.">
      <button disabled={busy || !me} onClick={() => { setDone(false); void run(async () => { download(await whole('/api/me/data'), `exoverse-${me!.name}.json`); setDone(true) }) }}>{busy ? 'Getting it…' : 'Download'}</button>
      {said}
      {done && <p role="status">Done. It is with your downloads.</p>}
    </Block>
  )
}

/** The way out for good. What goes and what stays is said before anything is typed. */
export function DeleteAccount() {
  const me = useMe()
  const { run, busy, said } = useWork()
  const [ask, setAsk] = useState(false)
  // whoever came by a link has no password to say, and no way back in
  const none = !!me && sure() && !me.email
  if (me?.host) return <Block title="Delete account" say="You run this world, so your account stays." />
  return (
    <Block title="Delete account" say="Your homes and land, your story and money, your bases, friends and messages. All of it goes.">
      {ask ? (
        <form onSubmit={(e) => {
          e.preventDefault()
          const word = String(new FormData(e.currentTarget).get('word'))
          void run(() => leaveForGood(word))
        }}>
          <ul className="terms">
            <li>{none ? 'It happens right away. You have no password, so there is no way back.' : 'You have seven days. Sign in before they are over, and everything stays.'}</li>
            <li>Every browser and app is signed out now.</li>
            <li>If others live in your home, it goes to whoever has lived there longest.</li>
            <li>What stays: the admins’ notes on what they did, and reports they haven’t read yet.</li>
          </ul>
          {none
            ? <label>Type your username, {me.name}<input type="text" name="word" required autoFocus autoComplete="off" autoCapitalize="none" spellCheck={false} /></label>
            : <label>Your password<input type="password" name="word" required autoFocus autoComplete="current-password" /></label>}
          <div className="row"><button className="danger" disabled={busy}>Delete my account</button><button type="button" disabled={busy} onClick={() => setAsk(false)}>Never mind</button></div>
          {said}
        </form>
      ) : <button disabled={!me || !sure()} onClick={() => setAsk(true)}>Delete account…</button>}
    </Block>
  )
}
