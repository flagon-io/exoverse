import { House } from '@/ui/House'
import { ADDRESSES } from '@/ui/panels'
import { Shelved } from '@/ui/Shelved'

/** The title, and one page for everything that opens over it: they are all the same, and what is open is read from the address. */
export const dynamicParams = false
export const generateStaticParams = () => ADDRESSES.map((panel) => ({ panel }))

export default function Page() {
  return (
    <div className="app">
      <Shelved><House /></Shelved>
    </div>
  )
}
