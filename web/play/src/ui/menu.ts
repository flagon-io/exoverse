import type { Tab } from '@/state/game'
import type { Picture } from './icons'

/** What both menus have, the one at home and the one that Escape brings up: the same words, pictures and order. The page before the game is there leaves room for them as well. */
export const SHARED: [page: Tab, name: string, icon: Picture][] = [
  ['you', 'Your character', 'you'], ['social', 'Social', 'friend'], ['feats', 'Achievements', 'cup'], ['comics', 'Comics', 'comics'], ['settings', 'Settings', 'settings'],
]
