/**
 * How high one sees, in degrees, on a screen of that shape. A lens is measured from top to bottom, so on a phone held upright there is
 * hardly anything left from side to side: there it opens further, by the same share for a wide view and for one through a sight.
 */
export const upright = (view: number, aspect: number) => (Math.atan(Math.tan((view * Math.PI) / 360) * Math.max(1, Math.min(1.6, 0.75 / aspect))) * 360) / Math.PI
