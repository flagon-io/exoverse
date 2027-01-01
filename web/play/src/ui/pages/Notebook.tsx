'use client'
/** The notebook: what everybody has noticed, on paper, and the string between two pages that belong together. The rules are in rules/story/notebook.ts. */
import { type CSSProperties, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { IDEAS, nearly, pages, remark } from '@/rules/story/notebook'
import { wants } from '@/rules/story/story'
import { deed, did, useStory } from '@/state/story'
import { Nothing } from '@/ui/Nothing'

/** After how long, or how many tries, two pages begin to look at each other. */
const [LONG, OFTEN] = [90_000, 3]
type Line = { id: string; x1: number; y1: number; x2: number; y2: number }

export function Notebook() {
  const s = useStory()
  // what is still open comes first, and below it the pairs side by side, so that no string runs across the writing. It stays that way while one looks
  const [paired] = useState(() => IDEAS.filter((i) => s.ideas.includes(i.id)).flatMap((i) => i.of as readonly string[]))
  const all = pages(s).toSorted((a, b) => paired.indexOf(a.id) - paired.indexOf(b.id))
  const [held, setHeld] = useState<string | null>(null)
  const [said, setSaid] = useState<{ name?: string; say: string } | null>(null)
  const [tries, setTries] = useState(0)
  const [slow, setSlow] = useState(false)
  const [lines, setLines] = useState<Line[]>([])
  const wall = useRef<HTMLUListElement>(null)
  useEffect(() => { did('notebook') }, [])
  useEffect(() => {
    setSlow(false)
    const t = setTimeout(() => setSlow(true), LONG)
    return () => clearTimeout(t)
  }, [s.ideas.length])
  // the string goes from pin to pin, wherever the pages have ended up
  useLayoutEffect(() => {
    const el = wall.current
    if (!el) return
    const measure = () => {
      const pin = (id: string) => { const p = el.querySelector<HTMLElement>(`[data-id="${id}"]`); return p && [p.offsetLeft + p.offsetWidth / 2, p.offsetTop + 9] }
      setLines(IDEAS.filter((i) => s.ideas.includes(i.id)).flatMap((i) => { const [a, b] = i.of.map(pin); return a && b ? [{ id: i.id, x1: a[0], y1: a[1], x2: b[0], y2: b[1] }] : [] }))
    }
    measure()
    const watch = new ResizeObserver(measure)
    watch.observe(el)
    return () => watch.disconnect()
  }, [s.ideas, all.length])
  const glow = slow || tries >= OFTEN ? nearly(s, (what) => wants(s, what)) : null

  function pick(id: string) {
    if (!held || held === id) return setHeld(held ? null : id)
    setHeld(null)
    const idea = IDEAS.find((i) => i.of.includes(held) && i.of.includes(id))
    if (idea && s.ideas.includes(idea.id)) return setSaid(idea)
    if (idea && deed({ do: 'pin', a: held, b: id })) return setTries(0), setSaid(idea)
    setTries(tries + 1)
    setSaid({ say: remark(held, id) })
  }
  if (!all.length) return <Nothing of="story" color="#ffd16b" name="Only a shopping list" say="Nothing else in it yet. Talk to people. They notice things." />
  const had = IDEAS.filter((i) => s.ideas.includes(i.id))
  return (
    <div className="pinboard">
      <ul ref={wall}>
        {all.map((p, i) => {
          const done = had.some((d) => d.of.includes(p.id))
          return (
            <li key={p.id} data-id={p.id} className={[done && 'tied', glow?.of.includes(p.id) && 'glow'].filter(Boolean).join(' ') || undefined} style={{ '--lean': `${((i * 37) % 5) * 0.7 - 1.4}deg`, gridColumnStart: p.id === paired[0] ? 1 : undefined } as CSSProperties}>
              <button aria-pressed={held === p.id} onClick={() => pick(p.id)}>
                <b>{p.who}</b>
                <span>{p.says}.</span>
                <em>{p.who === 'You' ? 'You think' : `${p.who} thinks`}: {p.thinks[0].toLowerCase() + p.thinks.slice(1)}</em>
              </button>
            </li>
          )
        })}
        <li aria-hidden className="string"><svg>{lines.map((l) => <path key={l.id} d={`M${l.x1} ${l.y1}Q${(l.x1 + l.x2) / 2} ${(l.y1 + l.y2) / 2 + 26} ${l.x2} ${l.y2}`} />)}</svg></li>
      </ul>
      <footer>
        <div className="said" aria-live="polite">
          {said?.name && <h2>{said.name}</h2>}
          <p>{said ? `${said.say}.` : held ? 'And now the one that goes with it.' : had.length < IDEAS.length ? 'Pin two pages together that are about the same thing.' : 'That is all of it, for now.'}</p>
        </div>
        {had.length > 0 && <ol aria-label="What you have worked out">{had.map((i) => <li key={i.id}><button aria-pressed={said === i} onClick={() => setSaid(i)}>{i.name}</button></li>)}</ol>}
      </footer>
    </div>
  )
}
