import { issue } from '@/lib/issues'
import { shared } from '@/lib/share'
import { More, Slant } from '@/ui/bits'
import Shelf from '@/ui/Shelf'
import { Comic, Script } from '@exoverse/comic'

export const metadata = shared('/lore/hello-next-door', 'card-hello', 'Under pink trees somebody very tall and somebody very small, in a yellow cap, wave to each other', 'Hello, Next Door', 'A comic about one very small parcel, and a rather long way to carry it.')

export default async function Page() {
  const { leaves } = await issue('hello-next-door')
  return (
    <>
      <section className="pad bg-night pt-[84px] pb-[calc(8*var(--vw))]">
        <h1 className="sr-only">Hello, Next Door</h1>
        <Comic link name="Hello, Next Door" leaves={leaves} pics="/comics/hello-next-door/" end={<>
          <p className="loud h-big text-ink">Next: A Quick Way Home</p>
          <p className="max-w-[26em] text-[1.15em]">Sessaly has a pot of soup, a brother six days away, and a lump of blue glass on her windowsill.</p>
          <More href="/lore/a-quick-way-home">Read No. 3</More>
          <More href="/lore">All the comics</More>
        </>} />
      </section>
      <section className="pad relative bg-deep pt-[calc(5*var(--vw))] pb-[calc(9*var(--vw))]">
        <Slant color="var(--color-deep)" />
        <div className="max-w-[46em]"><Script leaves={leaves} /></div>
        <h2 className="h-big mt-[calc(5*var(--vw))] mb-10">The other two</h2>
        <Shelf but="hello-next-door" />
      </section>
    </>
  )
}
