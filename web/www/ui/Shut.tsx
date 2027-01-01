import { FLUIDS } from '@/lib/doors'
import { StillDoor } from './still'

const GROUNDS = ['#3a2468', '#17434a', '#7a4a1e', '#4a1a14', '#123b46', '#3c1d5c', '#5a2246']
/** A door that hasn’t been opened yet, where the picture of a place would be. It is blue, as they all are to begin with. Fills whatever it is put into. */
export default function Shut({ id }: { id: string }) {
  const n = [...id].reduce((sum, c) => sum + c.charCodeAt(0), 0)
  return (
    <div aria-hidden className="absolute inset-0 overflow-hidden" style={{ background: GROUNDS[n % GROUNDS.length] }}>
      <div className="dots absolute inset-0" style={{ '--dot': 'rgb(13 10 28 / 0.22)' } as React.CSSProperties} />
      <div className="absolute top-[-6%] right-[-4%] aspect-square h-[84%] transition-transform duration-300 ease-snap group-hover:scale-106 motion-reduce:transition-none" style={{ rotate: `${n % 90}deg` }}><StillDoor fluid={FLUIDS.blue} shut open={0.37} /></div>
    </div>
  )
}
