import type { ReactNode } from 'react'
import { ALL, MAY, NEVER } from './words'

/** What an app asks for. from: where its page is, if it has one. to: where the answer goes. */
export type Asked = { as: string; app: string; from: string; to: { kind: 'here' | 'site' | 'app'; host: string }; may: string[]; wrong?: string; back?: string }

const Soon = ({ wide }: { wide: number }) => <span className="soon" style={{ width: `${wide}ch` }}><span className="sr">Loading</span></span>

/** The question whether an app may come in. Without q it stands there as it will be, and waits for the names. */
export function Question({ q, other, children }: { q?: Asked; other?: ReactNode; children: ReactNode }) {
  const app = q ? q.app : <Soon wide={9} />
  return (
    <>
      <h1><span>Let {app} in?</span></h1>
      <p>It builds for <b>{q ? q.as : <Soon wide={6} />}</b>. {other}</p>
      <fieldset>
        <legend>It may</legend>
        {(q ? ALL.filter((m) => q.may.includes(m.id)) : MAY).map((m, i) => (
          <label key={m.id}>
            <span><b>{m.name}</b><small>{m.text}</small></span>
            {i === 0 ? <em>Always</em> : <input type="checkbox" name="may" value={m.id} defaultChecked={!m.admins} />}
          </label>
        ))}
      </fieldset>
      <div className="never">
        <h2>It can never</h2>
        <ul>{NEVER.map((n) => <li key={n}>{n}</li>)}</ul>
      </div>
      <footer>
        <p className="goes">
          {!q ? <Soon wide={30} /> : q.to.kind === 'site' ? <>You go back to <b>{q.to.host}</b> afterwards.</> : <>You go back to an app on this computer (<b>{q.to.host}</b>). Only say yes if you just started this there.</>}
          {q && <> {q.from ? <>Who it is, says <b>{q.from}</b>.</> : <>Nobody checked that it is {q.app}.</>}</>}
        </p>
        {children}
      </footer>
    </>
  )
}
