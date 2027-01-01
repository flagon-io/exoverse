/**
 * What time it is, by the server and not by the computer somebody plays on: a clock that is wrong, or set wrong on purpose, changes nothing.
 * Every answer of the server says when it was written, to the second.
 */
let apart: number | null = null
export const serverNow = () => Date.now() + (apart ?? 0)
/** date: as in the head of an answer. asked: when it was asked for, in milliseconds here. */
export function heardAt(date: string | null, asked: number, now = Date.now()) {
  const there = date ? Date.parse(date) : NaN
  // an answer that took long says little
  if (Number.isNaN(there) || (apart !== null && now - asked > 2000)) return
  const by = there + 500 - (asked + now) / 2
  // it is only good to a second, so a difference of less than that is none
  if (apart === null ? Math.abs(by) > 1500 : Math.abs(by - apart) > 1500) apart = by
}
