/**
 * What there is one of for the whole page, whatever loads a file again: when the code is changed while somebody plays, the game that is on and the list of what there is
 * to do would otherwise each have a story of their own, and only one of them would ever hear how it goes on.
 */
export const once = <V>(name: string, make: () => V): V => {
  const all = ((globalThis as { once_?: Record<string, unknown> }).once_ ??= {})
  return (all[name] ??= make()) as V
}
