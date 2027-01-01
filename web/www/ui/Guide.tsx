import Link from 'next/link'
import { Fragment, type ReactNode } from 'react'
import { type Block, leads, PAGES } from '@/lib/docs'
import Copy from './Copy'
import Parts from './Parts'

const link = 'font-semibold underline underline-offset-4 hover:text-goo'
/** `code`, **bold**, *slanted* and [links](to), one inside the other. */
function Words({ children }: { children: string }): ReactNode {
  const m = /`([^`]+)`|\*\*(.+?)\*\*|\*([^*]+)\*|\[((?:`[^`]*`|[^\]])+)\]\(([^)]+)\)/.exec(children)
  if (!m) return children
  const [all, code, bold, slanted, name, to] = m
  const href = to && leads(to)
  return (
    <>
      {children.slice(0, m.index)}
      {code ? <code className="rounded-sm bg-ink px-1.5 py-0.5 font-mono text-[0.86em] text-pale [overflow-wrap:anywhere]">{code}</code>
        : bold ? <strong className="font-bold text-pale"><Words>{bold}</Words></strong>
          : slanted ? <em><Words>{slanted}</Words></em>
            : href.startsWith('/') && !href.endsWith('.json') ? <Link href={href} className={link}><Words>{name}</Words></Link> : <a href={href} className={link}><Words>{name}</Words></a>}
      <Words>{children.slice(m.index + all.length)}</Words>
    </>
  )
}
function Piece({ of: b }: { of: Block }) {
  switch (b.is) {
    case 'head': {
      const H = b.deep === 2 ? 'h2' : 'h3'
      return <H id={b.id} className={b.deep === 2 ? 'mt-10 scroll-mt-28 text-[clamp(28px,2.4*var(--vw),44px)]' : 'mt-4 scroll-mt-28 text-[clamp(22px,1.7*var(--vw),32px)]'}><a href={`#${b.id}`} className="hover:text-goo"><Words>{b.text}</Words></a></H>
    }
    case 'text': return <p><Words>{b.text}</Words></p>
    case 'code': return <Copy text={b.text} />
    case 'list': {
      const L = b.numbered ? 'ol' : 'ul'
      return <L className={`grid gap-2 pl-6 ${b.numbered ? 'list-decimal' : 'list-disc'}`}>{b.all.map((a, i) => <li key={i}><Words>{a}</Words></li>)}</L>
    }
    case 'table': return (
      <div tabIndex={0} role="group" className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-[0.94em]">
          {b.head.length > 0 && <thead><tr className="border-b-3 border-pale/30">{b.head.map((h, i) => <th key={i} className="py-2 pr-6 align-bottom font-bold text-pale"><Words>{h}</Words></th>)}</tr></thead>}
          <tbody>{b.rows.map((r, i) => <tr key={i} className="border-b-2 border-pale/15 align-top">{r.map((c, k) => <td key={k} className={`py-2.5 pr-6 ${k ? 'min-w-[11em]' : 'min-w-[9em] text-pale sm:min-w-[13.5em]'}`}>{c.split(/(?<=`), (?=`)/).map((part, j, all) => <Fragment key={j}><Words>{part}</Words>{j < all.length - 1 && ', '}</Fragment>)}</td>)}</tr>)}</tbody>
        </table>
      </div>
    )
  }
}
/** A page of the guide: all of them at the side, what is on this one below its name, and the text. */
export default function Guide({ slug, name, line, blocks }: { slug: string; name: string; line: string; blocks: Block[] }) {
  const parts = (blocks.filter((b) => b.is === 'head' && b.deep === 2) as Extract<Block, { is: 'head' }>[]).map(({ id, text }) => ({ id, text }))
  return (
    <section className="pad min-h-svh pt-32 pb-[calc(9*var(--vw))]">
      <div className="grid gap-x-[calc(4*var(--vw))] gap-y-10 lg:grid-cols-[15em_minmax(0,46em)]">
        <aside className="lg:sticky lg:top-28 lg:max-h-[calc(100svh-9rem)] lg:self-start lg:overflow-y-auto">
          <Link href="/docs" className="loud text-[24px] hover:text-goo">Docs</Link>
          <nav aria-label="Docs" className="mt-4 grid gap-2.5">
            {PAGES.map((p) => (
              <div key={p.slug}>
                <Link href={`/docs/${p.slug}`} aria-current={p.slug === slug ? 'page' : undefined} className="font-bold text-dim hover:text-goo aria-[current]:text-goo">{p.name}</Link>
                {p.slug === slug && <Parts parts={parts} />}
              </div>
            ))}
          </nav>
        </aside>
        <article className="min-w-0">
          <h1 className="text-[clamp(44px,5*var(--vw),96px)]">{name}</h1>
          <p className="mt-4 text-[1.1em]">{line}</p>
          <p className="mt-2 text-[0.94em] text-dim">For your AI: <a href={`/docs/${slug}.md`} className={link}>this page as text</a></p>
          <div className="mt-8 grid grid-cols-[minmax(0,1fr)] gap-5 text-dim [&_:is(h2,h3)]:text-pale">{blocks.map((b, i) => <Piece key={i} of={b} />)}</div>
        </article>
      </div>
    </section>
  )
}
