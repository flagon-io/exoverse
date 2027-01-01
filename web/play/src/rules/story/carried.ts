/** The things of a player that go along from one device to the next, under the names a browser keeps them by. */
export const CARRIED = ['house:purse', 'house:garden', 'house:things', 'house:places', 'house:ship', 'house:insides', 'house:walker', 'house:story'] as const
/** The story is not among what a browser may hand in: the server keeps count of that itself. See deeds.ts. */
export const TOLD = 'house:story'
export type Carried = (typeof CARRIED)[number]
/** Those that are told from one's own front door, and mean nothing at another one. The same are in internal/accounts/accounts.go. */
export const LOCAL = ['house:places', 'house:garden', 'house:ship', 'house:insides', 'house:walker'] as const satisfies readonly Carried[]
/** Each of them as it is for someone who has just begun. */
export const NOWHERE: Record<Carried, unknown> = { 'house:purse': {}, 'house:garden': {}, 'house:things': [], 'house:places': [], 'house:ship': null, 'house:insides': {}, 'house:walker': null, 'house:story': {} }
/** What a browser knows of the game besides those, and what goes when it starts over. */
export const LEFTOVERS = ['house:cars', 'house:desks', 'house:unlocked', 'house:deeds', 'house:mode', 'house:been']
export type Kept = Partial<Record<Carried, { value: unknown; at: number }>>
/** Whether somebody started over somewhere else since this browser last heard of them: the story has not begun, and an empty purse is newer than the one here. */
export function startedOver(kept: Kept, when: Partial<Record<Carried, number>>): boolean {
  const [told, purse] = [kept[TOLD]?.value as { begun?: unknown } | undefined, kept['house:purse']]
  return !told?.begun && !!purse && Object.keys((purse.value as object | null) ?? {}).length === 0 && purse.at > (when['house:purse'] ?? 0)
}
