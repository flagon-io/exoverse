/** What the Editor lets one type and choose. */
import { useState } from 'react'
import { feet, length } from '@/rules/home/building'

/** A length that is typed the way people write them. */
export function Length({ name, value, onSet, least = 0, most = 400 }: { name: string; value: number; onSet: (n: number) => void; least?: number; most?: number }) {
  const [text, setText] = useState<string | null>(null)
  const read = text === null ? value : length(text)
  const fine = read !== null && read >= least && read <= most
  const done = () => { if (text !== null && fine && Math.abs(read - value) > 0.002) onSet(read); setText(null) }
  return (
    <label>{name}
      <input type="text" inputMode="text" autoComplete="off" value={text ?? feet(value)} aria-invalid={!fine} onFocus={(e) => e.target.select()} onChange={(e) => setText(e.target.value)} onBlur={done}
        onKeyDown={(e) => { if (e.key === 'Enter') { done(); e.currentTarget.select() } else if (e.key === 'Escape') { e.stopPropagation(); setText(null) } }} />
    </label>
  )
}
/** Any color. It counts once somebody is done choosing, or there would be a hundred steps to undo. */
export function Colored({ name, value, onSet }: { name: string; value: string; onSet: (c: string) => void }) {
  const [c, setC] = useState<string | null>(null)
  return <input type="color" aria-label={name} value={c ?? value} onChange={(e) => setC(e.target.value)} onBlur={() => { if (c && c !== value) onSet(c); setC(null) }} />
}
