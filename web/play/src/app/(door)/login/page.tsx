import type { Metadata } from 'next'
import { SignIn } from '@/ui/door/Doorway'

export const metadata: Metadata = { title: 'Sign in' }
export default function Page() {
  return <SignIn />
}
