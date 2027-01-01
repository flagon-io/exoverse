/** On the card of a lot that somebody lives on: tells the admins about the home there. Whose it is, nobody hears. */
import { useState } from 'react'
import { call } from '@/state/live'
import { useWork } from '@/ui/door/Parts'

export function Report({ at }: { at: { lat: number; lon: number } }) {
  const { run, busy, said } = useWork()
  const [open, setOpen] = useState(false)
  const [sent, setSent] = useState(false)
  const [why, setWhy] = useState('')
  if (sent) return <p role="status">The admins will look at it.</p>
  if (!open) return <button onClick={() => setOpen(true)}>Report this home</button>
  return (
    <form className="unclaimed report" onSubmit={(e) => { e.preventDefault(); void run(async () => { await call('POST', '/api/reports', { at, why }); setSent(true) }) }}>
      <label>What is wrong with it?<input type="text" maxLength={200} required autoFocus value={why} onChange={(e) => setWhy(e.target.value)} /></label>
      <div className="row"><button className="primary" disabled={busy || !why.trim()}>Report it</button><button type="button" disabled={busy} onClick={() => setOpen(false)}>Never mind</button></div>
      {said}
    </form>
  )
}
