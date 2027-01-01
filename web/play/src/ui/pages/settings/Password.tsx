'use client'
import { useState } from 'react'
import { call } from '@/state/live'
import { sure, useMe } from '@/state/me'
import { useWork } from '@/ui/door/Parts'
import { Block } from './Frame'

export function Password({ onAccount }: { onAccount: () => void }) {
  const me = useMe()
  const { run, busy, said } = useWork()
  const [done, setDone] = useState(false)
  const [sent, setSent] = useState(false)
  return (
    <>
      <h1>Password</h1>
      {me && sure() && !me.email ? <Block title="None yet" say={<>You came in by a link. <button type="button" className="plain" onClick={onAccount}>Give your account an email and a password</button>, and you can sign in anywhere.</>} /> : (
        <Block title="Change password" say="At least 10 characters. A few words in a row are easier to remember than signs.">
          <form onSubmit={(e) => {
            e.preventDefault()
            const form = e.currentTarget
            setDone(false)
            void run(async () => {
              await call('PUT', '/api/me/login', Object.fromEntries(new FormData(form)))
              form.reset()
              setDone(true)
            })
          }}>
            <label>Your password now<input type="password" name="current" required autoComplete="current-password" /></label>
            <label>New password<input type="password" name="password" required minLength={10} autoComplete="new-password" /></label>
            <button disabled={busy}>Change password</button>
          </form>
          {said}
          {done && <p role="status">Saved.</p>}
          {sent ? <p role="status">Look at your mail: a link is on its way to {me?.email}. It works for an hour.</p>
            : <p><button type="button" className="plain" disabled={busy || !me?.email} onClick={() => void run(() => call('POST', '/api/password/forgot', { email: me!.email }).then(() => setSent(true)))}>Forgot it? Send me a link</button></p>}
        </Block>
      )}
    </>
  )
}
