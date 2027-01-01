import { WHO } from '@/lib/safe'
import { shared } from '@/lib/share'
import { More, Slant } from '@/ui/bits'
import Behind from '@/ui/Behind'
import Hear from '@/ui/Hear'

const { name, does } = WHO.dolores!
const line = `${does}. “Take your time, hon. There is a lot of it here.”`
export const metadata = shared('/lore/characters/dolores', 'card', 'A small patched-up spaceship passes the rings of Saturn', name, line)

const TONE = '#2fb8a8'
export default function Page() {
  return (
    <Behind id="who-dolores" place="laststop" title={name} line={line} back={['/lore', 'Lore']}>
      <header className="relative overflow-hidden pt-[140px] text-ink" style={{ background: TONE }}>
        <div className="dots absolute inset-0" style={{ '--dot': 'rgb(13 10 28 / 0.14)' } as React.CSSProperties} />
        <div className="pad relative grid items-end gap-x-[calc(4*var(--vw))] md:grid-cols-[1.15fr_1fr]">
          <div className="grid gap-5 self-center py-10">
            <p className="loud text-[clamp(20px,1.7*var(--vw),32px)] [&_a:hover]:text-pale"><More href="/lore">Lore</More></p>
            <h1 className="h-huge">Dolores</h1>
            <p className="max-w-[27em] text-[1.25em] leading-snug font-semibold">Dolores runs the last diner before a black hole. She is a goldfish, she brought her own water, and she still expects a ship that everybody else has given up on.</p>
            <blockquote className="loud mt-2 max-w-[17em] text-[clamp(26px,2.3*var(--vw),44px)]">“Take your time, hon. There is a lot of it here.”</blockquote>
            <div className="mt-2"><Hear say="Hear her say it" low={205} /></div>
          </div>
          <img src="/film/who-dolores.webp" alt="A goldfish with heavy eyelids, in a bowl with a red bow on it and a small castle in it. The bowl walks on two legs in turquoise trousers and carries a pot of coffee." className="mx-auto max-h-[78svh] w-full object-contain object-bottom max-md:max-h-[62svh]" />
        </div>
      </header>
      <section className="pad relative bg-night pt-[calc(5*var(--vw))] pb-[calc(9*var(--vw))]">
        <Slant color="var(--color-night)" />
        <h2 className="h-big mb-6">Breakfast for four hundred</h2>
        <div className="grid max-w-[38em] gap-5 text-[1.12em]">
          <p>There is one large booking in her book. A captain made it, on the way out to look for the edge of the universe. Every morning she lays all the tables, and every evening she clears them.</p>
          <p>The regulars have told her that nobody is coming. Then they order eggs.</p>
          <p>Table four is in the game, and you can sit down at it. Dolores doesn’t talk about the captain at first. Come back later, and she does.</p>
          <p className="loud text-[clamp(20px,1.7*var(--vw),32px)]"><More href="/lore">Back to the lore</More></p>
        </div>
      </section>
      <section className="pad relative bg-deep pt-[calc(5*var(--vw))] pb-[calc(8*var(--vw))]">
        <Slant color="var(--color-deep)" flip />
        <h2 className="h-big">Good to know</h2>
        <dl className="mt-8 grid gap-x-[calc(5*var(--vw))] gap-y-7 text-[1.05em] md:grid-cols-3 [&_dd]:mt-2 [&_dt]:loud [&_dt]:text-[clamp(26px,1.9*var(--vw),38px)]">
          <div><dt>Where</dt><dd>The Last Stop, a diner on chains in the middle of our galaxy. Without the chains it would leave, like the chairs do.</dd></div>
          <div><dt>Who booked</dt><dd>Captain Quorl, whose ship set out in search of the edge of the universe. It is still looking. The captain announces it for the morning, every seventh evening.</dd></div>
          <div><dt>Who counts</dt><dd>Clatterbox, out loud. There are 411 spoons, and there ought to be 412. The one that is missing was never the diner’s, but it had been counted.</dd></div>
        </dl>
      </section>
    </Behind>
  )
}
