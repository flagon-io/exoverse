import type { Metadata } from 'next'
import { Forgot } from '@/ui/door/Doorway'

export const metadata: Metadata = { title: 'Forgot your password?' }
export default function Page() {
  return <Forgot />
}
