import { issue } from '@/lib/issues'
import { shared } from '@/lib/share'
import { More, Slant } from '@/ui/bits'
import Shelf from '@/ui/Shelf'
import { Says, Spoil } from '@/ui/spoil'
import { Comic, Script } from '@exoverse/comic'

export const metadata = shared('/lore/a-quick-way-home', 'card-quick', 'A village around a bell as large as a barn', 'A Quick Way Home', 'A comic about soup that is always cold when it gets there.')

export default async function Page() {
  const { leaves } = await issue('a-quick-way-home')
  return (
    <>
      <section className="pad bg-night pt-[84px] pb-[calc(8*var(--vw))]">
        <h1 className="sr-only">A Quick Way Home</h1>
        <Comic link name="A Quick Way Home" leaves={leaves} pics="/comics/a-quick-way-home/" end={<>
          <p className="loud h-big text-ink">Next on this site: Half a Scarf</p>
          <p className="max-w-[26em] text-[1.15em]">Millions of years later every open portal is to be shut, tonight at midnight. Nim is six, and has not been told.</p>
          <More href="/lore/half-a-scarf">Read No. 6</More>
          <More href="/lore">All the comics</More>
        </>} />
      </section>
      <section className="pad relative bg-deep pt-[calc(5*var(--vw))] pb-[calc(9*var(--vw))]">
        <Slant color="var(--color-deep)" />
        <div className="grid max-w-[46em] gap-7">
          <Says as="h2" id="after-quick" safe="Have you read it?" real="It worked" className="h-big" />
          <Says id="after-quick" className="text-[1.12em]" safe="Then there is one thing more to say about it. If you haven’t, the cover is up there, and the soup is getting cold. No. 4 and No. 5 are told in the game." real="The soup got there hot. Everything else that has ever gone through a portal came after it, and not all of it was soup. No. 4 and No. 5 are told in the game." />
          <Spoil id="after-quick" at="the end of this comic" about="what came of it" />
          <Script leaves={leaves} />
        </div>
        <h2 className="h-big mt-[calc(5*var(--vw))] mb-10">The other two</h2>
        <Shelf but="a-quick-way-home" />
      </section>
    </>
  )
}
