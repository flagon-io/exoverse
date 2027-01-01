import Link from 'next/link'
import type { ReactNode } from 'react'
import { COMPANY, settings, SOURCE } from '@/lib/site'

/** The day on which any of these pages last said something else. */
const SINCE = 'December 31, 2026'
const PAGES = [['/rules', 'House rules'], ['/takedown', 'Take it down'], ['/security', 'Security']] as const
export type Part = [title: string, ...says: ReactNode[]]

/** One of the pages that say how things stand between us and whoever plays: first in short, then all of it. */
export default async function Paper({ at, title, short, parts }: { at: (typeof PAGES)[number][0]; title: string; short: ReactNode[]; parts: Part[] }) {
  const { contact } = await settings()
  return (
    <section className="pad min-h-svh pt-36 pb-[calc(9*var(--vw))] [&_a:hover]:text-goo [&_p_a]:underline [&_p_a]:underline-offset-4 [&_li_a]:underline [&_li_a]:underline-offset-4">
      <nav aria-label="Papers" className="flex flex-wrap gap-x-8 gap-y-2">{PAGES.map(([to, name]) => <Link key={to} href={to} aria-current={to === at ? 'page' : undefined} className="loud text-[20px] text-dim aria-[current]:text-goo">{name}</Link>)}{[['terms', 'Terms'], ['privacy', 'Privacy']].map(([to, name]) => <a key={to} href={`${COMPANY}/${to}`} className="loud text-[20px] text-dim">{name}</a>)}</nav>
      <h1 className="h-huge mt-8">{title}</h1>
      <p className="mt-4 text-dim">Last changed on {SINCE}.</p>
      <div className="mt-10 max-w-[44em] border-4 border-ink bg-pale px-[clamp(20px,3*var(--vw),44px)] py-[clamp(18px,2.4*var(--vw),36px)] text-ink shadow-block">
        <h2 className="text-[clamp(24px,2*var(--vw),36px)]">In short</h2>
        <ul className="mt-3 grid list-disc gap-2 pl-6 font-semibold">{short.map((s, i) => <li key={i}>{s}</li>)}</ul>
      </div>
      <div className="mt-14 grid max-w-[44em] gap-11">
        {parts.map(([name, ...says]) => <section key={name} className="grid gap-4"><h2 className="text-[clamp(24px,2*var(--vw),36px)]">{name}</h2>{says.map((s, i) => typeof s === 'string' ? <p key={i}>{s}</p> : <div key={i}>{s}</div>)}</section>)}
        <section className="grid gap-4"><h2 className="text-[clamp(24px,2*var(--vw),36px)]">Reaching us</h2><p>Flagon, Inc. makes Exoverse and runs the official server. {contact ? <>Write to <a href={`mailto:${contact}`}>{contact}</a>.</> : <>Until there is an address for letters here, open an issue <a href={`${SOURCE}/issues`}>on GitHub</a>. Everybody can read those, so put nothing private in one.</>} Something that is dangerous goes <Link href="/security">another way</Link>.</p></section>
      </div>
    </section>
  )
}
/** Several things of one kind. */
export const Points = ({ all }: { all: ReactNode[] }) => <ul className="grid list-disc gap-2 pl-6">{all.map((a, i) => <li key={i}>{a}</li>)}</ul>
