import { Dialog } from '@base-ui/react/dialog'
import { ChevronLeft, Search, SlidersHorizontal, X } from 'lucide-react'
import { createContext, Fragment, useContext, useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { ActionButton } from './button'
import { BoneRows, CellValue, Empty, Failed, isEmpty, Narrowing, NoMatch, Tile, useDrawn, useRefocus, wordsOf, type EmptyState, type Failure } from './content'
import { InSheet } from './controls'
import { Cut, isLongText } from './cut'
import { DownloadButton, DownloadStatus, DownloadTool, type Download } from './download'
import { clearAll, Filters, inUse, SheetFilters, type AnyFilter } from './filter'
import { numberText } from './format'
import { Still } from './moment'
import { useNoticed, useSettlingRows } from './motion'
import { GiveWay, useMedia, usePhone, useScreen } from './screen'
import { SideFoot, SidePanel, useColumn, useRoomBelow, type SideAction } from './side'
import { SortButton, SortFields, type Sort, type SortValue } from './sort'
import { LangContext, useTexts } from './texts'
import type { Action, Cell } from './types'

const NARROW = '(width < 1160px)'
const useNarrow = () => useMedia(NARROW)
/** The place in the open sheet of filters where the list puts its order. */
const SortPlace = createContext<HTMLElement | null>(null)
/** Tells the Workbench that its list can sort. */
const Sorts = createContext<(yes: boolean) => void>(() => {})
/** The place in the bar of selected rows where a list without a header puts "Select all". */
const AllPlace = createContext<HTMLElement | null>(null)

/** Internal: the top of a queue and of a map. The title shares its row with the corner of the panel. What works on
 *  the list or the map has a row of its own below. */
export function BenchHead({ title, count, back, inert, children }: { title: string; count?: string; back?: { href: string; label: string }; inert?: boolean; children?: ReactNode }) {
  const heading = useScreen(title)
  return (
    <header className="croft-bench-head" inert={inert}>
      {back && <a className="croft-back" href={back.href}><ChevronLeft size={18} aria-hidden />{back.label}</a>}
      <h1 ref={heading} tabIndex={-1}>{title}{count && <small>{count}</small>}</h1>
      {children && <div className="croft-bench-tools">{children}</div>}
    </header>
  )
}

/** What can be done with the selected rows. The bar lies over the list, which does not move. */
export type Selection = { count: number; onClear: () => void; actions: ReactNode }
function SelectionBar({ count, onClear, actions, setAll }: Selection & { setAll: (el: HTMLElement | null) => void }) {
  const t = useTexts()
  const bar = useRef<HTMLDivElement>(null)
  const label = useRef<HTMLSpanElement>(null)
  useRoomBelow(bar, '--bar')
  const number = numberText(count, useContext(LangContext))
  useNoticed(label, number, false)
  return (
    <div className="croft-bar" ref={bar} role="group" aria-label={`${t.selected}: ${number}`}>
      <span className="croft-status" ref={label} data-tone="off">{t.selected}: {number}</span>
      {actions}
      <span className="croft-bar-all" ref={setAll} />
      <ActionButton action={{ label: t.deselect, onPress: onClear }} />
    </div>
  )
}

/** On a phone: the entries that came wait at the bottom, within reach and clear of the first row. */
function Fresh({ action }: { action: Action }) {
  const box = useRef<HTMLDivElement>(null)
  useRoomBelow(box, '--fresh')
  return <div className="croft-fresh" ref={box}><ActionButton action={action} /></div>
}

type SearchBox = { label: string; value: string; onChange: (value: string) => void }
type Tools = {
  /** Finds by text. It stays in view at every width. */
  search?: SearchBox
  /** Adds a thing to the list. On a phone only its icon stays, so it needs one. */
  add?: Action & { icon: ReactNode }
  /** Other choices about the list, such as open or done. */
  tools?: ReactNode
  /** Filters that take several values, and filters by days, after the tools. Each chosen value gets a pill. */
  filters?: readonly AnyFilter[]
  /** Entries that came while the person works. They wait, so that the list does not move under the hand. */
  fresh?: { count: number; onShow: () => void }
  /** The export of the list. It ends the row of tools. On a phone it stands after the button of filters, and beside a
   *  search field only its icon stays. */
  download?: Download
}
/** On a phone: the search and the buttons in one row. The rest opens from the bottom, over the list. */
function PhoneTools({ search, add, tools, filters = [], download, count, sorts, setPlace }: Omit<Tools, 'fresh'> & { count?: string; sorts: boolean; setPlace: (el: HTMLElement | null) => void }) {
  const t = useTexts()
  const used = inUse(filters)
  // Without tools, filters and an order there is no button: a sheet called "Filters" would hold none.
  const sheet = !!tools || filters.length > 0 || sorts
  return (
    <>
      {search && <SearchField {...search} />}
      {sheet && (
        <Dialog.Root>
          <Dialog.Trigger className="croft-button"><SlidersHorizontal size={16} aria-hidden />{used ? `${t.filter}: ${used}` : t.filter}</Dialog.Trigger>
          <Dialog.Portal>
            <Dialog.Backdrop className="croft-backdrop" />
            <Dialog.Popup className="croft-sheet">
              <header><Dialog.Title>{t.filter}</Dialog.Title><Dialog.Close className="croft-icon" aria-label={t.close}><X size={18} aria-hidden /></Dialog.Close></header>
              <InSheet value={true}>
                <div>{tools}<SheetFilters filters={filters} /><div className="croft-order" ref={setPlace} /></div>
              </InSheet>
              <footer>
                <Dialog.Close className="croft-button" data-kind="primary">{count === undefined ? t.show : `${t.show}: ${count}`}</Dialog.Close>
                {used > 0 && <ActionButton action={{ label: t.clear, onPress: () => clearAll(filters) }} />}
              </footer>
            </Dialog.Popup>
          </Dialog.Portal>
        </Dialog.Root>
      )}
      {download && <DownloadButton {...download} iconOnly={!!search} />}
      {add && <ActionButton action={add} iconOnly />}
    </>
  )
}

/** The work-queue screen: a list that keeps its place and the details of one entry.
 *  `beside` shows both; `over` covers the list, as every narrow window does. @beta */
export function Workbench({ title, count, back, search, add, tools, filters, fresh, download, notice, selection, detail, detailMode = 'beside', children }: Tools & {
  title: string; count?: string
  /** For a list that belongs to something, such as the files of one backup. */
  back?: { href: string; label: string }
  notice?: ReactNode
  /** Shown while `count` is above zero. */
  selection?: Selection
  detail?: ReactNode; detailMode?: 'beside' | 'over'; children: ReactNode
}) {
  const t = useTexts()
  const lang = useContext(LangContext)
  const over = useNarrow() || detailMode === 'over'
  const phone = usePhone()
  const [place, setPlace] = useState<HTMLElement | null>(null)
  const [sorts, setSorts] = useState(false)
  const [allPlace, setAllPlace] = useState<HTMLElement | null>(null)
  const pane = useRef<HTMLDivElement>(null)
  const covered = over && !!detail
  const bench = useRef<HTMLDivElement>(null)
  useColumn(bench, !detail ? undefined : over ? 'over' : 'details')
  useEffect(() => { if (covered) pane.current?.focus() }, [covered])
  const list = useRef<HTMLDivElement>(null)
  const picking = !!selection && selection.count > 0 && !covered
  // The bar can take the focused button away with it. The list is where the person was.
  useEffect(() => {
    if (!picking) return
    const el = list.current
    return () => { if (document.activeElement === document.body) el?.focus({ preventScroll: true }) }
  }, [picking])
  // So can the details, when their entry leaves the queue. This waits for a menu or a dialog that gives the focus back.
  const shown = !!detail
  useEffect(() => {
    if (!shown) return
    const el = list.current
    return () => { setTimeout(() => { if (!pane.current && document.activeElement === document.body) el?.focus({ preventScroll: true }) }, 200) }
  }, [shown])
  // What hides rows of the list: the list starts from the top when it changes, and an empty one offers to clear it.
  const chosen = filters ?? []
  const narrowing = {
    view: [search?.value ?? '', ...chosen.map((f) => ('range' in f ? `${f.range?.from.getTime()}-${f.range?.to.getTime()}` : f.values.join()))].join('\n'),
    clear: search?.value.trim() || inUse(chosen) > 0 ? () => { search?.onChange(''); clearAll(chosen) } : undefined,
  }
  const show = fresh && { label: `${t.showNew}: ${numberText(fresh.count, lang)}`, onPress: fresh.onShow, disabled: fresh.count === 0 && t.nothing }
  const row = phone
    ? (search || add || tools || filters || sorts || download) && <PhoneTools {...{ search, add, tools, filters, download, count, sorts, setPlace }} />
    // Always there, so that the first new entry does not push the filters aside.
    : (search || add || tools || filters || show || download) && <>{add && <ActionButton action={add} />}{search && <SearchField {...search} />}{tools}{show && <ActionButton action={show} />}{filters && <Filters filters={filters} />}{download && <DownloadTool {...download} />}</>
  return (
    <div className="croft-bench" ref={bench} data-over={over || undefined} data-detail={!!detail || undefined}>
      <BenchHead title={title} count={count} back={back} inert={covered}>{row}</BenchHead>
      {/* Under the row and over its whole width, so that a sentence does not squeeze the buttons. */}
      {phone && download && <div inert={covered}><DownloadStatus className="croft-bench-notice" busy={download.busy} error={download.error} /></div>}
      {notice && <div className="croft-bench-notice" inert={covered}>{notice}</div>}
      <div className="croft-bench-body">
        {/* Before the list in the order of the keyboard: after it, every row would lie between a tick and its action. */}
        {picking && <SelectionBar {...selection} setAll={setAllPlace} />}
        {phone && show && fresh.count > 0 && !covered && <Fresh action={show} />}
        <div className="croft-bench-list" ref={list} tabIndex={-1} inert={covered}><Narrowing value={narrowing}><Sorts value={setSorts}><SortPlace value={place}><AllPlace value={allPlace}>{children}</AllPlace></SortPlace></Sorts></Narrowing></div>
        {detail && <div className="croft-bench-detail" ref={pane} tabIndex={-1}>{detail}</div>}
      </div>
    </div>
  )
}

/** One entry of a queue, in the right column. Its actions stay in view while the evidence scrolls. @beta */
export function Pane({ title, status, onClose, actions, children }: {
  title: string; status?: ReactNode; onClose: () => void
  /** The most used first. One or two stay in view, the rest go to a "More" menu, so they always take one row. */
  actions: readonly SideAction[]; children: ReactNode
}) {
  const t = useTexts()
  return (
    <SidePanel
      title={title} status={status} back={{ label: t.back, onPress: onClose }} foot={actions.length > 0 && <SideFoot actions={actions} />}
      end={<button type="button" className="croft-icon" aria-label={t.close} onClick={onClose}><X size={18} aria-hidden /></button>}
    >{children}</SidePanel>
  )
}

export type GridColumn<T> = { header: string; cell: (row: T) => Cell; numeric?: boolean; code?: boolean; fill?: boolean
  /** Leaves the list while an entry is open, because the details repeat it. The column that sorts stays. */
  yields?: boolean
  /** Where the value goes on a phone, whose rows have two lines: the `name` of the row, the `end` of the first line, or
   *  nowhere (`hide`). The first column is the name unless another one says so, and the rest share the second line. */
  phone?: 'name' | 'end' | 'hide'
  /** What the column sorts by. A number for a rank, a size or a time: the first press puts the largest on top. */
  sort?: (row: T) => SortValue }
/** Rows for people who work in them. No column limit: each column must help to decide.
 *  Arrow keys move between rows, Enter opens. The first column names the row. A long list draws its rows while the
 *  person scrolls. @beta */
export function DataGrid<T>({ label, columns: allColumns, rows, rowKey, rowIcon, selected, onSelect, focus, checked, onCheck, sort, onSort, failed, empty, onClearFilters }: {
  /** The rows could not be read. It stands in place of the list. */
  failed?: Failure
  label: string; columns: readonly GridColumn<T>[]; rows: readonly T[] | undefined; rowKey: (row: T) => string
  /** For a list that mixes kinds, such as folders and files. */
  rowIcon?: (row: T) => ReactNode
  selected?: string; onSelect: (row: T) => void
  /** Pass a new object to move the keyboard focus to a row. */
  focus?: { key: string }
  /** Both together add checkboxes, for one action on many rows. */
  checked?: ReadonlySet<string>; onCheck?: (keys: ReadonlySet<string>) => void
  /** What the list says when it is empty and no filter is in use. A sentence alone, or an icon and a first step too. */
  empty: string | EmptyState
  /** For a filter that the `Workbench` does not hold: give it while that filter hides rows. */
  onClearFilters?: () => void
} & ({ sort?: undefined; onSort?: undefined } | {
  /** Both together, from `useSorted`, which also gives `rows`. */
  sort: Sort; onSort: (next: Sort) => void
})) {
  const columns = selected === undefined ? allColumns : allColumns.filter((c) => !c.yields || c.header === sort?.by)
  const t = useTexts()
  const id = useId()
  const body = useRef<HTMLTableSectionElement>(null)
  const narrowing = useContext(Narrowing)
  const clear = onClearFilters ?? narrowing.clear
  const view = `${narrowing.view}\n${!!onClearFilters}\n${sort?.by}\n${!!sort?.down}`
  const long = useDrawn({ rows, rowKey, view, selected, focus })
  const drawn = rows?.slice(0, long.drawn)
  const refocus = useRefocus()
  useSettlingRows(body, drawn?.map(rowKey) ?? [])
  // A new order or choice is read from the top.
  const shownView = useRef(view)
  useLayoutEffect(() => {
    if (shownView.current === view) return
    shownView.current = view
    body.current?.closest('.croft-bench-list')?.scrollTo(0, 0)
  }, [view])
  // A list that opens with an entry, as after a reload or a copied link, shows its row.
  const placed = useRef(false)
  useLayoutEffect(() => {
    if (placed.current || !rows) return
    placed.current = true
    const row = body.current?.querySelector('[data-selected]')
    const list = row?.closest('.croft-bench-list')
    if (!row || !list) return
    const [room, at] = [list.getBoundingClientRect(), row.getBoundingClientRect()]
    if (at.bottom > room.bottom) list.scrollTop += at.top - room.top - room.height / 2
  }, [rows])
  useEffect(() => {
    if (focus) body.current?.querySelector<HTMLElement>(`[data-key="${CSS.escape(focus.key)}"]`)?.focus()
  }, [focus])
  // A press on a row asks for its details, so help gives them their place back.
  const giveWay = useContext(GiveWay)
  const [asked, ask] = useState(0)
  const chosen = selected !== undefined
  useEffect(() => { if (asked && chosen) giveWay() }, [asked, chosen, giveWay])
  const pick = (row: T) => { onSelect(row); ask((n) => n + 1) }
  /** A press anywhere in a row. It takes the focus, so that the arrows go on from there: Safari gives a pressed button
   *  none, and no browser gives it to the button for a press beside it. */
  const press = (row: T, tr: HTMLElement) => { tr.querySelector<HTMLElement>('[data-key]')!.focus({ preventScroll: true }); pick(row) }
  const phone = usePhone()
  const place = useContext(SortPlace)
  const tellSorts = useContext(Sorts)
  const allPlace = useContext(AllPlace)
  const sorts = !!sort && allColumns.some((c) => c.sort)
  useEffect(() => { tellSorts(sorts); return () => tellSorts(false) }, [tellSorts, sorts])
  const order = sort && place && createPortal(<InSheet value={true}><SortFields columns={allColumns} rows={rows} sort={sort} onSort={onSort} /></InSheet>, place)
  if (failed) return <div className="croft-failed"><Failed {...failed} /></div>
  if (rows?.length === 0) return <>{long.status}{order}{clear ? <NoMatch onClear={refocus.after(clear)} /> : <Empty {...(typeof empty === 'string' ? { title: empty } : empty)} />}</>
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
    // From the row that holds the focus, also when it is on its box.
    const row = (document.activeElement as HTMLElement).closest('tr')
    const next = buttons.findIndex((button) => button.closest('tr') === row) + step
    e.preventDefault()
    if (!buttons[next]) return
    buttons[next].focus()
    // As a press, so that unsaved fields in the right column can ask first.
    if (chosen) buttons[next].click()
  }
  // `any`: cut whatever its length, where the column takes what is left. Each row opens its entry, which has the whole
  // of each text, so a cut one needs no stop of its own.
  const draw = (row: T, c: GridColumn<T>, any?: boolean) => {
    const value = c.cell(row)
    const words = wordsOf(value)
    const shown = <CellValue value={value} code={c.code} />
    return words && (any || isLongText(words)) ? <Cut text={words}>{shown}</Cut> : shown
  }
  // The name of a row is its button, at every width.
  const button = (row: T, key: string, name: string, c: GridColumn<T>, any?: boolean) => <button type="button" id={name} data-key={key} aria-current={key === selected || undefined}>{rowIcon ? <span className="croft-named"><Tile>{rowIcon(row)}</Tile>{draw(row, c, any)}</span> : draw(row, c, any)}</button>
  const tick = (key: string, name: string) => checked && <td onClick={(e) => e.stopPropagation()}><label className="croft-tick"><input type="checkbox" aria-labelledby={name} checked={checked.has(key)} onChange={() => flip(key)} /></label></td>
  if (phone) {
    const main = allColumns.find((c) => c.phone === 'name') ?? allColumns[0]
    const end = allColumns.find((c) => c.phone === 'end')
    const under = allColumns.filter((c) => c !== main && !c.phone)
    const selectAll = () => {
      // The button leaves, and the focus must not fall out of the page.
      if (allPlace!.contains(document.activeElement)) allPlace!.parentElement!.querySelector<HTMLElement>(':scope > :last-child')!.focus()
      onCheck?.(new Set(rows!.map(rowKey)))
    }
    return (
      <>
        {long.status}
        {order}
        {long.before}
        {allPlace && checked && rows && !all && createPortal(<ActionButton action={{ label: t.selectAll, onPress: selectAll }} />, allPlace)}
        {/* A time in a list is text alone, as in a `DataTable`. */}
        <Still value={true}>
          <table className="croft-grid croft-lines" ref={refocus.list} tabIndex={-1} aria-label={rows ? label : `${label}: ${t.loading}`} aria-busy={!rows} aria-rowcount={long.long ? rows!.length : undefined}>
            <tbody ref={body} onKeyDown={move} onFocus={long.near}>
              {!rows && <BoneRows columns={1} rows={8} />}
              {drawn?.map((row, y) => {
                const [key, name] = [rowKey(row), `${id}-${y}`]
                const second = under.map((c) => ({ c, value: c.cell(row) })).filter(({ value }) => !isEmpty(value))
                return (
                  <tr key={key} data-selected={key === selected || undefined} aria-rowindex={long.long ? y + 1 : undefined} onClick={(e) => press(row, e.currentTarget)}>
                    {tick(key, name)}
                    <td data-main>
                      {button(row, key, name, main, true)}
                      {second.length > 0 && <small>{second.map(({ c }, i) => <Fragment key={c.header}>{i > 0 && ' · '}<span className="croft-only">{c.header}: </span>{draw(row, c)}</Fragment>)}</small>}
                    </td>
                    {end && <td data-end>{draw(row, end)}</td>}
                  </tr>
                )
              })}
            </tbody>
          </table>
        </Still>
        {long.after}
      </>
    )
  }
  return (
    <>
      {long.status}
      {long.before}
      {/* A time in a list is text alone, as in a `DataTable`. */}
      <Still value={true}>
        <table className="croft-grid" ref={refocus.list} tabIndex={-1} aria-label={rows ? label : `${label}: ${t.loading}`} aria-busy={!rows} aria-rowcount={long.long ? rows!.length + 1 : undefined}>
          <thead><tr aria-rowindex={long.long ? 1 : undefined}>{checked && <th scope="col"><input type="checkbox" aria-label={t.selectAll} checked={all} onChange={() => onCheck?.(new Set(all ? [] : rows?.map(rowKey)))} /></th>}{columns.map((c) => (
            <th key={c.header} scope="col" data-end={c.numeric || undefined} data-fill={c.fill || undefined} aria-sort={c.sort && sort?.by === c.header ? (sort.down ? 'descending' : 'ascending') : undefined}>
              {c.sort && sort ? <SortButton column={c} rows={rows} sort={sort} onSort={onSort} /> : c.header}
            </th>
          ))}</tr></thead>
          <tbody ref={body} onKeyDown={move} onFocus={long.near}>
            {!rows && <BoneRows columns={columns.length + (checked ? 1 : 0)} rows={12} />}
            {drawn?.map((row, y) => {
              const key = rowKey(row)
              // Not the key: a space in it would split the reference below in two.
              const name = `${id}-${y}`
              return (
                <tr key={key} data-selected={key === selected || undefined} aria-rowindex={long.long ? y + 2 : undefined} onClick={(e) => press(row, e.currentTarget)}>
                  {tick(key, name)}
                  {columns.map((c, i) => (
                    <td key={c.header} data-end={c.numeric || undefined} data-code={c.code || undefined} data-fill={c.fill || undefined}>
                      {i === 0 ? button(row, key, name, c, c.fill) : draw(row, c, c.fill)}
                    </td>
                  ))}
                </tr>
              )
            })}
          </tbody>
        </table>
      </Still>
      {long.after}
    </>
  )
}

/** @beta */
export function SearchField({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <label className="croft-search">
      <Search size={16} aria-hidden />
      {/* An unseen copy of the hint gives the field its width: no engine but Chromium sizes a field to its hint. */}
      <span data-hint={label}><input type="search" size={1} aria-label={label} placeholder={label} value={value} onChange={(e) => onChange(e.target.value)} /></span>
    </label>
  )
}

/** Says what just happened and offers the way back. It stays until closed or replaced: nobody is timed (WCAG 2.2.1).
 *  It lies above the bar of selected rows. @beta */
export function Toast({ children, action, onClose }: { children: string; action?: Action; onClose: () => void }) {
  const t = useTexts()
  const box = useRef<HTMLDivElement>(null)
  useRoomBelow(box, '--toast')
  return (
    <div className="croft-toast" ref={box} role="status">
      <p>{children}</p>{action && <ActionButton action={action} />}
      <button type="button" className="croft-icon" aria-label={t.close} onClick={onClose}><X size={18} aria-hidden /></button>
    </div>
  )
}
