import { FLUIDS } from '@/lib/doors'
import { ch } from '@/lib/safe'
import { shared } from '@/lib/share'
import { settings } from '@/lib/site'
import { Play, Slant, Soon } from '@/ui/bits'
import Door from '@/ui/Door'
import Mixer from '@/ui/Mixer'
import { Either, Says, Spoil } from '@/ui/spoil'

export const metadata = shared('/guide/doors', 'card-story', 'An ordinary street, on an ordinary day', 'Doors', 'How to open a door that wasn’t there, how to get it to go somewhere, and what to look at before you walk in.')

/** What one has to know about the first color, and nothing about the others. */
const KNOW: [string, string][] = [
  ['It needs a wall', 'A bare piece of it, with room in front. Point, and shoot. Then walk.'],
  ['It goes where they know you', 'Only to a gate that has stamped your hand. So go there once the slow way, and get your stamp.'],
  ['It has two ends', 'What goes into the one comes out of the other. Somebody may be standing there.'],
]
/** As much of the guide as spoils nothing. It is as high as the mixer that takes its place, so that what lies below stays where it is. */
const Blue = () => (
  <div className="relative mx-auto flex max-w-[1900px] flex-col overflow-hidden lg:h-[clamp(600px,100svh,1000px)]">
    <div className="dots absolute inset-0" />
    <div className="pointer-events-none absolute aspect-square max-lg:top-[250px] max-lg:left-1/2 max-lg:w-[min(96%,440px)] max-lg:-translate-x-1/2 lg:top-[14%] lg:right-[-6%] lg:h-[82%]"><Door fluid={FLUIDS.blue} shut open={0.4} /></div>
    <h1 className="pad relative z-1 pt-[190px] text-[clamp(44px,min(10.6*var(--vw),9svh),130px)] leading-[0.92] lg:pt-[max(200px,24svh)]">Point, shoot, <br />walk</h1>
    <div className="pad relative max-lg:mt-[min(90vw,400px)] max-lg:pb-12 lg:mt-7">
      <p className="max-w-[31em] text-[1.12em]">At the end of chapter one you have a portal gun of your own. It shoots blue. Everybody who has a door has a blue one: they found it, it worked, and they stopped looking.</p>
      <dl className="mt-7 grid max-w-[60em] gap-x-8 gap-y-5 sm:grid-cols-3 lg:w-[54%]">{KNOW.map(([what, say]) => <div key={what} className="border-t-4 border-[#35a5ff] pt-3"><dt className="loud text-[clamp(22px,1.6*var(--vw),30px)]">{what}</dt><dd className="mt-1.5 text-[0.95em]">{say}</dd></div>)}</dl>
    </div>
  </div>
)
export default async function Doors() {
  const { play, open } = await settings()
  return (
    <>
      <section className="relative bg-deep">
        {/* over the page, in the same spot whichever of the two is there */}
        <div className="pad absolute inset-x-0 top-[128px] z-20 max-lg:top-[126px]"><Spoil id="colors" at="the end" about="every color, how to mix it, and what it does" className="max-lg:mx-auto lg:ml-auto" /></div>
        <Either id="colors" safe={<Blue />} real={<Mixer><p className="max-w-[44em] text-[1.1em]">Everybody who has a door has a blue one. They found it, it worked, and they stopped looking. But once you melt the glass it is only a liquid, and liquids can be mixed, the way you mixed paint in school. The bridge that once joined all the worlds had six colors in it. Two of them make a third. But that is only a color. To make a door it has to be a true one, and for that some of the old goes in with the new, as in good bread.</p></Mixer>} />
      </section>

      <section className="relative bg-ink pt-[calc(6*var(--vw))] pb-[calc(8*var(--vw))]">
        <Slant color="var(--color-ink)" flip />
        <div className="pad grid gap-x-16 gap-y-8 lg:grid-cols-2">
          <div className="grid content-start gap-5"><Says as="h2" id="drop" safe="Look before you walk in" real="One drop is enough" className="h-big" /><Spoil id="drop" at={ch(5)} about="what a drop of another color does" /><Either id="drop" real={<Soon />} /></div>
          <div className="grid content-start gap-5"><Says id="drop" className="text-[1.1em]" safe="Not every door that stands open is meant for you, and not everybody asks before they open one. Have a look at the edge of it, and listen." real="You carry one tank of green. A drop of another color changes the next door, and only that one. Somebody else’s drop does so as well, and they rarely ask first." /><p className="text-dim">A door with something wrong in it looks wrong. You can close it. You can also walk in, which is how most of the good stories start.</p><p className="mt-3"><Play play={play} open={open} /></p></div>
        </div>
      </section>
    </>
  )
}
