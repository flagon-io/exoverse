'use client'
import { useEffect, useState } from 'react'
import { findPostcard, postcard } from '@/state/postcard'

/** One's own street as it was the last time, or nothing where this browser has never shown it. */
export function usePostcard() {
  const [at, setAt] = useState(postcard)
  useEffect(() => { if (!at) void findPostcard().then(setAt) }, [at])
  return at
}
// eslint-disable-next-line @next/next/no-img-element -- it comes out of this browser, not off a server
export const Postcard = ({ of }: { of: string }) => <img className="postcard" src={of} alt="" draggable={false} />
