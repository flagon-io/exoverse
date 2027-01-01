import { Front } from '@exoverse/comic'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { proofs } from '@/lib/issues'

export const metadata = { title: 'Proofs', robots: { index: false } }

/** All of the comics, for whoever works on them. Only with `make dev-www`: the real site has no such page. */
export default async function Page() {
  const all = await proofs()
  if (!all.length) notFound()
  return (
    <section className="pad bg-ink pt-[120px] pb-[calc(9*var(--vw))]">
      <h1 className="h-big">Proofs</h1>
      <p className="mt-6 max-w-[38em] text-dim">Every comic, whole, whether it is out or not. This page is only on your own computer.</p>
      <ul className="mt-10 grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-8">
        {all.map((i) => <li key={i.id}><Link href={`/proofs/${i.id}`} className="block" aria-label={`Read ${i.name}`}><Front no={i.no} name={i.name} leaf={i.leaves[0]} pics={`/comics/${i.id}/`} /></Link></li>)}
      </ul>
    </section>
  )
}
