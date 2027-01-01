'use client'

import { type CSSProperties, useState } from 'react'
import { Page, picture, plain } from '@exoverse/comic'
import { AGES } from '@/lib/comics/ages'

/**
 * The ages, one at a time, moved by its buttons and by nothing else. told: what each of them is called and how long ago it was, which the page
 * knows, since only the server reads all of the lore.
 */
export default function Ages({ told }: { told: { name: string; when: string }[] }) {
  const [at, setAt] = useState(0)
  const go = (to: number) => setAt(Math.min(AGES.length - 1, Math.max(0, to)))
  const [here, { name, when }, back, next] = [AGES[at]!, told[at]!, told[at - 1], told[at + 1]]
  return (
    <div
      role="group" aria-label="The thirteen ages" className="comic" style={{ '--comic-shape': 16 / 9 } as CSSProperties}
      // the comic above listens to the same keys
      onKeyDown={(e) => { if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft')) return; e.stopPropagation(); go(at + (e.key === 'ArrowRight' ? 1 : -1)) }}
    >
      <ol className="ages">
        {told.map((t, i) => <li key={t.name}><button type="button" aria-current={i === at ? 'step' : undefined} aria-label={`${t.name}, ${t.when}`} title={t.name} onClick={() => go(i)}>{i + 1}</button></li>)}
      </ol>
      <div className="comic-issue ages-page"><Page key={at} poster leaf={here.leaf} pics={here.pics} /></div>
      <div className="comic-keys">
        <button type="button" onClick={() => go(at - 1)} disabled={!back} aria-label={back ? `Before: ${back.name}` : 'Before'}>←<span className="ages-name">{back?.name}</span></button>
        <button type="button" onClick={() => go(at + 1)} disabled={!next} data-go={next ? true : undefined} aria-label={next ? `After: ${next.name}` : 'After'}><span className="ages-name">{next?.name ?? 'Today'}</span>→</button>
      </div>
      <div className="ages-say" aria-live="polite">
        <h3 className="loud">{name}</h3>
        <p className="ages-when">{when}</p>
        <p>{here.say}</p>
      </div>
      {/* the next picture, so that it is there when somebody asks for it */}
      {at > 0 && next && <img hidden src={picture(AGES[at + 1]!.pics ?? '/film/', AGES[at + 1]!.leaf.panels[0]!.pic!)} alt="" />}
    </div>
  )
}
/** All of them, for whoever would rather read. */
export const AgesText = ({ told }: { told: { name: string; when: string }[] }) => (
  <details className="comic-text">
    <summary><span>Read all thirteen as text</span><span>Hide the text</span></summary>
    <ol>
      {AGES.map(({ id, say, leaf }, i) => (
        <li key={id}>
          <h3>{told[i]!.name}, {told[i]!.when}</h3>
          <p>{say}</p>
          <div><p><i>{leaf.panels[0]!.seen}</i></p>{leaf.panels[0]!.words.map((w) => <p key={w.text}>{w.who && <b>{w.who}: </b>}{w.who ? `“${plain(w.text)}”` : plain(w.text)}</p>)}</div>
        </li>
      ))}
    </ol>
  </details>
)
