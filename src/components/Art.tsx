import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'

/* ------------------------------------------------------------------ */
/* Wordmark: "mitti" drawn from arches, slabs and circles, like a kiln */
/* ------------------------------------------------------------------ */

const arch = (x: number) =>
  `M${x} 145A145 145 0 0 1 ${x + 290} 145V320H${x + 180}V145A35 35 0 0 0 ${x + 110} 145V320H${x}Z`

export function Wordmark({ className, title = 'Mitti' }: { className?: string; title?: string }) {
  return (
    <svg className={className} viewBox="0 -150 1270 470" role="img" aria-label={title} fill="currentColor">
      {/* m */}
      <path d={arch(0)} />
      <path d={arch(180)} />
      {/* i */}
      <rect x="520" y="0" width="110" height="320" />
      <circle cx="575" cy="-92" r="56" />
      {/* t */}
      <rect x="720" y="-84" width="110" height="404" />
      <rect x="680" y="0" width="190" height="100" />
      {/* t */}
      <rect x="960" y="-84" width="110" height="404" />
      <rect x="920" y="0" width="190" height="100" />
      {/* i */}
      <rect x="1160" y="0" width="110" height="320" />
      <circle cx="1214" cy="-92" r="56" />
    </svg>
  )
}

/* ------------------------------------------------------------------ */
/* Line illustrations: precise outline drawings of thrown vessels      */
/* ------------------------------------------------------------------ */

type Pt = [number, number]
/** A half-profile point: [radius, height above the foot]. */
type Prof = [number, number]

const f = (n: number) => n.toFixed(1)

/** Smooth curve through points (Catmull-Rom converted to cubic Bézier). */
function curve(p: Pt[], closed = false): string {
  const pts = closed ? [...p, p[0], p[1], p[2]] : p
  const at = (i: number) => pts[Math.max(0, Math.min(pts.length - 1, i))]
  let d = `M${f(pts[0][0])} ${f(pts[0][1])}`
  const end = closed ? pts.length - 2 : pts.length - 1
  for (let i = 0; i < end; i++) {
    const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)]
    d += `C${f(p1[0] + (p2[0] - p0[0]) / 6)} ${f(p1[1] + (p2[1] - p0[1]) / 6)} ${f(p2[0] - (p3[0] - p1[0]) / 6)} ${f(p2[1] - (p3[1] - p1[1]) / 6)} ${f(p2[0])} ${f(p2[1])}`
  }
  return closed ? d + 'Z' : d
}

/** Points along an ellipse arc (degrees; 0 = right, 90 = front/bottom). */
function arc(cx: number, cy: number, rx: number, ry: number, from: number, to: number, n = 24): Pt[] {
  const out: Pt[] = []
  for (let i = 0; i <= n; i++) {
    const a = ((from + ((to - from) * i) / n) * Math.PI) / 180
    out.push([cx + rx * Math.cos(a), cy + ry * Math.sin(a)])
  }
  return out
}

const ellipse = (cx: number, cy: number, rx: number, ry: number) =>
  `M${f(cx - rx)} ${f(cy)}A${f(rx)} ${f(ry)} 0 1 0 ${f(cx + rx)} ${f(cy)}A${f(rx)} ${f(ry)} 0 1 0 ${f(cx - rx)} ${f(cy)}Z`

/** Ellipse squash used for every rim, foot and band: a slightly high eye level. */
const TILT = 0.2

interface Vessel {
  /** silhouette, filled with the page colour so nearer pieces hide farther ones */
  mask: string
  lines: string[]
}

/**
 * Builds a thrown vessel from its half-profile, mirrored around `cx`, standing on `baseY`.
 * `bands` are heights (0–1 of the total) where a throwing ring or glaze line wraps the front.
 */
function vessel(cx: number, baseY: number, profile: Prof[], bands: number[] = [], open = true): Vessel {
  const top = profile[profile.length - 1]
  const H = top[1]
  const right: Pt[] = profile.map(([r, h]) => [cx + r, baseY - h])
  const left: Pt[] = profile.map(([r, h]) => [cx - r, baseY - h])
  const foot = profile[0][0]
  const rimY = baseY - H
  const radiusAt = (h: number) => {
    for (let i = 1; i < profile.length; i++) {
      const [r0, h0] = profile[i - 1]
      const [r1, h1] = profile[i]
      if (h <= h1) return r0 + ((r1 - r0) * (h - h0)) / (h1 - h0 || 1)
    }
    return top[0]
  }
  const lines = [
    curve(left),
    curve(right),
    curve(arc(cx, baseY, foot, foot * TILT, 180, 0, 16).reverse()),
    open ? ellipse(cx, rimY, top[0], top[0] * TILT) : curve(arc(cx, rimY, top[0], top[0] * TILT, 0, 180, 16)),
    ...bands.map((t) => {
      const h = t * H
      const r = radiusAt(h)
      return curve(arc(cx, baseY - h, r, r * TILT, 4, 176, 18))
    }),
  ]
  const outline: Pt[] = [
    ...[...left].reverse(),
    ...arc(cx, baseY, foot, foot * TILT, 180, 0, 12).slice(1, -1),
    ...right,
    ...arc(cx, rimY, top[0], top[0] * TILT, 360, 180, 12).slice(1, -1),
  ]
  return { mask: `M${outline.map(([x, y]) => `${f(x)} ${f(y)}`).join('L')}Z`, lines }
}

/** Reveals children once scrolled into view (adds `is-in`). */
function useInView<T extends Element>() {
  const ref = useRef<T>(null)
  const [inView, setInView] = useState(() => typeof window !== 'undefined' && !('IntersectionObserver' in window))
  useEffect(() => {
    const el = ref.current
    if (!el || !('IntersectionObserver' in window)) return
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true)
          io.disconnect()
        }
      },
      { threshold: 0.3 },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])
  return [ref, inView] as const
}

interface LineArtProps {
  className?: string
  label?: string
}

/** Draws groups back to front; each group's mask hides the lines behind it. */
function LineArt({ viewBox, groups, className, label }: LineArtProps & { viewBox: string; groups: (Vessel | string[])[] }) {
  const [ref, inView] = useInView<SVGSVGElement>()
  const vessels: Vessel[] = groups.map((g) => (Array.isArray(g) ? { mask: '', lines: g } : g))
  // index of each group's first line, so the stagger runs through the whole drawing
  const starts = vessels.map((_, i) => vessels.slice(0, i).reduce((t, v) => t + v.lines.length, 0))
  return (
    <svg
      ref={ref}
      className={`lineart ${inView ? 'is-in' : ''} ${className ?? ''}`}
      viewBox={viewBox}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      {vessels.map((v, gi) => {
        return (
          <g key={gi}>
            {v.mask && <path className="mask" d={v.mask} />}
            {v.lines.map((d, i) => (
              <path key={i} className="line" d={d} pathLength={1} style={{ transitionDelay: `${(starts[gi] + i) * 55}ms` }} />
            ))}
          </g>
        )
      })}
    </svg>
  )
}

/** Still life: a tall bottle, a moon jar and a wide bowl on a table edge. */
export function StillLife(props: LineArtProps) {
  const bottle = vessel(206, 392, [[30, 0], [46, 10], [60, 52], [61, 104], [50, 152], [26, 188], [15, 214], [14, 268], [19, 282]], [0.12, 0.42])
  const jar = vessel(104, 404, [[24, 0], [42, 12], [60, 52], [62, 92], [48, 126], [30, 140], [31, 150]], [0.55])
  const bowl = vessel(238, 430, [[30, 0], [34, 5], [56, 22], [74, 40], [84, 56]], [0.3])
  return (
    <LineArt
      viewBox="20 90 320 370"
      groups={[[`M30 432H330`], bottle, jar, bowl]}
      {...props}
    />
  )
}

/** A dipped jug: unglazed foot, a wavy glaze line, pulled spout and strap handle. */
export function Jug(props: LineArtProps) {
  const cx = 140
  const base = 278
  const body = vessel(cx, base, [[40, 0], [50, 10], [66, 58], [68, 108], [56, 158], [44, 186], [47, 204]], [], true)
  const rimY = base - 204
  const glaze: Pt[] = []
  for (let i = 0; i <= 24; i++) {
    const a = ((6 + (168 * i) / 24) * Math.PI) / 180
    const y = base - 70 + 13.6 * Math.sin(a) + 5 * Math.sin(i * 0.9)
    glaze.push([cx + 66.5 * Math.cos(a), y])
  }
  const spout = curve([[cx - 38, rimY - 8.5], [cx - 54, rimY - 9], [cx - 68, rimY - 13], [cx - 58, rimY - 2], [cx - 47, rimY + 6]])
  const handleOut = curve([[cx + 46, rimY + 14], [cx + 86, rimY + 22], [cx + 104, rimY + 62], [cx + 92, rimY + 112], [cx + 64, rimY + 140]])
  const handleIn = curve([[cx + 47, rimY + 30], [cx + 78, rimY + 36], [cx + 88, rimY + 64], [cx + 80, rimY + 104], [cx + 63, rimY + 122]])
  return <LineArt viewBox="40 40 230 260" groups={[body, [curve(glaze), spout, handleOut, handleIn]]} {...props} />
}

/** Cup and saucer, with one curl of steam. */
export function CupSaucer(props: LineArtProps) {
  const cx = 92
  const saucerY = 150
  const cup = vessel(cx, saucerY - 6, [[24, 0], [28, 4], [42, 34], [49, 66]], [0.82])
  const handleOut = curve([[cx + 45, saucerY - 58], [cx + 66, saucerY - 58], [cx + 70, saucerY - 40], [cx + 56, saucerY - 26], [cx + 38, saucerY - 22]])
  const handleIn = curve([[cx + 44, saucerY - 49], [cx + 58, saucerY - 49], [cx + 59, saucerY - 38], [cx + 50, saucerY - 31], [cx + 40, saucerY - 30]])
  const saucer = [
    ellipse(cx, saucerY, 82, 82 * TILT),
    ellipse(cx, saucerY, 44, 44 * TILT),
    curve(arc(cx, saucerY + 5, 80, 80 * TILT, 8, 172, 18)),
  ]
  const steam = curve([[cx - 4, 64], [cx - 14, 50], [cx + 2, 34], [cx - 6, 18], [cx + 4, 4]])
  return <LineArt viewBox="0 0 184 176" groups={[saucer, cup, [handleOut, handleIn, steam]]} {...props} />
}

/** A cylinder being thrown on a wheel, with splash pan and three throwing rings. */
export function Wheel(props: LineArtProps) {
  const cx = 110
  const headY = 214
  const pot = vessel(cx, headY - 4, [[38, 0], [37, 30], [34, 74], [35, 108], [38, 118]], [0.25, 0.5, 0.75])
  const wheel = [
    curve(arc(cx, 236, 104, 104 * TILT, 0, 180)),
    `M${cx - 104} 236V250M${cx + 104} 236V250`,
    curve(arc(cx, 250, 104, 104 * TILT, 0, 180)),
    ellipse(cx, headY, 72, 72 * TILT),
    curve(arc(cx, headY + 8, 72, 72 * TILT, 0, 180)),
    `M${cx - 72} ${headY}V${headY + 8}M${cx + 72} ${headY}V${headY + 8}`,
    `M${cx} ${250 + 104 * TILT}V292M${cx - 40} 292H${cx + 40}`,
  ]
  return <LineArt viewBox="0 60 220 240" groups={[wheel, pot]} {...props} />
}

/* ------------------------------------------------------------------ */
/* Headline helper: letters wrapped in {braces} are set in italic      */
/* ------------------------------------------------------------------ */

export function Wob({ children }: { children: string }): ReactNode {
  const parts = children.split(/(\{[^}]+\})/g)
  return parts.map((part, i) => (part.startsWith('{') ? <em key={i}>{part.slice(1, -1)}</em> : part))
}

/** Fades content up once it scrolls into view. */
export function Reveal({ children, className, as: Tag = 'div' }: { children: ReactNode; className?: string; as?: 'div' | 'section' }) {
  const [ref, inView] = useInView<HTMLDivElement>()
  return (
    <Tag ref={ref} className={`reveal ${inView ? 'is-in' : ''} ${className ?? ''}`}>
      {children}
    </Tag>
  )
}
