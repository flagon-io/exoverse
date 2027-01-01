/** Things one really owns or thinks of buying, at their real size. */
import { useMemo, useState } from 'react'
import { CATALOGUE, type Model, nameOf } from '@/rules/home/layout'
import { feet } from '@/rules/home/plan'
import { type Product, readProduct } from '@/rules/things/product'
import { useStored } from '@/engine/base/hooks'

const KINDS = [...new Map(CATALOGUE.map((m) => [m.kind, nameOf(m.kind)])).entries()].sort((a, b) => a[1].localeCompare(b[1]))
export const modelOf = (p: Product): Model => ({ kind: p.kind, name: p.name, group: 'Mine', size: [p.w, p.d, p.h], own: true, ...(p.kind === 'screen' && { up: 3.4 }) })
const inches = (n: number) => Math.round(n * 120) / 10

/** add: what to do with one of them, such as putting it down. */
export function MyThings({ add }: { add: (m: Model) => void }) {
  const [mine, setMine] = useStored<Product[]>('house:things', [])
  const [text, setText] = useState('')
  const [fix, setFix] = useState<Partial<Record<'w' | 'd' | 'h', string>> & { name?: string; kind?: string }>({})
  const read = useMemo(() => (text.trim() ? readProduct(text) : null), [text])
  const kind = fix.kind ?? read?.kind ?? 'table'
  const size = (k: 'w' | 'd' | 'h') => fix[k] ?? (read?.[k] ? String(inches(read[k])) : '')
  const [w, d, h] = (['w', 'd', 'h'] as const).map((k) => parseFloat(size(k)) / 12)
  const whole = [w, d, h].every((n) => n >= 0.04 && n <= 40)
  const keep = () => {
    if (!read || !whole) return
    const p: Product = { name: (fix.name ?? read.name).trim() || nameOf(kind), kind, w, d, h, ...(read.link && { link: read.link }) }
    setMine([p, ...mine.filter((o) => o.name !== p.name)].slice(0, 200))
    setText('')
    setFix({})
    add(modelOf(p))
  }
  return (
    <section className="mine">
      <h2>Something real</h2>
      <textarea rows={3} aria-label="Link or details of a product" placeholder="Paste an Amazon link and its “Product Dimensions” line, or any text with a size in it" value={text} onChange={(e) => (setText(e.target.value), setFix({}))} />
      {read && (
        <div className="piece">
          <input type="text" aria-label="Name" maxLength={70} value={fix.name ?? read.name} onChange={(e) => setFix({ ...fix, name: e.target.value })} />
          <label>
            Looks like
            <select value={kind} onChange={(e) => setFix({ ...fix, kind: e.target.value })}>{KINDS.map(([k, name]) => <option key={k} value={k}>{name}</option>)}</select>
          </label>
          <div className="sizes">
            {([['w', 'Width'], ['d', 'Depth'], ['h', 'Height']] as const).map(([k, name]) => <label key={k}>{name}, in<input type="number" min={0.5} max={480} step={0.1} value={size(k)} onChange={(e) => setFix({ ...fix, [k]: e.target.value })} /></label>)}
          </div>
          {whole ? <p>{feet(w)} wide, {feet(d)} deep, {feet(h)} high.</p> : <p>{read.w ? 'Check the numbers.' : 'A link alone doesn’t say how big it is. Copy the dimensions from its page as well, or type them in.'}</p>}
          <button className="primary" disabled={!whole} onClick={keep}>Put it down</button>
        </div>
      )}
      {mine.map((p) => (
        <div className="own" key={p.name}>
          <button onClick={() => add(modelOf(p))}>{p.name}<small>{inches(p.w)} × {inches(p.d)} × {inches(p.h)} in</small></button>
          {p.link && <a href={p.link} target="_blank" rel="noreferrer noopener">Page</a>}
          <button aria-label={`Forget ${p.name}`} onClick={() => setMine(mine.filter((o) => o !== p))}>×</button>
        </div>
      ))}
    </section>
  )
}
