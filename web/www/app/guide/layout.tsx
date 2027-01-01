import type { ReactNode } from 'react'
import Tabs from '@/ui/Tabs'

export default function Guide({ children }: { children: ReactNode }) {
  return <div className="relative"><Tabs />{children}</div>
}
