import { Copy } from './Copy'
import { APPS, paste } from './words'

/** The quick way: one thing to paste, and the AI does the rest. */
export const Paste = ({ address }: { address: string }) => <Copy text={paste(address)} what="this for your AI" />
/** One app is open at a time, which the browser looks after by itself. */
export const Steps = ({ address }: { address: string }) => (
  <div className="howto">
    {APPS.map((a, i) => (
      <details key={a.id} name="app" open={i === 0}>
        <summary>{a.name}</summary>
        <ol>
          {a.steps.map((s, n) => <li key={s}>{s}{n === 0 && a.copy && <Copy text={a.copy.replaceAll('{address}', address)} what={`this for ${a.name}`} />}</li>)}
        </ol>
        {a.note && <p>{a.note}</p>}
      </details>
    ))}
  </div>
)
