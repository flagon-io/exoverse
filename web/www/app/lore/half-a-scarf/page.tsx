import { issue } from '@/lib/issues'
import { shared } from '@/lib/share'
import { More, Slant } from '@/ui/bits'
import Shelf from '@/ui/Shelf'
import { Says, Spoil } from '@/ui/spoil'
import { Comic, Script } from '@exoverse/comic'

export const metadata = shared('/lore/half-a-scarf', 'card-lore', 'Two in coats at a wharf in the evening, one tall and one very small, with a scarf between them', 'Half a Scarf', 'A comic about a child, a father, and a very long evening.')

export default async function Page() {
  const { leaves } = await issue('half-a-scarf')
  return (
    <>
      <section className="pad bg-night pt-[84px] pb-[calc(8*var(--vw))]">
        <h1 className="sr-only">Half a Scarf</h1>
        <Comic link name="Half a Scarf" leaves={leaves} pics="/comics/half-a-scarf/" end={<>
          <p className="loud h-big text-ink">The end</p>
          <p className="max-w-[26em] text-[1.15em]">Somebody with a list saw Nim on the steps that night, and shut the portal all the same.</p>
          <More href="/places/vesper">Look around on Vesper</More>
          <More href="/lore">All the comics</More>
        </>} />
      </section>
      <section className="pad relative bg-deep pt-[calc(5*var(--vw))] pb-[calc(9*var(--vw))]">
        <Slant color="var(--color-deep)" />
        <div className="grid max-w-[46em] gap-7">
          <Says as="h2" id="after-scarf" safe="Have you read it?" real="Read out once in forty years" className="h-big" />
          <Says id="after-scarf" className="text-[1.12em]" safe="Then there is one thing more to know, about who wrote it down, and how often it has been read out loud. If you haven’t, bring a scarf. A whole one." real="Nim wrote this down as a very old moth. On Vesper it is read out at the end of every evening. An evening there lasts forty years, so it has been about 7,500 times by now." />
          <Spoil id="after-scarf" at="the end of this comic" about="who wrote it down" />
          <Script leaves={leaves} />
        </div>
        <h2 className="h-big mt-[calc(5*var(--vw))] mb-10">The other two</h2>
        <Shelf but="half-a-scarf" />
      </section>
    </>
  )
}
