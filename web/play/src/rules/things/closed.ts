/**
 * Which shops are open. Every shop on the map has a front, but only those somebody needs every day have a room behind it for now: the others are
 * closed, with the lights off and a note on the door. So are those of an open trade that are too small to walk into. To open a trade, put it into OPENS.
 * It needs things to sell (stock.ts) and something in the room (stores.ts).
 */
import { isBar, type Trade } from '../earth/brands'
import { dice, type Rough } from '../base/rough'
import { sells, shallow } from './showroom'
import { type Store, storeOf } from './stores'

export const OPENS: Trade[] = ['fuel', 'groceries', 'corner', 'burgers', 'pizza', 'tacos', 'chicken', 'kebab', 'sandwiches', 'donuts', 'ice', 'coffee', 'tea', 'bakery', 'hardware', 'pharmacy', 'pets', 'luxury', 'cycles', 'bar', 'pub', 'club', 'garden', 'cinema', 'bowling']
export const opens = (trade?: Trade | null) => !!trade && OPENS.includes(trade)
/** The room one can walk into behind the front of a building, or null where it is closed. */
export const roomIn = (trade: Trade | undefined, r: Rough): Store | null => {
  const room = opens(trade) ? storeOf(r) : null
  return room && sells(trade) ? shallow(room) : room
}

/** What the note on the door says, in letters of scene/earth, and short enough for a card. */
const WHY = [
  'BACK IN 5 MINUTES', 'GONE FISHING', 'OUT TO LUNCH. SINCE TUESDAY', 'COUNTING EVERYTHING. AGAIN', 'LOOKING FOR THE KEY', 'THE FLOOR IS WET', 'AT A WEDDING. NOT MINE', 'OPEN TOMORROW. PROBABLY', 'IT IS QUIET IN HERE. NICE',
  'RING THE BELL. THERE IS NO BELL', 'MOVED NEXT DOOR. SO DID THEY', 'HE SAID FIVE MINUTES', 'MY BACK', 'BACK WHEN THE RAIN STOPS', 'TRAINING DAY. NOBODY CAME', 'THE CAT WON', 'SEE YOU MONDAY. ANY MONDAY', 'WE SAW YOU COMING', 'SOLD THE LAST ONE',
]
const TO_LET = ['YOUR SHOP HERE', 'ASK ABOUT THE SMELL', 'FIRST MONTH FREE. THE REST IS NOT', 'IT WAS A YOGURT PLACE. TWICE', 'GREAT LOCATION. HE SAID']
const NOT_YOU = ['PRIVATE PARTY', 'FULL. OF MY FAMILY', 'NOT TONIGHT', 'OUT OF ICE']
export const whyShut = (trade: Trade, id: number) => { const all = trade === 'vacant' ? TO_LET : isBar(trade) ? NOT_YOU : WHY; return all[Math.floor(dice(id + 77)() * all.length)] }
