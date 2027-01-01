/** The eight people of plaster in the reading room of the Library of Congress, and where they stand: one in each corner, the first to the left of the way in. */
import type { Point } from '../home/plan'

export const FIGURES = ['philosophy', 'art', 'history', 'commerce', 'religion', 'science', 'law', 'poetry'] as const
export type Figure = (typeof FIGURES)[number]
/** Which way from the middle a corner is. */
export const cornerAt = (i: number) => Math.PI / 2 + ((i + 0.5) / 8) * Math.PI * 2
export const figureSpot = (id: Figure): Point => { const a = cornerAt(FIGURES.indexOf(id)); return [Math.cos(a) * 47.4, Math.sin(a) * 47.4] }
