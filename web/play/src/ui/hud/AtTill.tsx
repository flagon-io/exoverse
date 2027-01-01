/** The list on the counter of a shop, beside the game: see till.ts. */
import { type CSSProperties, useRef } from 'react'
import { EAST } from '@/rules/base/pad'
import { Cap } from './Said'
import { Photo, usePictures } from '@/ui/pages/Shopkeep'
import { usePurse } from '@/state/purse'
import { useStory } from '@/state/story'
import { buy, choose, closeTill, count, useTill } from '@/state/till'

const dollars = (n: number) => `$${n.toLocaleString('en-US')}`
export function TillView() {
  const { open, at, many, says, sold } = useTill()
  const { cash } = usePurse()
  // what one has decides what there is
  useStory()
  const rows = open?.rows() ?? []
  const picture = usePictures(rows.flatMap((r) => r.shot ?? []))
  const was = useRef(-1)
  if (!open) return null
  const row = rows[Math.min(at, rows.length - 1)]
  if (!row) return null
  const n = Math.min(many, Math.max(1, row.most))
  return (
    <section className="till" role="dialog" aria-label={open.name} style={{ '--band': open.band, '--ink-on': open.ink } as CSSProperties}>
      <h2>{open.name}</h2>
      <blockquote key={`${says} ${sold}`} aria-live="polite">{says}</blockquote>
      <ul>
        {rows.map((r, i) => (
          <li key={r.key} data-mark={r.mark || undefined}>
            <button
              aria-pressed={r === row} data-no={r.no ? '' : undefined}
              // the first press picks, and one more buys, whether it is a mouse, a thumb or a controller
              onPointerDown={() => (was.current = at)}
              onFocus={(e) => e.currentTarget.matches(':focus-visible') && choose(i)}
              onClick={(e) => { const before = e.detail ? was.current : at; was.current = -1; if (before === i) buy(); else choose(i) }}
            >
              <Photo src={r.shot && picture(r.shot)} />
              <span>{r.mark && <em>{r.mark}</em>}{r.name}</span>
              <b>{r.price}</b>
            </button>
          </li>
        ))}
      </ul>
      <div className="about">
        <p>{row.say}</p>
        {row.no && <p className="no">{row.no}</p>}
        <div>
          {row.most > 1 && <span className="many" role="group" aria-label="How many"><button aria-label="One less" onClick={() => count(-1)}>−</button><b>{n}</b><button aria-label="One more" onClick={() => count(1)}>+</button></span>}
          <button className="primary" disabled={!!row.no} onClick={buy}>{!row.each ? 'Swap it' : n > 1 ? `Buy ${n} for ${dollars(row.each * n)}` : 'Buy it'}</button>
          {row.look && <button onClick={row.look}>Look closer</button>}
        </div>
      </div>
      <footer><span>You have <b>{dollars(cash)}</b></span><button onClick={() => closeTill()}><Cap of="KeyQ" button={EAST} /> Leave</button></footer>
    </section>
  )
}
