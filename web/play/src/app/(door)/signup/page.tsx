import type { Metadata } from 'next'
import { SignUp } from '@/ui/door/Doorway'
import { Agree } from '@/ui/door/Servers'

export const metadata: Metadata = { title: 'Create account' }
export default function Page() {
  return <><SignUp /><Agree /></>
}
