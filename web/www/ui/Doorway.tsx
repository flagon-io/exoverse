import type { Door as Kind } from '@/lib/doors'
import Door from './Door'

/** A door with what is behind it, and a shut one with nothing. */
export default function Doorway({ door, className = '' }: { door: Pick<Kind, 'fluid' | 'behind'>; className?: string }) {
  return (
    <div className={`relative aspect-[4/5] ${className}`}>
      {door.behind && <div className="absolute top-1/2 left-1/2 aspect-square h-[50%] -translate-1/2 overflow-hidden rounded-full bg-ink"><img src={`/film/${door.behind}.webp`} alt="" loading="lazy" className="size-full object-cover" /></div>}
      <Door fluid={door.fluid} shut={!door.behind} open={0.37} />
    </div>
  )
}
