import { isGap, numbers, plain, type Sheet } from './format'

/** The same story without its pictures, for whoever would rather read it, or has it read out. */
export const Script = ({ leaves }: { leaves: Sheet[] }) => (
  <details className="comic-text">
    <summary><span>Read it as text</span><span>Hide the text</span></summary>
    {leaves.map((l, i) => !isGap(l) && l.cover?.before && <p key={i}><b>The story so far:</b> {l.cover.before}</p>)}
    <ol>
      {leaves.map((l, i) => (isGap(l) || !l.cover) && (
        <li key={i}>
          <h3>{`Pages ${numbers(leaves).first[i]} to ${numbers(leaves).first[i]! + (isGap(l) ? l.gap : 2) - 1}`}</h3>
          {isGap(l) ? <p>{l.say}</p> : l.panels.map((p) => <div key={p.on}><p><i>{p.seen}</i></p>{p.words.map((w, j) => <p key={j}>{w.who && <b>{w.who}: </b>}{w.who ? `“${plain(w.text)}”` : plain(w.text)}</p>)}</div>)}
        </li>
      ))}
    </ol>
  </details>
)
