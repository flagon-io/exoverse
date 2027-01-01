import type { Metadata } from 'next'
import { Followups } from '@/ui/pages/Followups'

export const metadata: Metadata = { title: 'Follow-ups' }
export default function Page() {
  return <Followups />
}
