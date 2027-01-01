import { carried, open, stepOf, type Story } from './story'
/** Whether somebody has nothing in their hands, and no step half done that they would be torn away from. */
export const quietly = (s: Story) => !carried(s).length && open(s).every((q) => stepOf(s, q).now === 0)
