'use client'
import { useEffect } from 'react'
import { bringMe } from '@/state/me'
import { Icon, type Picture } from '@/ui/icons'
import { openPanel } from '@/ui/panels'
import { Account } from './Account'
import { Apps } from './Apps'
import { Devices } from './Devices'
import { Password } from './Password'

const PAGES = [['account', 'Account', 'you'], ['password', 'Password', 'lock'], ['devices', 'Devices', 'screen'], ['apps', 'Apps', 'piece']] as const satisfies [string, string, Picture][]
type Page = (typeof PAGES)[number][0]

/** Somebody's account, a tab for each part of it, at an address of its own. */
export function Yours({ part }: { part: string | null }) {
  const at = PAGES.find(([p]) => p === part)?.[0] ?? 'account'
  const setAt = (to: Page) => openPanel('account', to === 'account' ? null : to)
  useEffect(() => void bringMe(), [])
  return (
    <div className="prefs">
      <nav aria-label="Account">
        {PAGES.map(([to, name, icon]) => <button key={to} type="button" aria-current={at === to || undefined} onClick={() => setAt(to)}><Icon of={icon} />{name}</button>)}
      </nav>
      {/* each starts at its top, and with nothing typed in it */}
      <div className="pref" key={at}>
        {at === 'account' ? <Account /> : at === 'password' ? <Password onAccount={() => setAt('account')} /> : at === 'devices' ? <Devices /> : <Apps />}
      </div>
    </div>
  )
}
