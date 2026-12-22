import { ChevronLeft, Search, SearchX, X } from 'lucide-react'
import { useEffect, useId, useRef, useSyncExternalStore, type KeyboardEvent, type ReactNode } from 'react'
import { ActionButton } from './button'
import { BoneRows, Empty } from './content'
import { useSettlingRows } from './motion'
import { useScreen } from './screen'
import { useTexts } from './texts'
import type { Action } from './types'

const NARROW = '(width < 1160px)'
const useNarrow = () => useSyncExternalStore(
  (changed) => { const m = matchMedia(NARROW); m.addEventListener('change', changed); return () => m.removeEventListener('change', changed) },
  () => matchMedia(NARROW).matches,
)

/** The work-queue screen: a list that keeps its place and the details of one entry.
 *  `beside` shows both; `over` covers the list, as every narrow window does. */
export function Workbench({ title, count, tools, notice, detail, detailMode = 'beside', children }: {
  title: string; count?: string; tools?: ReactNode; notice?: ReactNode; detail?: ReactNode; detailMode?: 'beside' | 'over'; children: ReactNode
}) {
  const heading = useScreen(title)
  const over = useNarrow() || detailMode === 'over'
  const pane = useRef<HTMLDivElement>(null)
  const covered = over && !!detail
  useEffect(() => { if (covered) pane.current?.focus() }, [covered])
  return (
    <div className="croft-bench" data-over={over || undefined}>
      <header className="croft-bench-head" inert={covered}>
        <h1 ref={heading} tabIndex={-1}>{title}{count && <small>{count}</small>}</h1>
        <div className="croft-bench-tools">{tools}</div>
      </header>
      {notice && <div className="croft-bench-notice" inert={covered}>{notice}</div>}
      <div className="croft-bench-body">
        <div className="croft-bench-list" inert={covered}>{children}</div>
        {detail && <div className="croft-bench-detail" ref={pane} tabIndex={-1}>{detail}</div>}
      </div>
    </div>
  )
}

/** One entry of a queue. Its actions stay in view while the evidence scrolls. */
export function Pane({ title, status, onClose, actions, children }: {
  title: string; status?: ReactNode; onClose: () => void; actions: ReactNode; children: ReactNode
}) {
  const t = useTexts()
  return (
    <article className="croft-pane" aria-label={title}>
      <header className="croft-pane-head">
        <button type="button" className="croft-pane-back" onClick={onClose}><ChevronLeft size={18} aria-hidden />{t.back}</button>
        <div><h2>{title}</h2>{status}</div>
        <button type="button" className="croft-icon" aria-label={t.close} onClick={onClose}><X size={18} aria-hidden /></button>
      </header>
      <div className="croft-pane-body">{children}</div>
      <footer className="croft-pane-foot">{actions}</footer>
    </article>
  )
}

export type GridColumn<T> = { header: string; cell: (row: T) => ReactNode; numeric?: boolean; code?: boolean; fill?: boolean
  /** Leaves the list while an entry is open, because the details repeat it. */
  yields?: boolean }
/** Dense rows for people who work in them. No column limit: each column must help to decide.
 *  Arrow keys move between rows, Enter opens. The first column names the row. */
export function DataGrid<T>({ label, columns: allColumns, rows, rowKey, selected, onSelect, focus, checked, onCheck, empty }: {
  label: string; columns: readonly GridColumn<T>[]; rows: readonly T[] | undefined; rowKey: (row: T) => string
  selected?: string; onSelect: (row: T) => void
  /** Pass a new object to move the keyboard focus to a row. */
  focus?: { key: string }
  /** Both together add checkboxes, for one action on many rows. */
  checked?: ReadonlySet<string>; onCheck?: (keys: ReadonlySet<string>) => void; empty: string
}) {
  const columns = selected === undefined ? allColumns : allColumns.filter((c) => !c.yields)
  const t = useTexts()
  const id = useId()
  const body = useRef<HTMLTableSectionElement>(null)
  useSettlingRows(body, rows?.map(rowKey) ?? [])
  useEffect(() => {
    if (focus) body.current?.querySelector<HTMLElement>(`[data-key="${CSS.escape(focus.key)}"]`)?.focus()
  }, [focus])
  if (rows?.length === 0) return <Empty title={empty} icon={<SearchX size={36} strokeWidth={1.5} />} />
  const all = checked !== undefined && !!rows?.every((r) => checked.has(rowKey(r)))
  const flip = (key: string) => {
    const next = new Set(checked)
    if (!next.delete(key)) next.add(key)
    onCheck?.(next)
  }
  const move = (e: KeyboardEvent) => {
    const step = { ArrowDown: 1, ArrowUp: -1 }[e.key]
    if (!step) return
    const buttons = [...body.current!.querySelectorAll<HTMLElement>('[data-key]')]
    const next = buttons.indexOf(document.activeElement as HTMLElement) + step
    e.preventDefault()
    if (!buttons[next]) return
    buttons[next].focus()
    if (selected !== undefined) onSelect(rows![next])
  }
  return (
    <table className="croft-grid" aria-label={rows ? label : `${label}: ${t.loading}`} aria-busy={!rows}>
      <thead><tr>{checked && <th scope="col"><input type="checkbox" aria-label={t.selectAll} checked={all} onChange={() => onCheck?.(new Set(all ? [] : rows?.map(rowKey)))} /></th>}{columns.map((c) => <th key={c.header} scope="col" data-end={c.numeric || undefined} data-fill={c.fill || undefined}>{c.header}</th>)}</tr></thead>
      <tbody ref={body} onKeyDown={move}>
        {!rows && <BoneRows columns={columns.length + (checked ? 1 : 0)} rows={12} />}
        {rows?.map((row) => {
          const key = rowKey(row)
          return (
            <tr key={key} data-selected={key === selected || undefined} onClick={() => onSelect(row)}>
              {checked && <td onClick={(e) => e.stopPropagation()}><label className="croft-tick"><input type="checkbox" aria-labelledby={`${id}-${key}`} checked={checked.has(key)} onChange={() => flip(key)} /></label></td>}
              {columns.map((c, i) => (
                <td key={c.header} data-end={c.numeric || undefined} data-code={c.code || undefined} data-fill={c.fill || undefined}>
                  {i === 0 ? <button type="button" id={`${id}-${key}`} data-key={key} aria-current={key === selected || undefined}>{c.cell(row)}</button> : c.cell(row)}
                </td>
              ))}
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}

export function SearchField({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <label className="croft-search">
      <Search size={18} aria-hidden />
      <input type="search" aria-label={label} placeholder={label} value={value} onChange={(e) => onChange(e.target.value)} />
    </label>
  )
}

/** Says what just happened and offers the way back. It stays until closed or replaced: nobody is timed (WCAG 2.2.1). */
export function Toast({ children, action, onClose }: { children: string; action?: Action; onClose: () => void }) {
  const t = useTexts()
  return (
    <div className="croft-toast" role="status">
      <p>{children}</p>{action && <ActionButton action={action} />}
      <button type="button" className="croft-icon" aria-label={t.close} onClick={onClose}><X size={18} aria-hidden /></button>
    </div>
  )
}
