import Link from 'next/link'
import { Front } from '@exoverse/comic'
import { type IssueId, shelf } from '@/lib/issues'

/** Where each of them can be read, and what one should know before picking it. */
const ABOUT: Record<IssueId, string> = {
  'hello-next-door': 'Posy’s first day at the post office: one tiny parcel, and a rather long address.',
  'a-quick-way-home': 'A sister, a brother six days away, and soup that is always cold when it gets there.',
  'half-a-scarf': 'Nim is six, it is getting late, and Nim’s father isn’t back yet.',
}
/** The comics of this site side by side, to pick one. but: the one that is open already. */
export default async function Shelf({ but, first = false }: { but?: IssueId; /** At the top of a page, where they shouldn't be waited for. */ first?: boolean }) {
  const all = (await shelf()).filter((i) => i.id !== but)
  return (
    <>
    <ul className={`grid gap-x-[calc(4*var(--vw))] gap-y-14 pr-4 sm:grid-cols-2 ${but ? 'max-w-[52em]' : 'lg:grid-cols-3'}`}>
      {all.map((i) => (
        <li key={i.id}>
          <Link href={`/lore/${i.id}`} className="group flex h-full flex-col">
            <span className="block transition-transform group-hover:-translate-y-2 group-focus-visible:-translate-y-2"><Front no={i.no} name={i.name} leaf={i.leaves[0]} pics={`/comics/${i.id}/`} /></span>
            <span className="mt-9 flex flex-wrap items-center gap-x-4 gap-y-2 font-semibold">{first && i.no === 2 && <span className="border-2 border-ink bg-goo px-2 py-0.5 font-bold text-ink">Start here</span>}<span>No. {i.no}, {i.leaves.filter((l) => !l.cover).length} pages</span></span>
            <span className="h-mid mt-2 block group-hover:text-goo">{i.name}</span>
            <span className="mt-2 block max-w-[26em] text-[1.08em] text-pale">{ABOUT[i.id]}</span>
          </Link>
        </li>
      ))}
    </ul>
    <p className="mt-14 max-w-[40em] text-[1.08em] font-semibold">The numbers follow the story, and the rest of them you find by playing. Nos. 4 and 5 come before Half a Scarf. No. 1 comes last of all, and nobody will tell you where it is.</p>
    </>
  )
}
