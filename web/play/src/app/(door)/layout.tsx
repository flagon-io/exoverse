import { Where } from '@/ui/door/Servers'
import { Early } from '@/ui/Early'
import { Logo } from '@/ui/Logo'
import { Vista } from '@/ui/Vista'

/** What lies around the pages for coming in. It stays as it is when somebody goes from one to another. */
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className="app">
      {/* before anything is drawn: whoever has an invitation gets the form, also where nobody else does */}
      <Early run={"if(/[#&]invite=/.test(location.hash))document.documentElement.dataset.invited=''"} />
      <main className="full">
        <Vista />
        <div className="title door">
          <Logo href="/site" />
          <p className="line">Get out of the house.<br />Experiment irresponsibly.</p>
          <Where />
          <div className="panel gate">{children}</div>
        </div>
      </main>
    </div>
  )
}
