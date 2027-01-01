import Link from 'next/link'
import { PAGES } from '@/lib/docs'
import { shared } from '@/lib/share'
import { SOURCE } from '@/lib/site'
import { More } from '@/ui/bits'

export const metadata = shared('/docs', 'card', 'A small patched-up spaceship passes the rings of Saturn', 'Docs', 'How to run a server of your own, write a home, and let an AI build your house.')

export default function Docs() {
  return (
    <section className="pad min-h-svh pt-32 pb-[calc(9*var(--vw))]">
      <h1 className="h-huge">Docs</h1>
      <p className="mt-4 max-w-[34em] text-[1.15em]">For whoever wants to run it, build for it, or take it apart. None of it is needed to play.</p>
      <ul className="mt-12 grid gap-6 md:grid-cols-2">
        {PAGES.map((p) => (
          <li key={p.slug}>
            <Link href={`/docs/${p.slug}`} className="group block h-full border-4 border-ink bg-deep p-[clamp(20px,2.2*var(--vw),38px)] shadow-block hover:bg-[#262050]">
              <h2 className="h-mid group-hover:text-goo">{p.name}</h2>
              <p className="mt-3 text-dim">{p.line}</p>
            </Link>
          </li>
        ))}
      </ul>
      <h2 className="h-mid mt-16">Make something for the game</h2>
      <p className="mt-3 max-w-[34em] text-dim">Capitals, landmarks and stories need no code. How each is written stands next to it on GitHub.</p>
      <p className="mt-5 flex flex-wrap gap-x-9 gap-y-3"><More href="/make">What you can make</More><More href={`${SOURCE}/blob/main/content/README.md`}>Capitals and landmarks</More><More href={`${SOURCE}/blob/main/content/lore/README.md`}>Lore</More></p>
    </section>
  )
}
