import type { ReactNode } from 'react'
import Film from './Film'

/** How every page but the first one begins: a place, as wide as the window, and what the page is about. */
export default function Top({ film, moves = true, title, children }: { film: string; moves?: boolean; title: string; children: ReactNode }) {
  return (
    <section className="relative flex min-h-[78svh] flex-col justify-end overflow-hidden bg-ink">
      <Film name={film} first on={moves} className="absolute inset-0" />
      <div className="absolute inset-0 bg-linear-to-t from-ink via-ink/30 via-50% to-ink/20" />
      <div className="pad relative pt-40 pb-[calc(8*var(--vw))]">
        <h1 className="h-huge inked max-w-[9em]">{title}</h1>
        <div className="mt-6 max-w-[34em] text-[1.15em]">{children}</div>
      </div>
    </section>
  )
}
