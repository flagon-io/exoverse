/** The earth as a ball, and the squares that web maps cut it into. */
export const RADIUS = 20_902_231 // feet from the middle of the earth to the sea
const RAD = Math.PI / 180
export const latOf = (y: number, z: number) => Math.atan(Math.sinh(Math.PI * (1 - (2 * y) / 2 ** z))) / RAD
export const lonOf = (x: number, z: number) => (x / 2 ** z) * 360 - 180
/** The way up at a spot, a foot long. The north pole is up, and where Greenwich is, is the first axis. */
export const upAt = (lat: number, lon: number): [number, number, number] => [Math.cos(lat * RAD) * Math.cos(lon * RAD), Math.sin(lat * RAD), -Math.cos(lat * RAD) * Math.sin(lon * RAD)]
