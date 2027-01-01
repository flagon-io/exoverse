import type { Metadata } from 'next'
import { Phone } from '@/ui/pages/Phone'

export const metadata: Metadata = { title: 'Send something' }
export default function Page() {
  return <Phone />
}
