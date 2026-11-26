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
/* Hand-drawn line characters                                          */
/* ------------------------------------------------------------------ */

type Pt = [number, number]

/** Small deterministic PRNG so every render draws the same wobble. */
function rng(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 4294967296 - 0.5
  }
}

/** Turns a point list into a slightly shaky, smooth pen line (Catmull-Rom to cubic Bézier). */
function pen(points: Pt[], closed = false, seed = 1, shake = 1.6): string {
  const r = rng(seed)
  const p = points.map(([x, y]) => [x + r() * shake, y + r() * shake] as Pt)
  if (closed) p.push(p[0], p[1], p[2])
  const at = (i: number) => p[Math.max(0, Math.min(p.length - 1, i))]
  let d = `M${p[0][0].toFixed(1)} ${p[0][1].toFixed(1)}`
  const end = closed ? p.length - 2 : p.length - 1
  for (let i = 0; i < end; i++) {
    const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)]
    const c1: Pt = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6]
    const c2: Pt = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6]
    d += `C${c1[0].toFixed(1)} ${c1[1].toFixed(1)} ${c2[0].toFixed(1)} ${c2[1].toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`
  }
  return d
}

/** Points along an ellipse arc (angles in degrees, 0 = right, 90 = down). */
function oval(cx: number, cy: number, rx: number, ry: number, from = 0, to = 360, n = 20): Pt[] {
  const out: Pt[] = []
  for (let i = 0; i <= n; i++) {
    const a = ((from + ((to - from) * i) / n) * Math.PI) / 180
    out.push([cx + rx * Math.cos(a), cy + ry * Math.sin(a)])
  }
  return out
}

/** Straight edges with extra in-between points so the pen wobble reads as hand-drawn. */
function edges(pts: Pt[], closed = false, steps = 3): Pt[] {
  const list = closed ? [...pts, pts[0]] : pts
  const out: Pt[] = []
  for (let i = 0; i < list.length - 1; i++) {
    const [a, b] = [list[i], list[i + 1]]
    for (let s = 0; s < steps; s++) out.push([a[0] + ((b[0] - a[0]) * s) / steps, a[1] + ((b[1] - a[1]) * s) / steps])
  }
  if (!closed) out.push(list[list.length - 1])
  return out
}

function rotate(pts: Pt[], deg: number, [cx, cy]: Pt): Pt[] {
  const a = (deg * Math.PI) / 180
  return pts.map(([x, y]) => [cx + (x - cx) * Math.cos(a) - (y - cy) * Math.sin(a), cy + (x - cx) * Math.sin(a) + (y - cy) * Math.cos(a)])
}

/** A face: two eyes and a mouth. `mood` picks the expression. */
function face(cx: number, cy: number, mood: 'happy' | 'sleepy' | 'wink' | 'calm', s = 1): string[] {
  const e = 11 * s
  const left = cx - e * 1.6
  const right = cx + e * 1.6
  const out: string[] = []
  if (mood === 'sleepy') {
    out.push(pen(oval(left, cy, e * 0.8, e * 0.5, 0, 180, 6), false, 11))
    out.push(pen(oval(right, cy, e * 0.8, e * 0.5, 0, 180, 6), false, 12))
  } else if (mood === 'wink') {
    out.push(pen(oval(left, cy, e * 0.7, e * 0.55, 0, 360, 10), true, 13))
    out.push(pen(oval(left + 2, cy + 1, e * 0.18, e * 0.18, 0, 360, 6), true, 14, 0.4))
    out.push(pen([[right - e * 0.8, cy], [right, cy - e * 0.3], [right + e * 0.8, cy]], false, 15))
  } else {
    // diamond eyes with pupils, after the little kiln-stamp faces
    for (const [x, k] of [[left, 16], [right, 17]] as const) {
      out.push(pen(edges([[x - e * 0.8, cy], [x, cy - e * 0.55], [x + e * 0.8, cy], [x, cy + e * 0.55]], true, 2), true, k, 0.8))
      out.push(pen(oval(x + 1, cy, e * 0.2, e * 0.2, 0, 360, 6), true, k + 9, 0.3))
    }
  }
  const m = cy + e * 1.7
  if (mood === 'calm') out.push(pen([[cx - e, m], [cx, m + 1], [cx + e, m - 2]], false, 18))
  else out.push(pen(oval(cx, m - e * 0.6, e * 1.1, e * 0.75, 25, 155, 8), false, 19))
  return out
}

interface SketchProps {
  className?: string
  label?: string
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
      { threshold: 0.25 },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])
  return [ref, inView] as const
}

function Sketch({ viewBox, paths, className, label }: SketchProps & { viewBox: string; paths: string[] }) {
  const [ref, inView] = useInView<SVGSVGElement>()
  return (
    <svg
      ref={ref}
      className={`sketch ${inView ? 'is-in' : ''} ${className ?? ''}`}
      viewBox={viewBox}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      {paths.map((d, i) => (
        <path key={i} d={d} pathLength={1} style={{ transitionDelay: `${i * 70}ms` }} />
      ))}
    </svg>
  )
}

/** A bottle balancing a cup on its head, standing in a bowl on two legs. */
export function StackFigure(props: SketchProps) {
  const cup = rotate(edges([[118, 70], [176, 70], [170, 128], [124, 128]], true, 3), -12, [147, 100])
  const handle = rotate(oval(182, 98, 17, 17, -80, 90, 9), -12, [147, 100])
  const paths = [
    // bowl on legs
    pen(oval(150, 318, 124, 76, 0, 180, 18), false, 3),
    pen(edges([[24, 318], [276, 318]], false, 6), false, 4),
    pen(edges([[112, 392], [96, 446]], false, 3), false, 5),
    pen(edges([[190, 392], [206, 446]], false, 3), false, 6),
    // bottle
    pen([[131, 182], ...oval(150, 250, 66, 66, 252, 288 + 360 - 72, 22), [169, 182]], false, 7),
    pen(edges([[131, 184], [128, 140], [172, 140], [169, 184]], false, 3), false, 8),
    pen(oval(150, 140, 26, 8, 0, 360, 12), true, 9),
    ...face(150, 240, 'happy'),
    // cup on top
    pen(cup, true, 21),
    pen(handle, false, 22),
  ]
  return <Sketch viewBox="0 30 300 430" paths={paths} {...props} />
}

/** A round teapot with a lid knob and a slightly smug face. */
export function TeapotFigure(props: SketchProps) {
  const paths = [
    pen(oval(150, 170, 92, 70, 0, 360, 24), true, 31),
    pen([[64, 150], [36, 128], [20, 92], [12, 80], [28, 86], [44, 112], [70, 136]], false, 32),
    pen(oval(236, 170, 30, 40, -75, 85, 10), false, 33),
    pen(oval(150, 104, 48, 12, 180, 360, 10), false, 34),
    pen(oval(150, 86, 12, 12, 0, 360, 8), true, 35),
    pen(edges([[96, 236], [204, 236]], false, 5), false, 36),
    ...face(150, 165, 'wink', 1.1),
    pen([[230, 60], [238, 44], [230, 28], [238, 12]], false, 37),
    pen([[256, 70], [264, 54], [256, 38]], false, 38),
  ]
  return <Sketch viewBox="0 0 300 250" paths={paths} {...props} />
}

/** A sleepy mug with steam. */
export function MugFigure(props: SketchProps) {
  const paths = [
    pen(edges([[40, 50], [130, 50], [126, 150], [44, 150]], true, 4), true, 41),
    pen(oval(130, 98, 26, 28, -85, 85, 10), false, 42),
    pen(oval(130, 98, 12, 14, -80, 80, 8), false, 43),
    ...face(85, 92, 'sleepy', 0.9),
    pen([[70, 38], [62, 24], [72, 10], [64, -4]], false, 44),
    pen([[98, 38], [90, 24], [100, 10]], false, 45),
    pen(edges([[24, 160], [176, 160]], false, 5), false, 46),
  ]
  return <Sketch viewBox="0 -10 190 180" paths={paths} {...props} />
}

/** A vase-headed potter carrying a stack of plates up a stair. */
export function PotterFigure(props: SketchProps) {
  const paths = [
    // head: little jar
    pen([[86, 34], ...oval(96, 62, 24, 26, 245, 295 + 360 - 50, 16), [106, 34]], false, 51),
    pen(oval(96, 32, 12, 4, 0, 360, 8), true, 52),
    ...face(96, 60, 'calm', 0.55),
    // body: tall bottle
    pen(edges([[78, 96], [70, 210], [122, 210], [114, 96]], true, 4), true, 53),
    // arm lifting plates
    pen([[114, 112], [150, 96], [168, 70]], false, 54),
    pen(oval(170, 60, 34, 7, 0, 360, 12), true, 55),
    pen(oval(170, 48, 30, 6, 0, 360, 12), true, 56),
    pen(oval(170, 37, 26, 5, 0, 360, 12), true, 57),
    // legs
    pen(edges([[82, 210], [74, 278]], false, 3), false, 58),
    pen(edges([[110, 210], [128, 276]], false, 3), false, 59),
    // stair
    pen(edges([[0, 236], [40, 236], [40, 256], [60, 256], [60, 276], [80, 276], [80, 292], [0, 292]], false, 2), false, 60),
  ]
  return <Sketch viewBox="-4 20 214 280" paths={paths} {...props} />
}

/* ------------------------------------------------------------------ */
/* Headline helper: letters wrapped in {braces} are set in italic      */
/* ------------------------------------------------------------------ */

export function Wob({ children }: { children: string }): ReactNode {
  const parts = children.split(/(\{[^}]+\})/g)
  return parts.map((part, i) =>
    part.startsWith('{') ? <em key={i}>{part.slice(1, -1)}</em> : part,
  )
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
