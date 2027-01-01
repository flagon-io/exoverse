import { PLACES as SAFE } from '@/lib/safe'
import { shared } from '@/lib/share'
import { More, Slant } from '@/ui/bits'
import Behind from '@/ui/Behind'
import Film from '@/ui/Film'
import Hear from '@/ui/Hear'

const safe = SAFE.vesper!
const line = `${safe.how}. ${safe.words}`
export const metadata = shared('/places/vesper', 'card', 'A small patched-up spaceship passes the rings of Saturn', safe.name, line)

export default function Page() {
  return (
    <Behind id="place-vesper" place="vesper" title={safe.name} line={line}>
      <header className="relative h-[min(92svh,60*var(--vw))] min-h-[560px] bg-ink">
        <Film name="scarf-1" pics="/comics/half-a-scarf/" alt="A wharf at dusk. Across the water stands a tall house full of lit lamps, and beside two moths glows a portal." first className="absolute inset-0" />
        <div className="absolute inset-0 bg-linear-to-t from-ink via-ink/35 via-45% to-transparent" />
        <div className="pad absolute inset-x-0 bottom-0 pb-[calc(7*var(--vw))]">
          <p className="loud inked text-[clamp(20px,1.7*var(--vw),32px)]"><More href="/places">Places</More></p>
          <h1 className="h-huge inked mt-2">Vesper</h1>
          <p className="mt-3 max-w-[31em] text-[1.25em] leading-snug font-semibold">A small world where one evening lasts forty years. The people who live here keep a lamp burning at every stop between the worlds.</p>
          <div className="mt-6"><Hear say="Listen to it" at="water" /></div>
        </div>
      </header>
      <section className="pad relative grid items-center gap-x-[calc(5*var(--vw))] gap-y-8 bg-night pt-[calc(5*var(--vw))] pb-[calc(9*var(--vw))] lg:grid-cols-2">
        <Slant color="var(--color-night)" />
        <div className="grid gap-5 text-[1.08em]">
          <h2 className="h-big">Forty years of evening</h2>
          <p>The sun sits on the horizon and takes its time. When it has finally gone down, it comes straight back up. That is the morning. It lasts about twenty minutes, and then it is evening again.</p>
          <p>Most people here see one morning in their life, some see two. Everybody goes down to the water for it. Shops close. The day after, nobody talks about anything else, for about forty years.</p>
        </div>
        <div className="leant aspect-video bg-ink [--lean:44px]"><img src="/comics/half-a-scarf/scarf-2d.avif" alt="A father and his child look at the sunset across the water." loading="lazy" className="size-full object-cover" /></div>
      </section>
      <section className="relative bg-[#5468c4] pt-[calc(5*var(--vw))] pb-[calc(8*var(--vw))] text-ink">
        <Slant color="#5468c4" flip />
        <div className="dots absolute inset-0" style={{ '--dot': 'rgb(13 10 28 / 0.14)' } as React.CSSProperties} />
        <div className="pad relative grid items-center gap-x-[calc(5*var(--vw))] gap-y-6 lg:grid-cols-[1.15fr_1fr]">
          <img src="/film/kin-moth.webp" alt="Six moth people in coats, with folded wings, feathery feelers and large eyes. Two of them are children without wings." loading="lazy" className="w-full" />
          <div className="grid gap-5 text-[1.08em] font-semibold">
            <h2 className="h-big">The moths</h2>
            <p>The people of Vesper are moths, and they call themselves Vespertines. They wear their wings like a good coat. Grown-ups don’t eat. They come to dinner anyway, for the candles.</p>
            <p>The children eat wool, but only at home, and it is polite not to mention your sleeves.</p>
            <p>They lamplight for a living, on hundreds of worlds. They never blow out a lamp themselves. They ask somebody else to do it, and there is a reason for that.</p>
          </div>
        </div>
      </section>
      <section className="relative bg-ink pt-[calc(5*var(--vw))] pb-[calc(10*var(--vw))]">
        <Slant color="var(--color-ink)" />
        <div className="pad">
          <h2 className="h-big max-w-[11em]">Nine lamps that are never lit</h2>
          <figure className="mt-8 border-4 border-ink outline-3 outline-deep"><img src="/comics/half-a-scarf/scarf-5d.avif" alt="A path at night, with nine street lamps in a row, all of them dark." loading="lazy" className="w-full max-md:aspect-[4/3] max-md:object-cover" /></figure>
          <div className="mt-8 grid gap-x-[calc(5*var(--vw))] gap-y-5 text-[1.08em] lg:grid-cols-2">
            <div className="grid content-start gap-5">
              <p>About 309,000 years ago a lamplighter from Vesper called Moreth Vane kept nine lamps burning, one for each of nine villages. Every evening the villages signaled back that all was well.</p>
              <p>Then a hospital ran out of oil. Moreth put the lamps out for the winter and sent the oil there. It saved lives. Everybody had agreed to it, the nine villages too.</p>
            </div>
            <div className="grid content-start gap-5">
              <p>That same winter a very large portal was opened at the end of the valley, to bring firewood to four million people who were freezing. It worked. But one night an army called the Muster came through it as well. It takes people, and makes them march. There was no lamp to warn anybody. In the morning all nine villages were empty, and six thousand people were gone. When the cold was over, the war over portals began.</p>
              <p>The nine lamps are on the top shelf of the lamp house. Since that winter the moths light every other lamp there is, every evening, whether anybody lives there or not. If you ask them for whom, they say that it is getting late.</p>
            </div>
          </div>
          <aside className="mt-10 grid items-center gap-x-10 gap-y-5 border-4 border-dashed border-edge p-7 md:grid-cols-[1fr_auto] lg:px-10">
            <div><h3 className="h-mid">One page is missing here</h3><p className="mt-3 max-w-[40em]">Moreth wrote a log that winter, one entry for each night. It isn’t on this site. You find it in the game, on Vesper, once you travel between the stars.</p></div>
            <span aria-hidden className="loud text-[clamp(70px,8*var(--vw),150px)] leading-none text-edge">?</span>
          </aside>
          <p className="mt-12 flex flex-wrap gap-x-9 gap-y-4"><More href="/lore/half-a-scarf">Read what happened to Nim</More><More href="/places">All places</More></p>
        </div>
      </section>
    </Behind>
  )
}
