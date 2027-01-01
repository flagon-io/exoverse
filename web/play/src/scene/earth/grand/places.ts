/** Landmarks that are more than one building: they go up piece by piece (pieces.ts). */
import type { Mark } from '@/rules/earth/landmarks'
import type { Place } from './pieces'
import { ANGELO } from './angelo'
import { FLORENCE } from './florence'
import { MILAN } from './milan'
import { PETERS } from './peters'

export const PLACES: Partial<Record<Mark, Place>> = { peters: PETERS, angelo: ANGELO, milan: MILAN, florence: FLORENCE }
