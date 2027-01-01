/** What the yard of a home is made of where that isn't grass: the drive, beds, whatever else is paved. It is what its file says; a drive that no file tells of is in walks.ts. */
import type { Plan, Point } from './plan'

export type Patch = [kind: NonNullable<Plan['site']['grounds']>[number][0], outline: Point[]]
/** The lowest first. The grass under all of it is that of the land. */
export function patchesOf({ site: { grounds, lot, apron } }: Plan): Patch[] {
  if (!grounds?.length) return apron && apron.length > 2 ? [['walk', apron]] : []
  const first = grounds.findIndex(([kind]) => kind !== 'grass')
  if (first < 0) return apron && apron.length > 2 ? [['walk', apron]] : []
  // where a yard that was drawn has nothing at all, it is paved
  return [...(first === 0 && lot ? [['walk', lot] satisfies Patch] : []), ...grounds.slice(first)]
}
