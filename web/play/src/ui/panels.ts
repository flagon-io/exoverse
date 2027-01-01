import type { Tab } from '@/state/game'

/**
 * What opens over the title has an address of its own, so that the docs, a letter or a friend can link to it: /account/apps. Each is written
 * out as a page when the client is built, and the title reads from the address what is open. In the middle of the game it is always /.
 */
export const PANELS = {
  account: ['password', 'devices', 'apps'],
  achievements: [],
  character: [],
  comics: [],
  editor: [],
  explore: [],
  players: [],
  settings: ['controls', 'controller', 'belt', 'display', 'sound', 'sky', 'playing', 'start-over'],
  social: ['home', 'admin'],
} as const satisfies Record<string, readonly string[]>
export type Panel = keyof typeof PANELS
type PartOf = { [P in Panel]: P extends 'players' ? string : (typeof PANELS)[P][number] }
/** Whose page it is, or who is best at what. Nobody can write out a page for everybody there is: the server hands out /players for all of them (internal/server/players.go). */
const WHOM = /^(by\/[a-z]+|[A-Za-z0-9][A-Za-z0-9_-]*)$/

/** Every address there is, the title's own first. */
export const ADDRESSES: string[][] = [[], ...Object.entries(PANELS).flatMap(([p, parts]) => [[p], ...parts.map((s) => [p, s])])]

/** What an address opens, and which part of it. */
export function panelOf(path: string): { panel: Panel | null; part: string | null } {
  const [first = '', second] = path.split('/').filter(Boolean)
  if (!Object.hasOwn(PANELS, first)) return { panel: null, part: null }
  const panel = first as Panel
  if (panel === 'players') {
    const whom = path.split('/').filter(Boolean).slice(1).join('/')
    return { panel, part: WHOM.test(whom) ? whom : null }
  }
  return { panel, part: second && (PANELS[panel] as readonly string[]).includes(second) ? second : null }
}

/** One step back closes what was opened from the title. What changes in between, or is shut by hand, leaves no step of its own. */
export function openPanel<P extends Panel>(panel: P | null, part?: PartOf[P] | null) {
  const to = panel ? `/${panel}${part ? `/${part}` : ''}` : '/'
  if (to === location.pathname) return
  if (panel && location.pathname === '/') history.pushState(null, '', to)
  else history.replaceState(null, '', to)
}

/** The pages that both menus have, by their addresses. */
export const TABS: Partial<Record<Panel, Tab>> = { social: 'social', achievements: 'feats', comics: 'comics', settings: 'settings', character: 'you' }
