import { ChevronLeft, X } from 'lucide-react'
import { createContext, Fragment, useCallback, useContext, useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { ActionButton } from './button'
import { Handle, useWidths } from './columns'
import { BoneRows, CellValue, Empty, Failed, isEmpty, Narrowing, NoMatch, PartRows, Tile, useDrawn, useRefocus, wordsOf, type EmptyState, type Failure } from './content'
import { InSheet } from './controls'
import { Cut, isLongText } from './cut'
import { DownloadStatus, type Download } from './download'
import { FailureDialog, type Failures } from './failures'
import type { AnyFilter } from './filter'
import { numberText } from './format'
import { Still } from './moment'
import { useNoticed, useSettlingRows } from './motion'
import { NONE, onlyFirst, type Ticked } from './parts'
import { GiveWay, useMedia, usePhone, useScreen } from './screen'
import { SideFoot, SidePanel, useColumn, useRoomBelow, type SideAction } from './side'
import { SortButton, SortFields, type Sort, type SortValue } from './sort'
import { LangContext, useTexts } from './texts'
import { narrowingOf, toolRow, type SearchBox } from './tools'
import type { Action, Cell } from './types'
import { OWN, type Listed, type Parts } from './useparts'

const NARROW = '(width < 1160px)'
const useNarrow = () => useMedia(NARROW)
/** The place in the open sheet of filters where the list puts its order. */
const SortPlace = createContext<HTMLElement | null>(null)
/** Tells the Workbench that its list can sort. */
const Sorts = createContext<(yes: boolean) => void>(() => {})
/** The place in the bar of selected rows where a list without a header puts "Select all". */
const AllPlace = createContext<HTMLElement | null>(null)
/** The list says that the person has changed what is ticked. */
const Touched = createContext<() => void>(() => {})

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
export type Selection = { actions: ReactNode
  /** What the last action did not do. The bar says it and offers the reasons in place of the actions, and a dialog
   *  with them opens. It stands there until the person changes what is selected. */
  failures?: Failures } & (
  /** Of a list whose rows are all in the app. */
  | { count: number; onClear: () => void; of?: never }
  /** Of a list in parts: its `useParts`. The library counts the rows and offers all of them. */
  | { of: Listed; count?: never; onClear?: never }
)

/** What the bar says, how many rows it stands for and what clears them. */
function useSelected(selection: Selection | undefined) {
  const t = useTexts()
  const lang = useContext(LangContext)
  const number = (n: number) => numberText(n, lang)
  if (!selection?.of) {
    const count = selection?.count ?? 0
    return { count, empty: !count, text: `${t.selected}: ${number(count)}`, clear: selection?.onClear, all: undefined }
  }
  const total = selection.of.total
  const { ticked, loaded, tick } = selection.of[OWN]
  const empty = !ticked.all && ticked.keys.size === 0
  // No bar over a list that shows no rows: nobody acts on what they do not see.
  const count = loaded === undefined ? 0 : ticked.all ? Math.max(1, (total ?? loaded) - ticked.except.size) : ticked.keys.size
  const first = onlyFirst(ticked, total)
  const text = !ticked.all
    ? first ? t.firstOf(ticked.keys.size, number(ticked.keys.size), total === undefined ? undefined : number(total)) : `${t.selected}: ${number(ticked.keys.size)}`
    : total === undefined ? (ticked.except.size ? t.everyBut(number(ticked.except.size)) : t.everyOver(number(loaded ?? 0)))
    : ticked.except.size ? `${t.selected}: ${number(total - ticked.except.size)} ${t.outOf} ${number(total)}`
    : total === 1 ? `${t.selected}: 1` : t.every(number(total))
  return {
    count, empty, text, clear: () => tick(NONE),
    all: first ? { label: total === undefined ? t.selectFurther : t.selectEvery(number(total)), onPress: () => tick({ all: true, except: new Set() }) } : undefined,
  }
}

function SelectionBar({ text, all, clear, parts, setAll, children }: {
  text: string; all?: { label: string; onPress: () => void }; clear: () => void; parts: boolean
  setAll: (el: HTMLElement | null) => void; children: ReactNode
}) {
  const t = useTexts()
  const bar = useRef<HTMLDivElement>(null)
  const label = useRef<HTMLSpanElement>(null)
  useRoomBelow(bar, '--bar')
  useNoticed(label, text, false)
  const touched = useContext(Touched)
  // The pressed words leave the bar, and the focus goes on to its first button.
  const every = () => {
    touched()
    all!.onPress()
    requestAnimationFrame(() => bar.current?.querySelector<HTMLElement>('.croft-button')?.focus())
  }
  return (
    <div className="croft-bar" ref={bar} role="group" aria-label={text}>
      <span className="croft-status" ref={label} data-tone="off" role={parts ? 'status' : undefined}>{text}</span>
      {all && <button type="button" className="croft-link-button" onClick={every}>{all.label}</button>}
      {children}
      <span className="croft-bar-all" ref={setAll} />
      <ActionButton action={{ label: t.deselect, onPress: clear }} />
    </div>
  )
}

/** On a phone: the entries that came wait at the bottom, within reach and clear of the first row. */
function Fresh({ action }: { action: Action }) {
  const box = useRef<HTMLDivElement>(null)
  useRoomBelow(box, '--fresh')
  return <div className="croft-fresh" ref={box}><ActionButton action={action} /></div>
}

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
  const chosen = useSelected(selection)
  const picking = chosen.count > 0 && !covered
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
  const narrowing = narrowingOf(search, filters)
  // What the last action did not do. It is about the rows that were left selected, so a change of them takes it away.
  const failures = selection?.failures
  const report = failures && JSON.stringify([failures.title, failures.items])
  const [seen, see] = useState<{ report?: string; view?: string; open: boolean; gone: boolean }>({ open: false, gone: false })
  if (seen.report !== report) see({ report, view: narrowing.view, open: report !== undefined, gone: false })
  else if (report !== undefined && !seen.gone && (chosen.empty || seen.view !== narrowing.view)) see({ ...seen, gone: true })
  const touched = useCallback(() => see((now) => (now.report === undefined || now.gone ? now : { ...now, gone: true })), [])
  const reasons = useRef<HTMLButtonElement>(null)
  // The dialog leaves with the report while the app tries again, and the focus must not fall out of the page.
  const retryFailed = () => {
    failures!.onRetry()
    requestAnimationFrame(() => list.current?.focus({ preventScroll: true }))
  }
  const show = fresh && { label: `${t.showNew}: ${numberText(fresh.count, lang)}`, onPress: fresh.onShow, disabled: fresh.count === 0 && t.nothing }
  const row = toolRow(phone, { search, add, tools, filters, download, show, count, sorts, setPlace })
  return (
    <div className="croft-bench" ref={bench} data-over={over || undefined} data-detail={!!detail || undefined}>
      <BenchHead title={title} count={count} back={back} inert={covered}>{row}</BenchHead>
      {/* Under the row and over its whole width, so that a sentence does not squeeze the buttons. */}
      {phone && download && <div inert={covered}><DownloadStatus className="croft-bench-notice" busy={download.busy} error={download.error} /></div>}
      {notice && <div className="croft-bench-notice" inert={covered}>{notice}</div>}
      <div className="croft-bench-body">
        {/* Before the list in the order of the keyboard: after it, every row would lie between a tick and its action. */}
        {picking && (
          <Touched value={touched}>
            <SelectionBar text={chosen.text} all={chosen.all} clear={chosen.clear!} parts={!!selection!.of} setAll={setAllPlace}>
              {failures && !seen.gone
                ? <><span className="croft-bar-note">{failures.text}</span><button type="button" className="croft-button" ref={reasons} onClick={() => see({ ...seen, open: true })}>{t.showReasons}</button></>
                : selection!.actions}
            </SelectionBar>
          </Touched>
        )}
        {phone && show && fresh.count > 0 && !covered && <Fresh action={show} />}
        <div className="croft-bench-list" ref={list} tabIndex={-1} inert={covered}><Narrowing value={narrowing}><Sorts value={setSorts}><SortPlace value={place}><AllPlace value={allPlace}><Touched value={touched}>{children}</Touched></AllPlace></SortPlace></Sorts></Narrowing></div>
        {detail && <div className="croft-bench-detail" ref={pane} tabIndex={-1}>{detail}</div>}
      </div>
      {failures && <FailureDialog failures={{ ...failures, onRetry: retryFailed }} open={seen.open} onOpenChange={(open) => see({ ...seen, open })} back={reasons} />}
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

export type GridColumn<T> = { header: string; cell: (row: T) => Cell; numeric?: boolean; code?: boolean
  /** Leaves the list while an entry is open, because the details repeat it. The column that sorts stays. */
  yields?: boolean
  /** Where the value goes on a phone, whose rows have two lines: the `name` of the row, the `end` of the first line, or
   *  nowhere (`hide`). The first column is the name unless another one says so, and the rest share the second line. */
  phone?: 'name' | 'end' | 'hide'
  /** What the column sorts by. A number for a rank, a size or a time: the first press puts the largest on top. */
  sort?: (row: T) => SortValue }
  /** `fill`: the column takes what the others leave. Each other one may say its starting `width` in pixels, which the
   *  person then changes. The least width is the library's. */
  & ({ fill?: boolean; width?: never } | { fill?: false; width?: number })
/** Rows for people who work in them. No column limit: each column must help to decide.
 *  Arrow keys move between rows, Enter opens. The first column names the row. A long list draws its rows while the
 *  person scrolls. A person makes a column wider or narrower at its edge, and this browser remembers the widths under
 *  the `label` of the list. @beta */
export function DataGrid<T>({ label, columns: allColumns, rows: given, parts, rowKey, rowIcon, selected, onSelect, focus, checked, onCheck, checkable, sort, onSort, failed: unread, empty, onClearFilters }: {
  label: string; columns: readonly GridColumn<T>[]; rowKey: (row: T) => string
  /** For a list that mixes kinds, such as folders and files. */
  rowIcon?: (row: T) => ReactNode
  selected?: string; onSelect: (row: T) => void
  /** Pass a new object to move the keyboard focus to a row. */
  focus?: { key: string }
  /** What the list says when it is empty and no filter is in use. A sentence alone, or an icon and a first step too. */
  empty: string | EmptyState
  /** For a filter that the `Workbench` does not hold: give it while that filter hides rows. */
  onClearFilters?: () => void
} & (
  /** `failed`: the rows could not be read. It stands in place of the list. `checked` and `onCheck` together add
   *  checkboxes, for one action on many rows. A row that leaves the list leaves `checked`. */
  | { rows: readonly T[] | undefined; parts?: never; failed?: Failure; checked?: ReadonlySet<string>; onCheck?: (keys: ReadonlySet<string>) => void; checkable?: never }
  /** A list that the server gives in parts. The server sorts it: a column has `sort` when the server can sort by it.
   *  `checkable` adds the checkboxes, and `parts.picked` is what is selected. */
  | { parts: Parts<T>; rows?: never; failed?: never; checked?: never; onCheck?: never; checkable?: boolean }
) & ({ sort?: undefined; onSort?: undefined } | {
  /** Both together. With `rows`, from `useSorted`, which also gives them. With `parts`, held by the app and part of the
   *  `view` of `useParts`. */
  sort: Sort; onSort: (next: Sort) => void
})) {
  const rows = parts ? parts.rows : given
  const own = parts?.[OWN]
  const failed = parts ? own!.first : unread
  // The header and the order go on knowing what a column holds while a new view comes.
  const known = rows ?? (own?.sample === undefined ? undefined : [own.sample as T])
  const columns = selected === undefined ? allColumns : allColumns.filter((c) => !c.yields || c.header === sort?.by)
  const t = useTexts()
  const id = useId()
  const body = useRef<HTMLTableSectionElement>(null)
  const narrowing = useContext(Narrowing)
  const clear = onClearFilters ?? narrowing.clear
  const view = `${narrowing.view}\n${!!onClearFilters}\n${sort?.by}\n${!!sort?.down}\n${own?.turn}`
  const refocus = useRefocus()
  const long = useDrawn({ rows, rowKey, view, selected, focus, parts, list: refocus.list })
  const drawn = rows?.slice(0, long.drawn)
  // Checkboxes, and what is ticked. In a list in parts that may be all that match, also rows that have not come.
  const boxes = own ? !!checkable : checked !== undefined
  const ticks: ReadonlySet<string> | undefined = own ? (own.ticked.all ? own.ticked.except : own.ticked.keys) : checked
  const isTicked = (key: string) => !!ticks && (own?.ticked.all ? !ticks.has(key) : ticks.has(key))
  const touched = useContext(Touched)
  const tickOnly = (keys: ReadonlySet<string>) => { if (own) own.tick(own.ticked.all ? { all: true, except: keys } : { ...own.ticked, keys }); else onCheck?.(keys) }
  // A row that leaves the list, as under a filter, leaves the selection: nobody acts on rows that they do not see. A new
  // view of a list in parts has nothing ticked from the start.
  const before = useRef<{ turn?: number; rows: readonly T[] }>(undefined)
  useLayoutEffect(() => {
    if (!rows || failed) return
    const was = before.current
    before.current = { turn: own?.turn, rows }
    if (!was || was.turn !== own?.turn || was.rows === rows || !ticks?.size) return
    const now = new Set(rows.map(rowKey))
    const left = new Set(was.rows.map(rowKey).filter((key) => ticks.has(key) && !now.has(key)))
    if (left.size) tickOnly(new Set([...ticks].filter((key) => !left.has(key))))
  // oxlint-disable-next-line react/exhaustive-deps -- only a change of the rows takes rows away
  }, [rows])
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
  // A phone has no columns.
  const widths = useWidths({ table: () => body.current?.closest('table'), label, columns, on: !phone && !failed && !!rows?.length, rows, drawn: drawn?.length ?? 0 })
  const place = useContext(SortPlace)
  const tellSorts = useContext(Sorts)
  const allPlace = useContext(AllPlace)
  const sorts = !!sort && allColumns.some((c) => c.sort)
  useEffect(() => { tellSorts(sorts); return () => tellSorts(false) }, [tellSorts, sorts])
  const order = sort && place && createPortal(<InSheet value={true}><SortFields columns={allColumns} rows={known} sort={sort} onSort={onSort} /></InSheet>, place)
  if (failed) return <div className="croft-failed"><Failed {...failed} /></div>
  if (rows?.length === 0 && !own?.more) return <>{long.status}{order}{clear ? <NoMatch onClear={refocus.after(clear)} /> : <Empty {...(typeof empty === 'string' ? { title: empty } : empty)} />}</>
  const all = boxes && !!rows?.every((r) => isTicked(rowKey(r)))
  const flip = (key: string) => {
    touched()
    const next = new Set(ticks)
    if (!next.delete(key)) next.add(key)
    // A row ticked by hand is not a press of "select all" any more.
    if (own) own.tick(own.ticked.all ? { all: true, except: next } : { all: false, keys: next })
    else onCheck?.(next)
  }
  /** "Select all" takes the rows that have come, and `false` takes the ticks away. */
  const tickAll = (on: boolean) => {
    touched()
    const keys = new Set(on ? rows!.map(rowKey) : [])
    if (own) own.tick(on ? { all: false, keys, first: true } satisfies Ticked : NONE)
    else onCheck?.(keys)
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
  // In a column with a width of its own, also a short text is cut. A number, a time and a state never are.
  const draw = (row: T, c: GridColumn<T>, any?: boolean, value = c.cell(row)) => {
    const words = wordsOf(value)
    const shown = <CellValue value={value} code={c.code} />
    return words && (any || isLongText(words)) ? <Cut text={words}>{shown}</Cut> : shown
  }
  // The name of a row is its button, at every width.
  const button = (row: T, key: string, name: string, c: GridColumn<T>, any?: boolean, value?: Cell) => <button type="button" id={name} data-key={key} aria-current={key === selected || undefined}>{rowIcon ? <span className="croft-named"><Tile>{rowIcon(row)}</Tile>{draw(row, c, any, value)}</span> : draw(row, c, any, value)}</button>
  const tick = (key: string, name: string) => boxes && <td onClick={(e) => e.stopPropagation()}><label className="croft-tick"><input type="checkbox" aria-labelledby={name} checked={isTicked(key)} onChange={() => flip(key)} /></label></td>
  if (phone) {
    const main = allColumns.find((c) => c.phone === 'name') ?? allColumns[0]
    const end = allColumns.find((c) => c.phone === 'end')
    const under = allColumns.filter((c) => c !== main && !c.phone)
    const selectAll = () => {
      // The button leaves, and the focus must not fall out of the page.
      if (allPlace!.contains(document.activeElement)) allPlace!.parentElement!.querySelector<HTMLElement>(':scope > :last-child')!.focus()
      tickAll(true)
    }
    return (
      <>
        {long.status}
        {order}
        {long.before}
        {/* Not beside "Select all 40", which the bar has after a press on this one. */}
        {allPlace && boxes && rows && !all && !(own && onlyFirst(own.ticked, parts!.total)) && createPortal(<ActionButton action={{ label: t.selectAll, onPress: selectAll }} />, allPlace)}
        {/* A time in a list is text alone, as in a `DataTable`. */}
        <Still value={true}>
          <table className="croft-grid croft-lines" ref={refocus.list} tabIndex={-1} aria-label={rows ? label : `${label}: ${t.loading}`} aria-busy={!rows} aria-rowcount={long.count(0)}>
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
              {parts && long.waiting && <PartRows parts={parts} columns={(boxes ? 1 : 0) + (end ? 2 : 1)} lines={{ tick: boxes, end: !!end }} />}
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
      <span className="croft-only" role="status">{widths.said}</span>
      {/* A time in a list is text alone, as in a `DataTable`. */}
      <Still value={true}>
        <table className="croft-grid" ref={refocus.list} tabIndex={-1} data-sized={widths.sized || undefined} aria-label={rows ? label : `${label}: ${t.loading}`} aria-busy={!rows} aria-rowcount={long.count(1)}>
          <colgroup>{boxes && <col />}{columns.map((c) => <col key={c.header} />)}</colgroup>
          <thead><tr aria-rowindex={long.long ? 1 : undefined}>{boxes && <th scope="col"><input type="checkbox" aria-label={t.selectAll} checked={all} disabled={!rows} onChange={() => tickAll(!all)} /></th>}{columns.map((c, i) => {
            // The last column has no edge of its own: the one before it changes its width.
            const edge = !!rows && i < columns.length - 1
            return (
              // Each cell over the next one, whose start its handle reaches into. Named by its header alone, not also by
              // the handle.
              <th key={c.header} scope="col" aria-label={edge ? c.header : undefined} style={edge ? { zIndex: columns.length - i } : undefined} data-end={c.numeric || undefined} data-fill={c.fill || undefined} aria-sort={c.sort && sort?.by === c.header ? (sort.down ? 'descending' : 'ascending') : undefined}>
                {c.sort && sort ? <SortButton column={c} rows={known} sort={sort} onSort={onSort} /> : <span>{c.header}</span>}
                {edge && <Handle i={i} header={c.header} widths={widths} />}
              </th>
            )
          })}</tr></thead>
          <tbody ref={body} onKeyDown={move} onFocus={long.near}>
            {!rows && <BoneRows columns={columns.length + (boxes ? 1 : 0)} rows={12} />}
            {drawn?.map((row, y) => {
              const key = rowKey(row)
              // Not the key: a space in it would split the reference below in two.
              const name = `${id}-${y}`
              return (
                <tr key={key} data-selected={key === selected || undefined} aria-rowindex={long.long ? y + 2 : undefined} onClick={(e) => press(row, e.currentTarget)}>
                  {tick(key, name)}
                  {columns.map((c, i) => {
                    const value = c.cell(row)
                    const whole = typeof value !== 'string' || !!c.numeric
                    const any = c.fill || (widths.sized && !whole)
                    return (
                      <td key={c.header} data-end={c.numeric || undefined} data-code={c.code || undefined} data-fill={c.fill || undefined} data-whole={whole || undefined}>
                        {i === 0 ? button(row, key, name, c, any, value) : draw(row, c, any, value)}
                      </td>
                    )
                  })}
                </tr>
              )
            })}
            {parts && long.waiting && <PartRows parts={parts} columns={columns.length + (boxes ? 1 : 0)} />}
          </tbody>
        </table>
      </Still>
      {long.after}
    </>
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
