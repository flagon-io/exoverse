'use client'
import { useState } from 'react'
import type { Session } from '@/rules/base/answers'
import { call, useServer } from '@/state/live'
import { Code, type Codes, useWork } from '@/ui/door/Parts'
import { Block, day, Rows } from './Frame'

/** Where one is signed in, and the quick way onto a phone. */
export function Devices() {
  const list = useWork()
  const { run, busy, said } = useWork()
  const [codes, setCodes] = useState<Codes | null>(null)
  const { data, error, load } = useServer<(Session & { me: boolean })[]>('/api/sessions')
  return (
    <>
      <h1>Devices</h1>
      <Block title="Add your phone" say="Scan a code with it, and it is signed in as you.">
        <button disabled={busy} onClick={() => void run(async () => setCodes(await call('POST', '/api/pairings', { friend: false })))}>{codes ? 'Show a new code' : 'Show a code'}</button>
        {said}
        {codes && <Code key={codes.links[0]?.url} codes={codes} />}
      </Block>
      <Block title="Signed in" say="Sign out whatever you don’t know, and change your password after.">
        <Rows of={data} wrong={error} again={load} none="Nowhere.">
          {(s) => <>
            <span><b>{s.name}</b><small>{s.me ? 'This one' : `Last seen ${day(s.seen_at)}`}</small></span>
            {!s.me && <button disabled={list.busy} aria-label={`Sign out ${s.name}`} onClick={() => void list.run(() => call('DELETE', `/api/sessions/${s.id}`).then(load))}>Sign out</button>}
          </>}
        </Rows>
        {list.said}
      </Block>
    </>
  )
}
