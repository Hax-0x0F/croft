// The widths of the columns of a `DataGrid`: the handles in its header, and what holds the widths on the screen. The
// arithmetic and the memory are in widths.ts, and the rules in docs/lists.md.
import { Menu } from '@base-ui/react/menu'
import { ArrowLeftRight, Minus, Plus, RotateCcw } from 'lucide-react'
import { useContext, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { MenuList } from './overlays'
import { AppName } from './screen'
import { useTexts } from './texts'
import { FLOOR, layout, LEAST, LEAST_REST, readWidths, resize, restOf, STEP, WIDEST_START, writeWidths } from './widths'

type Sized = { header: string; width?: number; fill?: boolean; numeric?: boolean }
/** Whether a column cannot be made narrower, or wider. */
type Ends = { narrowest: boolean; widest: boolean }
const endsOf = (wide: readonly number[], least: readonly number[], i: number): Ends => ({ narrowest: wide[i] < least[i] + 1, widest: wide.every((w, j) => j === i || w < least[j] + 1) })

const cellsOf = (table: HTMLTableElement) => [...table.tHead!.rows[0].cells]
const roomOf = (table: HTMLTableElement) => {
  const box = table.parentElement!
  const style = getComputedStyle(box)
  return Math.floor(box.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight))
}

/** How wide each column is for its whole text, and the least it may be. A value that is never cut, a number, a time or a
 *  state, holds its column at its own width. */
function measure(table: HTMLTableElement, columns: readonly Sized[]) {
  // The box for selecting rows stands before the columns and keeps its width.
  const before = cellsOf(table).length - columns.length
  // Without its widths and limits for a moment, each column is as wide as its longest text. Nothing is painted between.
  table.dataset.measure = ''
  const range = document.createRange()
  const all = cellsOf(table).map((cell) => {
    const wide = cell.getBoundingClientRect().width
    // The name of the column, which stands first in its header cell. The handle beside it takes no room.
    range.setStart(cell, 0)
    range.setEnd(cell, 1)
    const style = getComputedStyle(cell)
    const name = range.getBoundingClientRect().width + parseFloat(style.paddingLeft) + parseFloat(style.paddingRight) + parseFloat(style.borderRightWidth)
    return { wide: Math.ceil(wide), name: Math.ceil(name) }
  })
  delete table.dataset.measure
  const rest = restOf(columns)
  const data = all.slice(before)
  const whole = data.map((_, i) => columns[i].numeric || !!table.querySelector(`:scope > tbody > tr > td:nth-child(${i + before + 1})[data-whole]`))
  // The name of a column stays whole too, as long as the list has room for that: a header has no tip.
  const least = data.map(({ wide, name }, i) => (whole[i] ? wide : Math.min(wide, Math.max(name, i === rest ? LEAST_REST : LEAST))))
  const floor = least.map((w, i) => (whole[i] ? w : Math.min(w, FLOOR)))
  return { natural: data.map((c) => c.wide), least, floor, before, tick: before ? all[0].wide : 0 }
}

/** Internal: the widths of one list. `on`: the list has columns and rows. `rows` and `drawn` say when to measure anew. */
export function useWidths({ table, label, columns, on, rows, drawn }: {
  table: () => HTMLTableElement | null | undefined; label: string; columns: readonly Sized[]; on: boolean; rows: unknown; drawn: number
}) {
  const t = useTexts()
  // The list is named by its app and its label, which it has to have anyway.
  const key = `croft-widths:${useContext(AppName)}:${label}`
  const [kept, setKept] = useState(() => ({ key, own: readWidths(key) }))
  if (kept.key !== key) setKept({ key, own: readWidths(key) })
  const { own } = kept
  const [held, setHeld] = useState(false)
  const [said, setSaid] = useState('')
  const drag = useRef<ReturnType<typeof measure> & { i: number; from: number[]; wide: number[] }>(undefined)
  // Until someone gives a width, the browser lays the table out as it did before there were widths.
  const sized = on && (held || columns.some((c) => c.width !== undefined || own.has(c.header)))
  const rest = restOf(columns)
  const seen = useRef<ReturnType<typeof measure> & { rows: unknown; of: string }>(undefined)

  const lay = () => {
    const el = table()
    if (!el) return
    const cols = [...el.querySelectorAll<HTMLElement>(':scope > colgroup > col')]
    if (!on || (!sized && !drag.current)) return cols.forEach((col) => { col.style.width = '' })
    const of = `${columns.map((c) => c.header).join('\n')}\n${drawn}\n${sized}`
    if (seen.current?.of !== of || seen.current.rows !== rows) seen.current = { ...measure(el, columns), rows, of }
    const { natural, least, floor, before, tick } = seen.current
    const wide = drag.current?.wide ?? layout(columns.map((c, i) => own.get(c.header) ?? c.width ?? Math.min(natural[i], WIDEST_START)), least, roomOf(el) - tick, rest, floor)
    cols.forEach((col, i) => { col.style.width = `${i < before ? tick : wide[i - before]}px` })
  }
  const latest = useRef(lay)
  useLayoutEffect(() => { latest.current = lay; lay() })
  // The list gets narrower and wider with the window and with the right column.
  useEffect(() => {
    const box = sized && table()?.parentElement
    if (!box) return
    const watch = new ResizeObserver(() => latest.current())
    watch.observe(box)
    return () => watch.disconnect()
  }, [sized]) // eslint-disable-line react-hooks/exhaustive-deps

  /** What is on the screen now, from which a change goes on. */
  const begin = () => {
    const el = table()!
    const at = measure(el, columns)
    const from = layout(cellsOf(el).slice(at.before).map((cell) => cell.getBoundingClientRect().width), at.least, roomOf(el) - at.tick, rest, at.floor)
    // In a list too narrow for the least widths, a column that is under its own stays as narrow as it is.
    return { ...at, from, least: at.least.map((w, i) => Math.min(w, from[i])) }
  }
  const keep = (from: readonly number[], wide: readonly number[]) => {
    if (wide.every((w, j) => Math.abs(w - from[j]) < 1)) return false
    // Those of columns that are not on the screen stay, for when they come back. The column that takes what is left has none.
    const next = new Map(own)
    columns.forEach((c, j) => { if (j !== rest) next.set(c.header, Math.round(wide[j])) })
    setKept({ key, own: next })
    writeWidths(key, next)
    return true
  }
  return {
    sized,
    /** What a screen reader hears after a change that was not a drag. */
    said,
    ends: (i: number) => { const { from, least } = begin(); return endsOf(from, least, i) },
    /** Sets column `i` to what `to` says of its width now and of its width for its whole text. */
    change(i: number, to: (now: number, natural: number) => number) {
      const { from, least, natural } = begin()
      const wide = resize(from, least, i, to(from[i], natural[i]))
      if (keep(from, wide)) setSaid(t.columnWidth(columns[i].header, Math.round(wide[i])))
      return endsOf(wide, least, i)
    },
    reset() {
      setKept({ key, own: new Map() })
      writeWidths(key, new Map())
    },
    start(i: number) {
      const at = begin()
      drag.current = { ...at, i, wide: at.from }
      setSaid('')
      setHeld(true)
    },
    move(by: number) {
      const d = drag.current
      if (!d) return
      d.wide = resize(d.from, d.least, d.i, d.from[d.i] + by)
      latest.current()
    },
    /** Lets go of the edge. `back`: as before the drag. */
    end(back?: boolean) {
      const d = drag.current
      if (!d) return
      drag.current = undefined
      if (!back) keep(d.from, d.wide)
      setHeld(false)
    },
  }
}

/** Internal: the edge of a column, over the header. Drag it, press it twice to fit the text, or press it once for the
 *  same moves as buttons, which is the way without dragging (WCAG 2.5.7). The arrows change the width. */
export function Handle({ i, header, widths }: { i: number; header: string; widths: ReturnType<typeof useWidths> }) {
  const t = useTexts()
  const edge = useRef<HTMLButtonElement>(null)
  const [px, setPx] = useState<number>()
  // The menu is open while this says what it can do.
  const [menu, setMenu] = useState<Ends>()
  const [held, setHeld] = useState(false)
  const from = useRef<{ x: number; moved: boolean; open: boolean }>(undefined)
  const wait = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => {
    const cell = edge.current!.parentElement!
    const watch = new ResizeObserver(() => setPx(Math.round(cell.getBoundingClientRect().width)))
    watch.observe(cell, { box: 'border-box' })
    return () => { watch.disconnect(); clearTimeout(wait.current) }
  }, [])
  const stopWaiting = () => { clearTimeout(wait.current); wait.current = undefined }
  const letGo = (back?: boolean) => { setHeld(false); widths.end(back) }
  // Escape takes a drag back. The focus may be anywhere: Safari gives a pressed button none.
  const latest = useRef(letGo)
  useLayoutEffect(() => { latest.current = letGo })
  useEffect(() => {
    if (!held) return
    const escape = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); latest.current(true) } }
    addEventListener('keydown', escape, true)
    return () => removeEventListener('keydown', escape, true)
  }, [held])
  const fit = () => { setMenu(undefined); widths.change(i, (_, natural) => natural) }
  const step = (by: number) => { const ends = widths.change(i, (now) => now + by); setMenu((open) => open && ends) }
  const name = t.columnWidth(header, px)
  return (
    <>
      <button
        type="button" ref={edge} className="croft-edge" aria-label={name} aria-haspopup="menu" aria-expanded={!!menu} data-held={held || undefined} data-open={menu ? true : undefined}
        onPointerDown={(e) => {
          if (e.button) return
          e.currentTarget.setPointerCapture(e.pointerId)
          from.current = { x: e.clientX, moved: false, open: !!menu }
        }}
        onPointerMove={(e) => {
          const start = from.current
          if (!start || !e.currentTarget.hasPointerCapture(e.pointerId)) return
          const by = e.clientX - start.x
          // A press that trembles is still a press.
          if (!start.moved) {
            if (Math.abs(by) < 3) return
            start.moved = true
            stopWaiting()
            setMenu(undefined)
            const list = e.currentTarget.closest('table')!.parentElement!
            e.currentTarget.style.setProperty('--tall', `${Math.min(list.clientHeight, e.currentTarget.closest('table')!.offsetHeight - list.scrollTop)}px`)
            setHeld(true)
            widths.start(i)
          }
          widths.move(by)
        }}
        onPointerUp={() => letGo()} onPointerCancel={() => letGo(true)} onLostPointerCapture={() => letGo()}
        onKeyDown={(e) => {
          const by = { ArrowLeft: -STEP, ArrowRight: STEP }[e.key]
          if (!by) return
          e.preventDefault()
          step(by)
        }}
        onClick={(e) => {
          // A press of the keyboard has no count.
          if (e.detail && from.current?.moved) return
          // The second of two presses, also of two taps, which some browsers do not count.
          const again = wait.current !== undefined || e.detail > 1
          stopWaiting()
          if (again) return fit()
          if (e.detail === 0) return setMenu(menu ? undefined : widths.ends(i))
          if (from.current?.open) return setMenu(undefined)
          wait.current = setTimeout(() => { wait.current = undefined; setMenu(widths.ends(i)) }, 250)
        }}
      />
      {/* A press on the handle is not one beside the menu: the handle closes it itself. */}
      <Menu.Root open={!!menu} modal={false} onOpenChange={(open, { event }) => {
        const onHandle = [event.target, (event as FocusEvent).relatedTarget].includes(edge.current)
        if (!open && !(event.type !== 'keydown' && onHandle)) setMenu(undefined)
      }}>
        <MenuList
          anchor={edge} finalFocus={edge} label={name} align="center"
          items={[
            { label: t.wider, icon: <Plus size={16} aria-hidden />, disabled: !!menu?.widest && t.noRoom, stay: true, onPress: () => step(STEP) },
            { label: t.narrower, icon: <Minus size={16} aria-hidden />, disabled: !!menu?.narrowest && t.narrowest, stay: true, onPress: () => step(-STEP) },
            { label: t.fitColumn, icon: <ArrowLeftRight size={16} aria-hidden />, onPress: fit },
            { label: t.startWidths, icon: <RotateCcw size={16} aria-hidden />, apart: true, onPress: widths.reset },
          ]}
        />
      </Menu.Root>
    </>
  )
}
