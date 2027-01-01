/** How one gets to the counter of a store on Exo: see rules/things/boutiques.ts. It is the same one as in a shop on the earth, with a closer look. */
import { askedOn, type Bought, boutiqueOf, noSale, stockOf, type StoreId, STORES } from '@/rules/things/boutiques'
import { ALL_GOODS, GOODS, tellLoad } from '@/rules/things/goods'
import { dayOf } from '@/rules/story/money'
import { owned } from '@/rules/story/story'
import { note, setHud } from '@/state/game'
import { play } from '@/engine/sound/noises'
import { clock, deed, story } from '@/state/story'
import { openTill, type Row } from '@/state/till'

const dollars = (n: number) => `$${n.toLocaleString('en-US')}`
const WHY = { yours: 'It is yours already. It is in your bag', gone: 'It has just gone back into the drawer', shut: 'Not yet' } as const
let closer: Bought | null = null
/** What somebody asked to see from close by. */
export const lookedCloser = () => closer
/** Opens the counter of one of them. here: whether one still stands at it. sold: hands it over in front of one, and gives back what is said to it: see worlds/exohand.ts. */
export function openStore(id: StoreId, here: () => boolean = () => true, sold?: (what: Bought) => string | null) {
  const row = (what: Bought): Row => {
    const [s, now, b] = [story(), clock(), boutiqueOf(what)]
    const [why, asked, full] = [noSale(s, what, now), askedOn(what, dayOf(now)), b.price ?? 0]
    const have = owned(s)
    const less = !b.cost && asked < full
    return {
      key: what, name: b.name, say: `${b.say} ${b.use}.`, price: b.cost ? tellLoad(b.cost) : dollars(asked), each: b.cost ? 0 : asked, most: 1, shot: what,
      mark: why === 'yours' ? 'Yours' : less ? 'Less, today only' : undefined,
      no: !why ? '' : why === 'cash' ? `${dollars(asked - s.cash)} short` : why === 'goods' ? `Bring more: ${ALL_GOODS.filter((g) => (b.cost?.[g] ?? 0) > (have[g] ?? 0)).map((g) => GOODS[g].name.toLowerCase()).join(', ')}` : WHY[why],
      buy() {
        if (!deed({ do: 'get', what })) return null
        note(`${b.name}: yours`, 'coin')
        play('bell')
        const said = sold?.(what)
        if (said) return note(`“${said}”`, 'space'), { leave: true }
        return { says: 'It was waiting for you. They all say that, but it was.' }
      },
      look: () => (closer = what, setHud({ over: 'boutique', store: id })),
    }
  }
  openTill({ name: STORES[id].name, band: '#4b3aa0', ink: '#fff6dc', says: STORES[id].says, rows: () => stockOf(id, clock()).map(row), here })
}
