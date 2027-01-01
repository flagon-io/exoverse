/** A line that somebody says or that stands somewhere, in script wherever one doesn't understand it. */
import { Fragment } from 'react'
import { CELL, pieces, script, TALL } from '@/rules/base/tongues'
import { Said } from '@/ui/hud/Said'

const Odd = ({ text }: { text: string }) => (
  <span className="odd" role="img" aria-label="in a language you don’t know">
    {text.split(/\s+/).filter(Boolean).map((word, i) => { const { d, wide } = script(word); return <Fragment key={i}>{i > 0 && ' '}<svg viewBox={`0 0 ${wide} ${TALL}`} style={{ width: `${(wide / CELL) * 0.52}em` }} aria-hidden><path d={d} /></svg></Fragment> })}
  </span>
)
/** plain: it names no keys, so what looks like one is only a word. */
export function Heard({ children: text, plain }: { children: string; plain?: boolean }) {
  return pieces(text).map((p, i) => (p.odd ? <Odd key={i} text={p.text} /> : plain ? <Fragment key={i}>{p.text}</Fragment> : <Said key={i}>{p.text}</Said>))
}
