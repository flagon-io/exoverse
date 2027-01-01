import { type Picture, Sticker } from './icons'

/** A page with nothing on it yet: what it will be, and how one gets there. */
export const Nothing = ({ of, color, name, say }: { of: Picture; color?: string; name: string; say: string }) => (
  <div className="nothing"><Sticker of={of} size={180} color={color} /><h2>{name}</h2><p>{say}</p></div>
)
