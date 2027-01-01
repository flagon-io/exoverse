/** What the pages about the account are made of. */
import { type ReactNode, useState } from 'react'

/** Runs something and keeps what went wrong next to where it was asked for. */
export function useWork() {
  const [wrong, setWrong] = useState('')
  const [busy, setBusy] = useState(false)
  const run = async (work: () => Promise<unknown>) => {
    setWrong('')
    setBusy(true)
    await work().catch((e: Error) => setWrong(e.message))
    setBusy(false)
  }
  return { run, busy, said: wrong && <p role="alert" className="wrong">{wrong}</p> }
}
export const Part = ({ title, children }: { title: string; children: ReactNode }) => (
  <section>
    <h2>{title}</h2>
    {children}
  </section>
)
export type Codes = { links: { url: string; svg: string }[]; minutes: number }
/** A link as a code to scan, with the other addresses this computer may have. */
export function Code({ codes }: { codes: Codes }) {
  const [which, setWhich] = useState(0)
  const link = codes.links[which]
  if (!link) return <p>This computer has no address on a network that others could reach.</p>
  return (
    <>
      <p>Works once, for {codes.minutes > 60 ? `${codes.minutes / 60} hours` : `${codes.minutes} minutes`}.</p>
      {/* drawn by our own server from the link next to it */}
      <div className="qr" role="img" aria-label="Code to scan" dangerouslySetInnerHTML={{ __html: link.svg }} />
      <p><code>{link.url}</code></p>
      {codes.links.length > 1 && (
        <>
          <p>If it doesn’t open, try another address of this computer:</p>
          <div className="row">{codes.links.map((l, i) => <button key={l.url} aria-pressed={i === which} onClick={() => setWhich(i)}>{new URL(l.url).hostname}</button>)}</div>
        </>
      )}
    </>
  )
}
