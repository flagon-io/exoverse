'use client'
import type { Agent } from '@/rules/base/answers'
import { Copy } from '@/ui/door/connect/Copy'
import { Paste, Steps } from '@/ui/door/connect/Steps'
import { ALL } from '@/ui/door/connect/words'
import { call, useServer } from '@/state/live'
import { useWork } from '@/ui/door/Parts'
import { Block, day, Rows, Soon } from './Frame'
import '@/app/connect.css'

/** What else may work on this player's homes: AIs they let in themselves. */
export function Apps() {
  const { run, busy, said } = useWork()
  const { data, error, load } = useServer<Agent[]>('/api/agents')
  const { data: at, error: lost } = useServer<{ address: string }>('/api/connect/address')
  return (
    <>
      <h1>Connected apps</h1>
      <Block title="Allowed in" say="These may build your homes for you, and nothing changes in the game before you say so. They never see where you live, your email or your password.">
        <Rows of={data} wrong={error} again={load} none="No app is connected.">
          {(a) => <>
            <span><b>{a.name}</b><small>{a.seen_at ? `Last here ${day(a.seen_at)}` : 'Never been here'} · {ALL.filter((m) => a.may.includes(m.id)).map((m) => m.name).join(', ')}</small></span>
            <button disabled={busy} aria-label={`Disconnect ${a.name}`} onClick={() => void run(() => call('DELETE', `/api/agents/${a.id}`).then(load))}>Disconnect</button>
          </>}
        </Rows>
        {said}
      </Block>
      <Block title="Connect an app" say="Paste this into an AI you use. It connects itself, this game opens, and you say what it may do. There is no key to copy.">
        {lost && !at ? <p role="alert" className="wrong">{lost}</p> : <>
          {at && <Paste address={at.address} />}
          <p className="or">Or do it yourself, with this address:</p>
          {at ? <Copy text={at.address} what="the address" /> : <div className="copy" aria-busy><code><Soon wide={30} /></code><button disabled>Copy</button></div>}
          <Steps address={at?.address ?? '…'} />
        </>}
      </Block>
    </>
  )
}
