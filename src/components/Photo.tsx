import type { CSSProperties } from 'react'

interface Props {
  src: string
  alt: string
  className?: string
  /** CSS object-position, e.g. "50% 30%" */
  focus?: string
  /** zoom factor for detail crops */
  zoom?: number
  eager?: boolean
}

/** A cover-fit photo that fills its (aspect-ratio-sized) parent. */
export default function Photo({ src, alt, className, focus, zoom, eager }: Props) {
  const style: CSSProperties = {}
  if (focus) style.objectPosition = focus
  if (zoom) {
    style.transform = `scale(${zoom})`
    style.transformOrigin = focus ?? 'center'
  }
  // Resolve against Vite's base so images also work when the site is served from a sub-path.
  const url = /^(https?:|data:)/.test(src) ? src : import.meta.env.BASE_URL + src.replace(/^\//, '')
  return (
    <img
      className={`photo ${className ?? ''}`}
      src={url}
      alt={alt}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      style={style}
    />
  )
}
