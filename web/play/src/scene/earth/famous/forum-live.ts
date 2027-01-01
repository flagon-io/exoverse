/** The Forum, which stands around the Colosseum and goes by its frame. */
import type * as T from 'three'
import { GROUNDS } from '@/rules/places/forum'
import { type Paints, type Spot, startPieces } from '@/scene/earth/grand/pieces'
import { PIECES, road } from './forum'

export const startForum = (group: T.Group, paints: Paints, at: Spot) => startPieces(group, paints, at, 'colosseum', { pieces: PIECES, pads: GROUNDS, road })
