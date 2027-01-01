import { ch } from '@/lib/safe'
import { shared } from '@/lib/share'
import Reach from '@/ui/Reach'
import { Slant } from '@/ui/bits'
import { Says, Spoil } from '@/ui/spoil'

export const metadata = shared('/guide/fuels', 'card-story', 'An ordinary street, on an ordinary day', 'Fuels', 'What a patched-up ship runs on, and how far that gets you. One lid at a time.')

export default function Fuels() {
  return (
    <>
      <section className="relative bg-night"><Reach /></section>
      <section className="pad relative grid gap-x-16 gap-y-8 bg-deep pt-[calc(6*var(--vw))] pb-[calc(8*var(--vw))] lg:grid-cols-2">
        <Slant color="var(--color-deep)" />
        <div className="grid content-start gap-6"><h2 className="h-big">Four fuels, and never a gas station</h2><Spoil id="fuel" at={ch(5)} about="when you want a ship and when a door" /></div>
        <div className="grid content-start gap-5">
          <p className="text-[1.1em]">A fuel is a key. You find each of them once, and from then on it is yours: nothing to fill up, nothing to run out of. The best one you have is the one that burns.</p>
          <p className="text-dim">When a place is out of reach, the ship tells you so and turns around. You lose nothing but the afternoon. It means that there is something you haven’t found yet, and usually it is lying somewhere you have already been.</p>
          <Says id="fuel" className="text-dim" safe="The ship is for going first. For going back there is something quicker, and by the time you need it you will have thought of it." real="Doors are for going back, and the ship is for going first. With the right color you need neither fuel nor patience, but you have to have been there." />
        </div>
      </section>
    </>
  )
}
