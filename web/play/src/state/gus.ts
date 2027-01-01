import { once } from '@/engine/base/once'

/** There is one Gus. by: what he is out with right now. next: whether somebody waits for a parcel, which goes first: letters have never been in a hurry. */
export const round = once('gus', () => ({ by: null as 'mail' | 'parcels' | null, next: false }))
