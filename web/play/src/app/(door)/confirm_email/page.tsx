import type { Metadata } from 'next'
import { Confirm } from '@/ui/door/Doorway'

export const metadata: Metadata = { title: 'Confirm your email' }
export default function Page() {
  return <Confirm />
}
