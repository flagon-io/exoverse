import type { Metadata } from 'next'
import Link from 'next/link'
import { FLUIDS } from '@/lib/doors'
import { More } from '@/ui/bits'
import Doorway from '@/ui/Doorway'
import Film from '@/ui/Film'

export const metadata: Metadata = { title: 'Wrong door' }

/** Doors that do lead somewhere, for whoever came through one that didn't. */
const WAYS = [
  { to: '/places', name: 'Places', words: 'The whole earth is nice this time of year. Somewhere.', door: { fluid: FLUIDS.blue, behind: 'harbor' } },
  { to: '/story', name: 'Story', words: 'It starts with the dishes, and with a neighbor who checks the street before she says hello.', door: { fluid: FLUIDS.blue, behind: 'street' } },
  { to: '/cast', name: 'Cast', words: 'Everybody you could have run into instead of us.', door: { fluid: FLUIDS.blue, behind: 'capitol' } },
  { to: '/guide/doors', name: 'Doors', words: 'How to get one that goes where you want. Too late for this time.', door: { fluid: FLUIDS.blue, behind: 'apollo' } },
]

export default function NotFound() {
  return (
    <>
      <section className="relative flex min-h-[92svh] flex-col justify-end overflow-hidden bg-ink">
        <Film name="tycho" on={false} first className="absolute inset-0" />
        <div className="absolute inset-0 bg-linear-to-t from-ink via-ink/45 via-55% to-ink/10" />
        <div className="pad relative pt-40 pb-[calc(7*var(--vw))]">
          <p className="loud inline-block -rotate-[1.5deg] border-3 border-ink bg-gold px-4 py-1.5 text-[clamp(20px,1.7*var(--vw),34px)] text-night shadow-block">Error 404</p>
          <h1 className="h-huge inked mt-5">Wrong door</h1>
          <p className="mt-6 max-w-[32em] text-[1.15em]">The page you want isn’t here. Nothing much is. There is a sign, and it points at another sign. Leave the way you came, or try one of the doors below.</p>
          <Link href="/" className="press mt-8 inline-block border-3 border-ink px-10 py-4 font-loud text-[clamp(28px,2.4*var(--vw),46px)] leading-none font-extrabold whitespace-nowrap text-night uppercase italic shadow-block active:translate-1 active:shadow-none">Back to the start</Link>
        </div>
      </section>
      <section className="pad bg-night py-[calc(7*var(--vw))]">
        <h2 className="h-big">These ones work</h2>
        <ul className="mt-[calc(3*var(--vw))] grid grid-cols-2 gap-x-6 gap-y-12 lg:grid-cols-4">
          {WAYS.map(({ to, name, words, door }) => (
            <li key={to}>
              <Link href={to} className="group block">
                <Doorway door={door} className="mx-auto max-w-[300px] transition-transform duration-300 ease-snap group-hover:scale-105 motion-reduce:transition-none" />
                <h3 className="h-mid group-hover:text-goo">{name}</h3>
                <p className="mt-2 max-w-[22em] text-dim">{words}</p>
              </Link>
            </li>
          ))}
        </ul>
        <p className="mt-[calc(5*var(--vw))] max-w-[40em] text-dim">Did one of our own links send you here? That’s a bug, and we’d like to know.</p>
        <p className="mt-3"><More href="https://github.com/flagon-io/exoverse/issues">Tell us on GitHub</More></p>
      </section>
    </>
  )
}
