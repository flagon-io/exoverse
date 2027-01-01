import type { Metadata } from 'next'
import { Ask } from '@/ui/door/connect/Ask'
import '@/app/connect.css'

export const metadata: Metadata = { title: 'Connect an app' }
export default function Page() {
  return <div className="asking"><Ask /></div>
}
