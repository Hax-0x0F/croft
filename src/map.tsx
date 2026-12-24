import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, ChevronDown, ChevronUp, Maximize, Minus, Plus } from 'lucide-react'
import { createContext, useContext, useEffect, useId, useRef, useState, type FocusEvent, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react'
import { GiveWay } from './screen'
import { SideFoot, SidePanel, useColumn, type SideAction } from './side'
import { useTexts } from './texts'
import { Tipped } from './tip'
import type { Action, Tone } from './types'
import { BenchHead } from './work'

/** The live-object screen: a map in its box, and the right column that says what is going on and what can be done.
 *  In a narrow window the column is a sheet at the bottom; its title and actions are always in view. @beta */
export function MapScreen({ title, tools, side, children }: {
  title: string; tools?: ReactNode; children: ReactNode
  side: { title: string; status?: ReactNode; back?: { label: string; onPress: () => void }; action?: Action
    /** Beside the main button, in one row. What does not fit goes to a "More" menu. */
    actions?: readonly SideAction[]; children: ReactNode }
}) {
  const t = useTexts()
  const [open, setOpen] = useState(false)
  const { action, actions = [] } = side
  const screen = useRef<HTMLDivElement>(null)
  useColumn(screen, 'map')
  return (
    <div className="croft-map" ref={screen}>
      <BenchHead title={title}>{tools}</BenchHead>
      {children}
      <SidePanel
        title={side.title} status={side.status} back={side.back} open={open} foot={(action || actions.length > 0) && <SideFoot primary={action} actions={actions} />}
        end={(
          <button type="button" className="croft-icon croft-panel-fold" aria-label={open ? t.collapse : t.expand} aria-expanded={open} onClick={() => setOpen(!open)}>
            {open ? <ChevronDown size={20} aria-hidden /> : <ChevronUp size={20} aria-hidden />}
          </button>
        )}
      >{side.children}</SidePanel>
    </div>
  )
}

export type Point = readonly [x: number, y: number]
const Scale = createContext(1)
type View = { x: number; y: number; k: number }

/** Drag, wheel, pinch and buttons move the view; a drag never selects. Labels keep their size at any zoom.
 *  `width` and `height` are the map's own units. @beta */
export function MapCanvas({ label, width, height, children }: {
  label: string; width: number; height: number; children: ReactNode
}) {
  const t = useTexts()
  const box = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ w: 0, h: 0 })
  const [moved, setMoved] = useState<View>()
  const pointers = useRef(new Map<number, Point>())
  const dragged = useRef(false)

  // The right margin is wider, so the zoom buttons cover no part of the fitted map.
  const fitK = Math.max(0.01, Math.min((size.w - 92) / width, (size.h - 48) / height))
  const view = moved ?? { k: fitK, x: 20 + (size.w - 92 - width * fitK) / 2, y: (size.h - height * fitK) / 2 }
  const zoom = (factor: number, cx = size.w / 2, cy = size.h / 2) => setMoved((m) => {
    const v = m ?? view
    const k = Math.min(fitK * 8, Math.max(fitK * 0.7, v.k * factor))
    return { k, x: cx - ((cx - v.x) * k) / v.k, y: cy - ((cy - v.y) * k) / v.k }
  })
  const zoomRef = useRef(zoom)
  useEffect(() => { zoomRef.current = zoom })
  useEffect(() => {
    const el = box.current!
    const observer = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }))
    observer.observe(el)
    // React's wheel listener is passive, so it could not stop the page from scrolling.
    const wheel = (e: WheelEvent) => {
      e.preventDefault()
      const r = el.getBoundingClientRect()
      zoomRef.current(Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.002)), e.clientX - r.left, e.clientY - r.top)
    }
    el.addEventListener('wheel', wheel, { passive: false })
    return () => { observer.disconnect(); el.removeEventListener('wheel', wheel) }
  }, [])

  const pan = (dx: number, dy: number) => setMoved((m) => { const v = m ?? view; return { ...v, x: v.x + dx, y: v.y + dy } })
  // A place reached with the keyboard comes into view (WCAG 2.4.11).
  const reveal = (e: FocusEvent) => {
    const el = box.current!
    if (!e.target.matches(':focus-visible') || !e.target.closest('svg')) return
    el.scrollTo(0, 0)
    const [r, a] = [el.getBoundingClientRect(), e.target.getBoundingClientRect()]
    const [x, y] = [a.x + a.width / 2 - r.x, a.y + a.height / 2 - r.y]
    if (x < 0 || y < 0 || x > r.width || y > r.height) pan(r.width / 2 - x, r.height / 2 - y)
  }

  const down = (e: PointerEvent) => {
    if (e.button !== 0) return
    if (pointers.current.size === 0) dragged.current = false
    pointers.current.set(e.pointerId, [e.clientX, e.clientY])
  }
  const move = (e: PointerEvent) => {
    const old = pointers.current.get(e.pointerId)
    if (!old) return
    const [dx, dy] = [e.clientX - old[0], e.clientY - old[1]]
    if (!dragged.current && Math.hypot(dx, dy) < 5) return
    if (!dragged.current) { dragged.current = true; box.current!.setPointerCapture(e.pointerId) }
    const other = [...pointers.current].find(([id]) => id !== e.pointerId)?.[1]
    pointers.current.set(e.pointerId, [e.clientX, e.clientY])
    if (other) {
      const r = box.current!.getBoundingClientRect()
      const before = Math.hypot(old[0] - other[0], old[1] - other[1])
      const after = Math.hypot(e.clientX - other[0], e.clientY - other[1])
      if (before > 0) zoom(after / before, (e.clientX + other[0]) / 2 - r.left, (e.clientY + other[1]) / 2 - r.top)
    } else pan(dx, dy)
  }
  const up = (e: PointerEvent) => { pointers.current.delete(e.pointerId) }
  return (
    <div
      className="croft-canvas" ref={box} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onPointerLeave={up} onFocus={reveal}
      onClickCapture={(e) => { if (dragged.current && e.detail > 0) { e.stopPropagation(); dragged.current = false } }}
    >
      <svg role="group" aria-label={label} width={size.w} height={size.h}>
        <g transform={`translate(${view.x} ${view.y}) scale(${view.k})`}><Scale value={view.k}>{children}</Scale></g>
      </svg>
      <div className="croft-canvas-tools">
        {/* The same as dragging, for those who cannot drag (WCAG 2.5.7). */}
        {moved && ([[t.left, ArrowLeft, 1, 0], [t.right, ArrowRight, -1, 0], [t.up, ArrowUp, 0, 1], [t.down, ArrowDown, 0, -1]] as const).map(([name, Icon, x, y]) => (
          <button key={name} type="button" className="croft-icon" aria-label={name} onClick={() => pan(x * size.w * 0.3, y * size.h * 0.3)}><Icon size={18} aria-hidden /></button>
        ))}
        <button type="button" className="croft-icon" aria-label={t.zoomIn} onClick={() => zoom(1.4)}><Plus size={18} aria-hidden /></button>
        <button type="button" className="croft-icon" aria-label={t.zoomOut} onClick={() => zoom(1 / 1.4)}><Minus size={18} aria-hidden /></button>
        <Tipped text={!moved && t.wholeMap} side="left">
          <button type="button" className="croft-icon" aria-label={t.fit} aria-disabled={!moved || undefined} onClick={() => setMoved(undefined)}><Maximize size={18} aria-hidden /></button>
        </Tipped>
      </div>
    </div>
  )
}

/** Draws its children at screen size, at a point of the map. */
function Fixed({ at, turn = 0, size = 1, children }: { at: Point; turn?: number; size?: number; children: ReactNode }) {
  return <g transform={`translate(${at[0]} ${at[1]}) scale(${size / useContext(Scale)}) rotate(${turn})`}>{children}</g>
}
const path = (points: readonly Point[], close = false) => `M${points.map((p) => p.join(' ')).join('L')}${close ? 'Z' : ''}`
const press = (run?: () => void) => (e: KeyboardEvent) => { if (run && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); run() } }

/** A place that can be chosen, such as a room. `shade` tells neighbours apart; the choice also has an edge and,
 *  with `order`, a number, so it does not hang on colour. @beta */
export function MapArea({ label, points, labelAt, selected, order, shade, onToggle }: {
  label: string; points: readonly Point[]; labelAt: Point; selected: boolean; order?: number; shade?: 1 | 2 | 3 | 4 | 5 | 6; onToggle?: () => void
}) {
  const id = useId()
  const text = order ? `${order}. ${label}` : label
  const xs = points.map((p) => p[0])
  // A label wider than its room would run into the next one.
  const named = (Math.max(...xs) - Math.min(...xs)) * useContext(Scale) > text.length * 7.4
  return (
    <g className="croft-area" data-shade={shade} role="checkbox" aria-checked={selected} aria-disabled={!onToggle || undefined} aria-label={label} tabIndex={onToggle ? 0 : -1} onClick={onToggle} onKeyDown={press(onToggle)}>
      <clipPath id={id}><path d={path(points, true)} /></clipPath>
      <path d={path(points, true)} clipPath={`url(#${id})`} />
      {named && <Fixed at={labelAt}><text className="croft-map-label" dy="0.35em">{text}</text></Fixed>}
    </g>
  )
}
/** `outer` walls are heavier than those between rooms. @beta */
export function MapWall({ points, outer }: { points: readonly Point[]; outer?: boolean }) {
  return <path className="croft-wall" data-outer={outer || undefined} d={path(points, outer)} />
}
/** @beta */
export function MapTrail({ points }: { points: readonly Point[] }) {
  return points.length > 1 ? <path className="croft-trail" d={path(points)} /> : null
}
/** The device itself. `heading` in degrees, 0 points right. @beta */
export function MapDevice({ at, heading, label, active }: {
  at: Point; heading: number; label: string
  /** Working now: a ring spreads from it. Required, so that a map never shows a working device as idle. */
  active: boolean
}) {
  return (
    <Fixed at={at} turn={heading}>
      <g className="croft-device" role="img" aria-label={label}>{active && <circle className="croft-ring" r="13" />}<circle className="croft-device-body" r="13" /><path d="M5 -8A9.5 9.5 0 0 1 5 8" /><circle r="3.5" cx="-2" /></g>
    </Fixed>
  )
}
/** Where the device lives. `heading` points away from the wall. @beta */
export function MapDock({ at, heading, label }: { at: Point; heading: number; label: string }) {
  return <Fixed at={at} turn={heading}><rect className="croft-dock" role="img" aria-label={label} x="-5" y="-15" width="10" height="30" rx="2" /></Fixed>
}
/** `tone` is required here and on `MapNode`: the map does not say that something works unless the app said so. @beta */
export function MapLink({ from, to, tone }: { from: Point; to: Point; tone: Tone }) {
  const mid = (from[1] + to[1]) / 2
  return <path className="croft-link" data-tone={tone} d={`M${from.join(' ')}C${from[0]} ${mid} ${to[0]} ${mid} ${to.join(' ')}`} />
}
/** One device of many. When the map is small, only labels of problems and of the chosen node stay. @beta */
export function MapNode({ at, label, icon, tone, state, selected, onSelect }: {
  at: Point; label: string; icon: ReactNode; tone: Tone; state: string; selected: boolean; onSelect: () => void
}) {
  const problem = tone === 'bad' || tone === 'warn'
  const scale = useContext(Scale)
  const named = scale > 0.55 || selected || problem
  // The column says what the node is, so help gives it its place back.
  const giveWay = useContext(GiveWay)
  const select = () => { onSelect(); giveWay() }
  return (
    <Fixed at={at} size={Math.min(1, Math.max(0.6, scale / 0.5))}>
      <g className="croft-node" role="button" aria-pressed={selected} aria-label={`${label}, ${state}`} data-tone={tone} tabIndex={0} onClick={select} onKeyDown={press(select)}>
        <rect x="-20" y="-20" width="40" height="40" rx="9" />
        <g transform="translate(-10 -10)">{icon}</g>
        {problem && (tone === 'bad'
          ? <g className="croft-node-mark"><rect x="11" y="-29" width="18" height="18" rx="4" /><path d="M16 -24l8 8M24 -24l-8 8" /></g>
          : <g className="croft-node-mark"><path className="croft-node-warn" d="M20 -31L31 -11H9Z" /><path d="M20 -24v6M20 -14.5v.1" /></g>)}
        {named && <text className="croft-map-label" y="37">{label}</text>}
      </g>
    </Fixed>
  )
}
