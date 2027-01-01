'use client'
import type { ReactNode } from 'react'

/** A word that is on its way. It takes its place right away, as wide as it is likely to be. */
export const Soon = ({ wide = 12, children }: { wide?: number; children?: ReactNode }) =>
  children ? <>{children}</> : <span className="soon" style={{ width: `${wide}ch` }}><span className="sr">Loading</span></span>

export const Block = ({ title, say, children }: { title: string; say?: ReactNode; children?: ReactNode }) => (
  <section>
    <h2>{title}</h2>
    {say && <p>{say}</p>}
    {children}
  </section>
)
/** A list from the server, with rows of the same height until it is here. */
export function Rows<T extends { id: string }>({ of, wrong, again, none, children }: { of: T[] | undefined; wrong?: string; again: () => unknown; none: string; children: (t: T) => ReactNode }) {
  if (!of && wrong) return <div className="none" role="alert"><p>{wrong}</p><button onClick={() => void again()}>Try again</button></div>
  if (of && !of.length) return <div className="none"><p>{none}</p></div>
  return <ul aria-busy={!of}>{of ? of.map((t) => <li key={t.id}>{children(t)}</li>) : <li><span><b><Soon wide={14} /></b><small><Soon wide={20} /></small></span></li>}</ul>
}
export const day = (at: number) => new Date(at).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })
