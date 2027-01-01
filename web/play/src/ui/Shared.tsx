import { useParty } from '@/state/party'
import { usePeople } from '@/state/people'
import type { Tab } from '@/state/game'
import { NewComics } from './pages/Comics'
import { Icon } from './icons'
import { SHARED } from './menu'

/** How many would like to be one's friend, or have one in their party. */
function Asking() {
  const many = usePeople().filter((p) => p.tie === 'asks').length + useParty().bids.length
  return many ? <em className="new" aria-label={many === 1 ? 'Somebody waits for your answer' : `${many} wait for your answer`}>{many}</em> : null
}
/** The part of the menu that is the same at home and in the middle of the game. */
export const Shared = ({ onOpen }: { onOpen: (page: Tab) => void }) => SHARED.map(([page, name, icon]) => (
  <button key={page} onClick={() => onOpen(page)}><Icon of={icon} />{name}{page === 'social' && <Asking />}{page === 'comics' && <NewComics />}</button>
))
