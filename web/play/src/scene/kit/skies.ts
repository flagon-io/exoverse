/** Where things hang in the sky over a stop on the way. Imports nothing, since both the game and its film studio ask for it first. */

/** The Last Stop: from where the light of the disc falls on it. Low, and from behind the house. */
export const GLOW = [0.12, 0.6, -0.8] as const
/** The Layover: the moon, in the middle of the window for whoever comes in. It doesn't quite fit. */
export const BEHIND = [0.05, 0.2, -0.98] as const
/** TRAPPIST-1e: its sisters, which pass by larger than our moon. Which way, how large, and in what color. */
export const SISTERS = [[-0.5, 0.42, -0.75, 260, '#d8a48c'], [0.35, 0.6, -0.7, 170, '#c9b6a0'], [-0.8, 0.25, 0.3, 120, '#b98a84']] as const
