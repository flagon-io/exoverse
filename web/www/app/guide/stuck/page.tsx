import { shared } from '@/lib/share'
import { SOURCE } from '@/lib/site'
import { More, Slant } from '@/ui/bits'
import Stuck from '@/ui/Stuck'

export const metadata = shared('/guide/stuck', 'card-story', 'An ordinary street, on an ordinary day', 'Stuck?', 'A nudge, a bit more, and then the answer. Only as much as you ask for.')

const FIRST = [
  ['Press L', 'Your quest log says what you are after, in one sentence. Read it again, slowly. It is usually in there.'],
  ['Press M', 'What you are after is on the map, if it is somewhere that one can go to.'],
  ['Press N', 'Your notebook has what people said to you. Two pages may belong together.'],
  ['Press B', 'You may have what you need in your bag, and have forgotten why.'],
]
export default function Page() {
  return (
    <>
      <section className="pad relative bg-night pt-[148px] pb-[calc(7*var(--vw))]">
        <h1 className="h-huge">Stuck?</h1>
        <p className="mt-4 mb-8 max-w-[40em] text-[1.1em]">It happens to everybody. First you get a nudge, then a bit more, and then the answer. You see only what you ask for, one step at a time.</p>
        <Stuck />
      </section>
      <section className="pad relative bg-deep pt-[calc(6*var(--vw))] pb-[calc(8*var(--vw))]">
        <Slant color="var(--color-deep)" />
        <h2 className="h-big">Before you ask</h2>
        <dl className="mt-8 grid gap-x-[calc(3*var(--vw))] gap-y-6 sm:grid-cols-2 xl:grid-cols-4">{FIRST.map(([k, say]) => <div key={k}><dt className="loud text-[28px] text-goo">{k}</dt><dd className="mt-1">{say}</dd></div>)}</dl>
        <p className="mt-10 max-w-[44em] text-dim">Is it broken, and not only difficult? Then it isn’t you. Tell us what you did last, and we’ll fix it.</p>
        <p className="mt-3"><More href={`${SOURCE}/issues`}>Tell us on GitHub</More></p>
      </section>
    </>
  )
}
