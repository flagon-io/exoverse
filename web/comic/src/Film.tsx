'use client'

import { type CSSProperties, useEffect, useRef } from 'react'
import { picture } from './format'

/**
 * A moment that goes on forever. The still lies under it, so there is always something to see: while it loads, on a phone that saves
 * its battery, and for whoever would rather that nothing moves. It only runs while one can see it.
 */
export default function Film({ name, small, alt = '', first = false, on = true, className = '', style, still = name, pics = '/film/' }: { style?: CSSProperties; name: string; /** Where the pictures and films are. */ pics?: string; /** A lighter one, for phones. */ small?: string; alt?: string; /** On the first screen: don't wait with it. */ first?: boolean; /** Whether it is its turn. */ on?: boolean; className?: string; still?: string }) {
  const video = useRef<HTMLVideoElement>(null)
  useEffect(() => {
    const v = video.current!
    const calm = matchMedia('(prefers-reduced-motion: reduce)')
    let near = false
    const go = () => {
      if (!on || !near || calm.matches) return v.pause()
      if (!v.currentSrc) {
        const file = small && innerWidth < 768 ? small : name
        for (const [end, type] of [['webm', 'video/webm; codecs="av01.0.08M.08"'], ['mp4', 'video/mp4']] as const) v.append(Object.assign(document.createElement('source'), { src: `${pics}${file}.${end}`, type }))
        v.load()
      }
      v.play().catch(() => {})
    }
    const shown = () => { v.style.opacity = '1' }
    v.addEventListener('playing', shown)
    const seen = new IntersectionObserver(([e]) => { near = e!.isIntersecting; go() }, { rootMargin: '15% 0%' })
    seen.observe(v)
    calm.addEventListener('change', go)
    return () => { seen.disconnect(); calm.removeEventListener('change', go); v.removeEventListener('playing', shown); v.pause() }
  }, [name, small, on, pics])
  return (
    <div className={`comic-film ${className}`} style={style}>
      <img src={picture(pics, still)} alt={alt} loading={first ? 'eager' : 'lazy'} fetchPriority={first ? 'high' : 'auto'} />
      <video ref={video} muted loop playsInline preload="none" aria-hidden />
    </div>
  )
}
