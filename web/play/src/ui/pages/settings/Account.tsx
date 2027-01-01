'use client'
import { useState } from 'react'
import { call } from '@/state/live'
import { askAgain, signOut, sure, useMe } from '@/state/me'
import { useWork } from '@/ui/door/Parts'
import { Block, Soon } from './Frame'
import { DeleteAccount, YourData } from './Leaving'

/** Who one is here, and where letters go. */
export function Account() {
  const me = useMe()
  const { run, busy, said } = useWork()
  const out = useWork()
  const [done, setDone] = useState('')
  const none = !!me && sure() && !me.email
  return (
    <>
      <h1>Account</h1>
      <Block title="Email" say={none ? 'You have no password yet. Choose one, or you lose everything here with this browser.' : 'You sign in with it, and it is where a new password goes. No other player sees it.'}>
        <dl><div><dt>Username</dt><dd><Soon wide={9}>{me?.name}</Soon></dd></div><div><dt>Email</dt><dd>{none ? 'None' : <Soon wide={22}>{me?.email}</Soon>}{me?.email && !me.confirmed && <> <button type="button" className="plain" disabled={busy} onClick={() => void run(async () => (await call('POST', '/api/me/confirm'), setDone('A letter is on its way.')))}>Confirm it</button></>}</dd></div></dl>
        <form onSubmit={(e) => {
          e.preventDefault()
          const form = e.currentTarget
          const f = Object.fromEntries(new FormData(form)) as Record<string, string>
          setDone('')
          void run(async () => {
            await call('PUT', '/api/me/login', f)
            form.reset()
            await askAgain()
            setDone('Saved. Open the letter we sent to confirm it.')
          })
        }}>
          <label>{none ? 'Email' : 'New email'}<input type="email" name="email" required autoComplete="email" /></label>
          {none ? <label>Password<input type="password" name="password" required minLength={10} autoComplete="new-password" /></label> : <label>Your password<input type="password" name="current" required autoComplete="current-password" /></label>}
          <button disabled={busy}>{none ? 'Save' : 'Change email'}</button>
        </form>
        {said}
        {done && <p role="status">{done}</p>}
      </Block>
      <Block title="Sign out" say="Only in this browser. Your game waits where you left it.">
        <button disabled={out.busy} onClick={() => void out.run(signOut)}>Sign out</button>
        {out.said}
      </Block>
      <YourData />
      <DeleteAccount />
    </>
  )
}
