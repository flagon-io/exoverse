'use client'
import { useSyncExternalStore } from 'react'

const never = () => () => {}
/**
 * A line of script that runs before a page is first drawn. It is only in the page as it came over the line, where the browser runs it; whoever
 * comes from another page of ours gets none, since a browser would not run it then, and React says so.
 */
export function Early({ run }: { run: string }) {
  const loaded = useSyncExternalStore(never, () => false, () => true)
  return loaded ? <script dangerouslySetInnerHTML={{ __html: run }} /> : null
}
