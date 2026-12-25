import { ChevronLeft, ChevronRight, CircleCheck, Inbox, SearchX } from 'lucide-react'
import { createContext, useCallback, useContext, useEffect, useId, useLayoutEffect, useRef, useState, type FocusEvent, type ReactNode, type RefObject } from 'react'
import { createPortal } from 'react-dom'
import { ActionButton } from './button'
import { HighlightRow, type Highlights } from './charts'
import { Sends } from './checked'
import { InSheet, Select } from './controls'
import { Cut, isLongText } from './cut'
import { useCopy } from './copy'
import { DownloadButton, DownloadStatus, type Download } from './download'
import { Secret } from './secret'
import { useSettings, type Save } from './edit'
import type { AnyFilter } from './filter'
import { isMoment, numberText, partsOf, type Moment } from './format'
import { Still, Time } from './moment'
import { useNoticed } from './motion'
import { usePhone, useScreen } from './screen'
import { isCounted, SortButton, SortFields, type Sort, type SortValue } from './sort'
import { LangContext, useTexts } from './texts'
import { Tip } from './tip'
import { narrowingOf, toolRow, type SearchBox } from './tools'
import { OWN, type Listed, type Parts } from './useparts'
import type { Action, Cell, Tone, UpTo5 } from './types'

// The bundler of the app replaces it, as it does for React.
declare const process: { env: { NODE_ENV?: string } }

const SHAPES: Record<Tone, ReactNode> = {
  ok: <><circle cx="8" cy="8" r="8" fill="currentColor" stroke="none" /><path d="M4.5 8.3l2.4 2.4 4.6-5" /></>,
  warn: <><path d="M8 .8 15.6 14.6H.4z" fill="currentColor" stroke="currentColor" strokeLinejoin="round" strokeWidth="1" /><path d="M8 6v4M8 12.3v.1" /></>,
  bad: <><rect width="16" height="16" rx="3" fill="currentColor" stroke="none" /><path d="M5 5l6 6M11 5l-6 6" /></>,
  off: <circle cx="8" cy="8" r="6.5" fill="none" stroke="currentColor" strokeWidth="2" />,
  busy: <path d="M8 1.5A6.5 6.5 0 1 1 1.5 8" fill="none" stroke="currentColor" strokeWidth="2.4" />,
}
/** Each tone has its own shape, so it reads without colour (WCAG 1.4.1). */
export function Glyph({ tone }: { tone: Tone }) {
  return (
    <svg className="croft-glyph" viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="var(--on-tone)" strokeWidth="1.8" strokeLinecap="round">
      {SHAPES[tone]}
    </svg>
  )
}

const LONGEST_LABEL = 14
/** The word carries the meaning, the colour only helps to find it. What is fine is plain grey text. A problem said
 *  in a word gets a filled label, a number only its colour, and a sentence a coloured mark: a filled sentence shouts.
 *  @beta */
export function Status({ tone, children }: { tone: Tone; children: string }) {
  // With its groups of thousands too, "12 000" or "12,000".
  const form = /^\d+([\s,]\d{3})*$/.test(children) ? 'number' : children.length > LONGEST_LABEL && tone !== 'ok' ? 'sentence' : 'word'
  const ref = useRef<HTMLSpanElement>(null)
  useNoticed(ref, children, tone === 'busy')
  return <span ref={ref} className="croft-status" data-tone={tone} data-form={form}>{(tone === 'busy' || form === 'sentence') && <Glyph tone={tone} />}{children}</span>
}

/** Internal: whether a cell has nothing to show. A date that cannot be read is nothing too. */
export const isEmpty = (value: Cell) => (isMoment(value) ? Number.isNaN(partsOf(value).at.getTime()) : (typeof value === 'object' ? value.text : value) === '')
/** Internal: the words of a cell, which may be too long for it. A number and a time are never cut. */
export const wordsOf = (value: Cell) => (typeof value === 'string' ? value : typeof value === 'object' && !isMoment(value) ? value.text : '')
/** Internal: the one way a cell is drawn, the empty one too. `code`: a number that is a name, such as a port, and is
 *  not grouped. `keepHour`: a moment of an earlier day has its hour too. */
export function CellValue({ value, code, keepHour }: { value: Cell; code?: boolean; keepHour?: boolean }) {
  const t = useTexts()
  const lang = useContext(LangContext)
  if (isEmpty(value)) return <span className="croft-none"><span aria-hidden="true">–</span><span className="croft-only">{t.none}</span></span>
  if (isMoment(value)) return <Time value={value} keepHour={keepHour} />
  if (typeof value === 'number' && !code) return numberText(value, lang)
  return typeof value === 'object' ? <Status tone={value.tone}>{value.text}</Status> : value
}
/** Internal: a value beside a name, which the app may give as markup of its own. */
const shownValue = (value: ReactNode | Moment) => (isMoment(value) || typeof value === 'number' ? <CellValue value={value} /> : value)

/** Internal: true inside a `Page` with `state`, which is Start. A table is short there. */
export const OnStart = createContext(false)
/** Rows of a table on Start. Five is our choice, nobody measured it. */
const ON_START = 5

type PageProps = { back?: { href: string; label: string }; children: ReactNode
  /** What matters most here, one to three numbers, over the full width above the groups. */
  highlights?: Highlights
  /** Groups of less weight. They stand to the right of the others in a wide window and below them in a narrow one. */
  aside?: ReactNode
  /** The export of the list that the page is for. It stands in the head, beside the main button. */
  download?: Download } & (
  | { action?: Action; save?: never }
  /** A page of settings: its changes wait and are saved together, from a bar at the bottom. That is its main button. */
  | { save: Save; action?: never }
) & (
  /** `status`: the one thing that is wrong with the subject of the page. */
  | { title: string; status?: { tone: Tone; text: string }; state?: never }
  /** An overview opens with a sentence about what matters most now, instead of a title. `tone` draws a mark beside it.
   *  `false` is for a sentence that is not about a state, such as "3 tasks today". */
  | { state: { tone: Tone | false; title: string }; title?: never; status?: never }
)
/** One screen. `action` is the only primary button a screen can have. The width follows from the content: two columns
 *  with `aside`, as wide for a table that is a screen of its own, narrow for settings, narrower for a form. @beta */
export function Page({ title, status, state, back, action, save, highlights, aside, download, children }: PageProps) {
  const heading = useScreen(title ?? state?.title ?? '')
  const settings = useSettings(save, () => heading.current?.focus({ preventScroll: true }))
  return (
    <OnStart value={!!state}><div className="croft-page" ref={settings.page} data-save={save ? '' : undefined}><Sends.Provider value={settings.around}>
      {back && <a className="croft-back" href={back.href}><ChevronLeft size={18} aria-hidden />{back.label}</a>}
      <header className="croft-head">
        {/* A sentence has the whole row also without a mark, so that on a phone the button goes under it. */}
        {state
          ? <div className="croft-state" data-tone={state.tone || undefined}>{state.tone && <Glyph tone={state.tone} />}<h1 ref={heading} tabIndex={-1}>{state.title}</h1></div>
          : <div className="croft-title"><h1 ref={heading} tabIndex={-1}>{title}</h1>{status && <Status tone={status.tone}>{status.text}</Status>}</div>}
        {download
          ? <div className="croft-head-end"><DownloadButton {...download} />{action && <ActionButton action={action} kind="primary" />}</div>
          : action && <ActionButton action={action} kind="primary" />}
      </header>
      {download && <DownloadStatus className="croft-head-status" busy={download.busy} error={download.error} />}
      {highlights && <HighlightRow items={highlights} />}
      {aside ? <div className="croft-columns"><div>{children}</div><div>{aside}</div></div> : children}
      {settings.bar}
    </Sends.Provider></div></OnStart>
  )
}

/** Internal: where a table in a `Section` puts its search and filters: between the name of the group and its box.
 *  `null` until the place is there, `undefined` outside a group. */
const ToolsPlace = createContext<HTMLElement | null | undefined>(undefined)

/** A named group in one box. @beta */
export function Section({ title, icon, children }: { title: string; icon?: ReactNode; children: ReactNode }) {
  const id = useId()
  const [place, setPlace] = useState<HTMLElement | null>(null)
  return (
    <section className="croft-section" aria-labelledby={id}>
      <h2 id={id}>{icon}{title}</h2>
      <div className="croft-tools-place" ref={setPlace} />
      <div><ToolsPlace value={place}>{children}</ToolsPlace></div>
    </section>
  )
}

/** @beta */
export function Rows({ children }: { children: ReactNode }) {
  return <div className="croft-rows">{children}</div>
}
type RowProps = { label: string; note?: string; icon?: ReactNode } & (
  /** `tip`: one short sentence about this row, on its name. Not on a row that opens something. */
  | { value?: ReactNode | Moment; href?: never; onPress?: never; control?: never; tip?: string }
  | { value?: ReactNode | Moment; href: string | undefined; onPress?: never; control?: never; tip?: never }
  /** The whole row opens something on this screen. */
  | { value?: ReactNode | Moment; onPress: () => void; href?: never; control?: never; tip?: never }
  | { control: ReactNode; value?: never; href?: never; onPress?: never; tip?: string }
)
/** An icon on a tint of the accent. It decorates a name beside it, so screen readers skip it. @beta */
export function Tile({ children }: { children: ReactNode }) {
  return <span className="croft-tile" aria-hidden="true">{children}</span>
}

/** Name on the left, one value or one control on the right. @beta */
export function Row({ label, note, icon, value, href, onPress, control, tip }: RowProps) {
  const body = (
    <>
      {icon && <Tile>{icon}</Tile>}
      <div className="croft-row-name">{tip ? <Tip text={tip}>{label}</Tip> : label}{note && <small>{note}</small>}</div>
      <div className="croft-row-value" data-control={control ? '' : undefined}>{control ?? (typeof value === 'string' && isLongText(value) ? <Cut text={value} stop={!href && !onPress} /> : shownValue(value))}{(href || onPress) && <ChevronRight size={18} aria-hidden />}</div>
    </>
  )
  if (onPress) return <button type="button" className="croft-row" onClick={onPress}><Still value={true}>{body}</Still></button>
  return href ? <a className="croft-row" href={href}><Still value={true}>{body}</Still></a> : <div className="croft-row">{body}</div>
}

/** Many facts at once, close together. For values that are read, not changed; otherwise use Rows. @beta */
export function Facts({ items }: { items: readonly (readonly [label: ReactNode, value: ReactNode | Moment])[] }) {
  return <dl className="croft-facts">{items.map(([label, value], i) => <div key={i}><dt>{label}</dt><dd>{shownValue(value)}</dd></div>)}</dl>
}

/** An address, identifier, version or number to compare or copy: fixed width, with a clear 0 and 1. `copy` adds a
 *  button that copies it, and names the value, such as "address". It is for what people carry elsewhere: an address, a
 *  key or an identifier, so only text takes it, never a number. `secret` is for a key: it is hidden at first, with a
 *  button that shows it, and copying does not show it. `secret="once"` is for a key that was just made and cannot be
 *  read again. Not in a row that opens something. @beta */
export function Code(props: { children: string; copy: string; secret?: boolean | 'once' } | { children: string | number; copy?: never; secret?: never }) {
  if (props.copy !== undefined) {
    return props.secret ? <Secret name={props.copy} value={props.children} once={props.secret === 'once'} /> : <Copied name={props.copy} value={props.children} />
  }
  return <span className="croft-code">{props.children}</span>
}
function Copied({ name, value }: { name: string; value: string }) {
  const shown = useRef<HTMLSpanElement>(null)
  const { button, refused } = useCopy({ name, value, shown })
  return <span className="croft-copyable"><span className="croft-copyline"><span className="croft-code" ref={shown}>{value}</span>{button}</span>{refused}</span>
}

/** Second-line information: there when asked for. @beta */
export function More({ label, children }: { label: string; children: ReactNode }) {
  return <details className="croft-more"><summary>{label}</summary><div>{children}</div></details>
}

/** Machine output, shown as it came. @beta */
export function Raw({ label, children }: { label: string; children: string }) {
  return <pre className="croft-raw" aria-label={label} tabIndex={0}>{children}</pre>
}

export type Failure = { text: string; onRetry: () => void
  /** Trying now. */
  busy?: boolean }
/** Something did not load. It never looks like an empty list, which would say that there is nothing. @beta */
export function Failed({ text, onRetry, busy }: Failure) {
  const t = useTexts()
  return <Message tone="bad" action={{ label: t.retry, onPress: onRetry, busy }}>{text}</Message>
}

/** Internal: a screen with nothing but a large mark, one sentence and the way out. The sentence is its title. */
function Lone({ tone, title, back, children }: { tone: 'bad' | 'off'; title: string; back?: { href: string; label: string }; children: ReactNode }) {
  const heading = useScreen(title)
  return (
    <div className="croft-page">
      {back && <a className="croft-back" href={back.href}><ChevronLeft size={18} aria-hidden />{back.label}</a>}
      <div className="croft-lone" data-tone={tone}>
        <Glyph tone={tone} />
        <div role={tone === 'bad' ? 'alert' : undefined}><h1 ref={heading} tabIndex={-1}>{title}</h1></div>
        {children}
      </div>
    </div>
  )
}
/** A whole screen that did not load, in place of its `Page`. `back` is where it was reached from. @beta */
export function FailedPage({ text, onRetry, busy, back }: Failure & { back?: { href: string; label: string } }) {
  const t = useTexts()
  return <Lone tone="bad" title={text} back={back}><ActionButton action={{ label: t.retry, onPress: onRetry, busy }} /></Lone>
}
/** The entry of this address is not there, in place of its `Page`. `list` leads to the others, and its words say so.
 *  @beta */
export function MissingPage({ text, list }: { text: string; list: { href: string; label: string } }) {
  return <Lone tone="off" title={text}><ActionButton action={list} /></Lone>
}

/** A message about one group, inside it. Messages about the app go to `Shell notices`. `ok` is only the answer to a
 *  test that the person started, such as "The connection works", and has nothing to press. What an action did is said
 *  in a `Toast`. Take the old answer away while the test runs again. @beta */
export function Message({ tone, children, action }: { children: string } & ({ tone: 'warn' | 'bad' | 'off'; action?: Action } | { tone: 'ok'; action?: never })) {
  return (
    <div className="croft-notice" data-tone={tone} role={tone === 'bad' ? 'alert' : 'status'}>
      <Glyph tone={tone} /><p>{children}</p>{action && <ActionButton action={action} />}
    </div>
  )
}

/** Share of a whole. `limits` says from what percentage it is a warning and an error. Only the app knows that, so it is
 *  required, and `false` means that no share is a problem, as with progress. @beta */
export function Meter({ label, value, max, text, limits }: { label: string; value: number; max: number; text: string; limits: { warn: number; bad: number } | false }) {
  const percent = max > 0 ? Math.min(100, Math.max(0, (value / max) * 100)) : 0
  return (
    <div className="croft-meter" data-tone={!limits ? undefined : percent >= limits.bad ? 'bad' : percent >= limits.warn ? 'warn' : undefined}>
      <span>{label}</span><span className="croft-meter-value">{text}</span>
      <div className="croft-meter-track" role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={max} aria-valuenow={value} aria-valuetext={text}>
        <div className="croft-meter-fill" style={{ width: `${percent}%` }} />
      </div>
    </div>
  )
}

export type EmptyState = { title: string; text?: string; icon?: ReactNode } & (
  /** Nothing yet: `action` is the first step, when there is one. */
  | { done?: false; action?: Action }
  /** All done: a calm sentence, with nothing to press. */
  | { done: true; action?: never }
)
/** Nothing here: says so, and what to do about it. A list that filters have emptied says that itself. @beta */
export function Empty({ title, text, icon, action, done }: EmptyState) {
  const Mark = done ? CircleCheck : Inbox
  return (
    <div className="croft-empty">
      <span aria-hidden="true">{icon ?? <Mark size={36} strokeWidth={1.5} />}</span>
      <strong>{title}</strong>{text && <p>{text}</p>}{action && <ActionButton action={action} />}
    </div>
  )
}
/** Internal: the filters hide everything. */
export function NoMatch({ onClear }: { onClear: () => void }) {
  const t = useTexts()
  return <Empty title={t.noMatch} icon={<SearchX size={36} strokeWidth={1.5} />} action={{ label: t.clearFilters, onPress: onClear }} />
}

/** Grey lines in the shape of what is coming, so the page does not jump. For anything but a table, which has its own.
 *  @beta */
export function Loading({ lines = 3 }: { lines?: number }) {
  const t = useTexts()
  return <div className="croft-loading"><span className="croft-only" role="status">{t.loading}</span>{Array.from({ length: lines }, (_, i) => <span key={i} className="croft-bone" />)}</div>
}
/** Internal: placeholder rows of a table. */
export function BoneRows({ columns, rows, part }: { columns: number; rows: number; part?: boolean }) {
  return Array.from({ length: rows }, (_, y) => <tr key={y} className={part ? 'croft-part' : undefined} aria-hidden="true">{Array.from({ length: columns }, (_, x) => <td key={x}><span className="croft-bone" /></td>)}</tr>)
}

/** Internal: what a Workbench hides rows with. `view` changes with its search and filters, and `clear` is there while
 *  one of them hides something. */
export const Narrowing = createContext<{ view: string; clear?: () => void }>({ view: '' })

/** Rows drawn at first, and with each further portion. */
const PORTION = 50
/** Internal: a long list draws its rows in portions, the next one before the person reaches the end. The app and the
 *  library hold all rows, so sorting, search, filters and "Select all" work on all of them. `view` says what decides
 *  the order and the choice: when it changes, the list starts from the top. `selected` and `focus` are rows that have
 *  to be drawn. A list with `most` never draws more, and it is not a long one. A list in `parts` asks for its next part
 *  where a long list draws its next rows: before the person or the keyboard reaches the end. */
export function useDrawn<T>({ rows, rowKey, view, selected, focus, most, parts, list }: {
  rows: readonly T[] | undefined; rowKey: (row: T) => string; view: string; selected?: string; focus?: { key: string }
  most?: number; parts?: Listed
  /** The table, for the row that takes the focus after "Try again". */
  list: RefObject<HTMLTableElement | null>
}) {
  const t = useTexts()
  const lang = useContext(LangContext)
  const [kept, keep] = useState<{ view: string; count: number; came?: number; selected?: string; focus?: { key: string } }>({ view, count: PORTION })
  const own = parts?.[OWN]
  let next = kept
  if (rows) {
    const upTo = (key: string | undefined) => {
      const at = key === undefined ? -1 : rows.findIndex((row) => rowKey(row) === key)
      return at < 0 ? 0 : Math.ceil((at + 10) / PORTION) * PORTION
    }
    if (next.view !== view) next = { ...next, view, count: PORTION, came: undefined }
    else if (next.selected !== selected || next.focus !== focus) next = { view, selected, focus, count: Math.max(next.count, upTo(selected), upTo(focus?.key)) }
    // A list that became much shorter does not draw as much as before when it grows again.
    else if (next.count > PORTION && next.count >= rows.length + PORTION) next = { ...next, count: Math.max(PORTION, Math.ceil(rows.length / PORTION) * PORTION) }
    // A part came after all that was there had been drawn: its first rows are drawn at once, where the grey ones stood.
    if (own && next.came !== rows.length) {
      const all = next.came !== undefined && next.came > 0 && next.count >= next.came
      next = { ...next, came: rows.length, count: all ? Math.max(next.count, next.came! + PORTION) : next.count }
    }
  }
  if (next !== kept) keep(next)
  const total = rows?.length ?? 0
  const drawn = Math.min(next.count, total, most ?? total)
  const long = most === undefined && (total > PORTION || !!own?.more || !!own?.cut)
  /** The next part may be asked for now. */
  const askable = most === undefined && !!rows && !!own?.more && own.step === 'idle'
  const latest = useRef(own?.next)
  useLayoutEffect(() => { latest.current = own?.next })
  const more = useCallback(() => keep((now) => ({ ...now, count: now.count + PORTION })), [])
  const end = useRef<HTMLParagraphElement>(null)
  const [asked, ask] = useState(0)
  useEffect(() => {
    const line = end.current
    if (!line || (drawn >= total && !askable)) return
    // Nothing comes while the focus is on the end line or under it and in view: new rows would push it out of the window.
    const pushes = () => {
      const at = document.activeElement
      // The bar of selected rows lies over the list: new rows do not move it.
      if (!at || at === document.body || at.closest('.croft-bar')) return false
      const [box, edge] = [at.getBoundingClientRect(), line.getBoundingClientRect()]
      return (at === line || (box.top >= edge.bottom - 1 && box.left < edge.right && box.right > edge.left)) && box.top < innerHeight && box.bottom > 0
    }
    const again = () => ask((n) => n + 1)
    const watch = new IntersectionObserver((seen) => {
      if (!seen.some((s) => s.isIntersecting)) return
      if (!pushes()) { if (drawn < total) more(); else latest.current!(); return }
      addEventListener('scroll', again, { capture: true, passive: true, once: true })
      addEventListener('focusin', again, { once: true })
    })
    watch.observe(line.firstElementChild!)
    return () => {
      watch.disconnect()
      removeEventListener('scroll', again, { capture: true })
      removeEventListener('focusin', again)
    }
  }, [drawn, total, askable, asked, more])
  // "Try again" leaves when the rows come, and the focus goes on to the first of them.
  const was = useRef({ total, again: false })
  useLayoutEffect(() => {
    const before = was.current
    was.current = { total, again: own?.step === 'again' }
    if (!before.again || total <= before.total || (document.activeElement && document.activeElement !== document.body)) return
    const row = list.current?.tBodies[0].rows[before.total]
    ;(row?.querySelector<HTMLElement>('[data-key], a, button') ?? list.current)?.focus({ preventScroll: true })
  })
  // The number of rows is said when the person changes what the list shows, not on the first drawing.
  const [first] = useState(view)
  const [moved, setMoved] = useState(false)
  if (!moved && view !== first) setMoved(true)
  const number = (n: number) => numberText(n, lang)
  // In parts the number is that of the view, also while only some of its rows have come.
  const all = parts ? parts.total : total
  const waiting = drawn >= total
  return {
    drawn, long, waiting,
    /** For `aria-rowcount`: the rows of the view and the header, -1 while nobody knows. */
    count: (header: number) => (!long ? undefined : all === undefined ? -1 : all + header),
    /** For `onFocus` of the body: the keyboard and a screen reader can move without scrolling first. */
    near: (e: FocusEvent) => {
      const at = (e.target as HTMLElement).closest('tr')?.sectionRowIndex
      if (at === undefined || !long) return
      if (drawn < total && at >= drawn - 10) more()
      if (askable && at >= total - 10) own!.next()
    },
    status: (
      <>
        <span className="croft-only" role="status">{moved && rows ? `${t.total}: ${parts ? parts.count : number(total)}` : ''}</span>
        {own && <span className="croft-only" role="status">{own.step === 'asking' && total > 0 ? t.loadingMore : ''}</span>}
      </>
    ),
    /** The way past a long list, for the keyboard. */
    before: long && <button type="button" className="croft-button croft-skip-rows" onClick={() => end.current!.focus()}>{t.skipList}</button>,
    after: long && (
      <p className="croft-shown" ref={end} tabIndex={-1}>
        <span className="croft-reach" aria-hidden="true" />
        {own?.cut && waiting ? t.cutAt(total, number(total)) : <>{t.shown}: {number(drawn)}{all !== undefined && <> {t.outOf} {number(all)}</>}</>}
      </p>
    ),
  }
}

/** Internal: after the last row of a list in parts: grey rows while the next part comes, or why it did not and the way
 *  to try again. `columns` counts the cells of a row. `lines`: the two lines of a phone, with a box and a value. */
export function PartRows({ parts, columns, lines }: { parts: Listed; columns: number; lines?: { tick: boolean; end: boolean } }) {
  const t = useTexts()
  const { step, loaded, retry } = parts[OWN]
  if (!loaded || step === 'idle') return null
  if (step !== 'asking') {
    return <tr className="croft-part"><td colSpan={columns}><Failed text={t.partFailed} onRetry={retry} busy={step === 'again'} /></td></tr>
  }
  if (!lines) return <BoneRows columns={columns} rows={3} part />
  return [0, 1, 2].map((y) => (
    <tr key={y} className="croft-part" aria-hidden="true">{lines.tick && <td />}<td data-main colSpan={lines.end ? 2 : 1}><span className="croft-bone" /><span className="croft-bone" /></td></tr>
  ))
}

/** Internal: the button that clears the filters is gone with the empty list, so the list takes the focus. */
export function useRefocus() {
  const list = useRef<HTMLTableElement>(null)
  const asked = useRef(false)
  useEffect(() => {
    if (!asked.current || !list.current) return
    asked.current = false
    list.current.focus({ preventScroll: true })
  })
  return { list, after: (clear: () => void) => () => { asked.current = true; clear() } }
}

const LONG_WORD = /\S{21}/
/** The least width of a column with a long text that is cut in one line. With less, the table is too narrow. */
const ROOM = 180

/** A table wider than its box, or too narrow for a long text in one line, gets `data-tight`, one step at a time, and
 *  croft.css says what each step gives up. */
function useFit(table: RefObject<HTMLTableElement | null>) {
  useLayoutEffect(() => {
    const own = table.current
    const box = own?.parentElement
    if (!own || !box) return
    const fit = () => {
      delete own.dataset.tight
      const { paddingLeft, paddingRight } = getComputedStyle(box)
      const room = box.clientWidth - parseFloat(paddingLeft) - parseFloat(paddingRight)
      // WebKit gives a table in a grid the width of the grid while its cells reach out: only `scrollWidth` says so. It
      // may be one pixel over in a table that fits, so that pixel does not count.
      const wide = () => Math.max(own.offsetWidth, own.scrollWidth - 1) > room + 0.5
      // A narrow list has no columns, so there a long text has the whole row.
      const squeezed = () => [...own.querySelectorAll<HTMLElement>('td[data-cut]')].some((td) => td.offsetWidth < ROOM && getComputedStyle(td).display === 'table-cell')
      if (wide() || squeezed()) own.dataset.tight = 'columns'
      if (wide()) own.dataset.tight = 'words'
    }
    fit()
    // In the next frame: a change of size inside the observer is an error of the browser.
    let frame = 0
    const seen = new ResizeObserver(() => { cancelAnimationFrame(frame); frame = requestAnimationFrame(fit) })
    seen.observe(box)
    return () => { seen.disconnect(); cancelAnimationFrame(frame) }
  })
}

export type Column<T> = { header: string; cell: (row: T) => Cell; numeric?: boolean; code?: boolean
  /** The address of this cell. A press on it opens this, not what `rowHref` opens. `undefined`: no link in this row.
   *  The first column has none, because its link is `rowHref`. */
  href?: (row: T) => string | undefined
  /** What the column sorts by. A number for a rank, a size or a time: the first press puts the largest on top. */
  sort?: (row: T) => SortValue }

/** The same order for a narrow place, where the table has no headers to press: one choice above it. */
function TableOrder<T>({ columns, rows, sort, onSort }: { columns: readonly Column<T>[]; rows: readonly T[] | undefined; sort: Sort; onSort: (next: Sort) => void }) {
  const t = useTexts()
  const options = columns.flatMap((c, i) => {
    if (!c.sort) return []
    const number = !!rows?.length && isCounted(c.sort(rows[0]))
    const up = { value: `${i}:up`, label: `${c.header}: ${number ? t.ascending.toLowerCase() : t.fromA}` }
    const down = { value: `${i}:down`, label: `${c.header}: ${number ? t.descending.toLowerCase() : t.fromZ}` }
    // What the first press on a header gives comes first.
    return number ? [down, up] : [up, down]
  })
  const at = columns.findIndex((c) => c.header === sort.by)
  return (
    <div className="croft-table-order">
      <Select label={t.order} value={`${at}:${sort.down ? 'down' : 'up'}`} options={options}
        onChange={(value) => { const [i, way] = value.split(':'); onSort({ by: columns[Number(i)].header, down: way === 'down' }) }} />
    </div>
  )
}

/** The columns of a `DataTable`: from one to five, and the first one without `href`, because its link is `rowHref`. Give
 *  columns that stand on their own this type, `const columns: TableColumns<Task> = [ … ]`: without it the compiler sees a
 *  list of any length and refuses it. */
export type TableColumns<T> = UpTo5<Column<T>, Column<T> & { href?: never }>

/** What hides rows of a table and stands in a row above its box. With a search or filters the table clears them
 *  itself, so it takes no `onClearFilters`: all that hides its rows is in that row. */
type TableTools =
  | { search?: never; filters?: never; download?: never
    /** Give it while a filter or a search of the page hides rows. An empty table then says that nothing matches, and
     *  offers to clear them. A table in a `Workbench` knows this by itself. */
    onClearFilters?: () => void }
  | ({ onClearFilters?: never
    /** The export of the list. It ends the row. */
    download?: Download } & (
    /** `search` finds by text and stays in view at every width. `filters` take several values or days, and each chosen
     *  value gets a pill. On a phone they are in a sheet, with the order of the table. */
    | { search: SearchBox; filters?: readonly AnyFilter[] }
    | { search?: SearchBox; filters: readonly AnyFilter[] }
  ))

/** Where the rows of a list come from: all of them from the app, or in parts from `useParts`. */
export type Source<T> =
  /** `failed`: the rows could not be read. It stands in place of the list. */
  | { rows: readonly T[] | undefined; parts?: never; failed?: Failure }
  /** A list that the server gives in parts. The server sorts it: a column has `sort` when the server can sort by it. */
  | { parts: Parts<T>; rows?: never; failed?: never }

/** At most five columns; the rest belongs on the row's own page (`rowHref`). `empty` is required.
 *  `rows` undefined means they are still loading. A long table draws its rows while the person scrolls. On Start, which
 *  is a `Page` with `state`, it draws five rows and links to the whole list (`allHref`). @beta */
export function DataTable<T>({ label, columns, rows: given, parts, rowKey, rowHref, allHref, rowIcon, failed: unread, empty, sort, onSort, onClearFilters, search, filters, download }: {
  label: string; columns: TableColumns<T>; rowKey: (row: T) => string
  rowHref?: (row: T) => string; rowIcon?: (row: T) => ReactNode; empty: EmptyState
  /** The page with the whole list. On Start a table with more than five rows needs it, and says how many there are.
   *  Give all rows: the table takes the first five itself. */
  allHref?: string
} & Source<T> & TableTools & ({ sort?: undefined; onSort?: undefined } | {
  /** Both together. With `rows`, from `useSorted`, which also gives them. With `parts`, held by the app and part of the
   *  `view` of `useParts`. */
  sort: Sort; onSort: (next: Sort) => void
})) {
  const t = useTexts()
  const rows = parts ? parts.rows : given
  const own = parts?.[OWN]
  const failed = parts ? own!.first : unread
  // The header and the order go on knowing what a column holds while a new view comes.
  const known = rows ?? (own?.sample === undefined ? undefined : [own.sample as T])
  const [waited] = useState(!rows)
  const around = useContext(Narrowing)
  // A table with a search or filters of its own knows what they hide, and takes nothing from around it.
  const tooled = !!(search || filters)
  const narrowing = tooled ? narrowingOf(search, filters) : around
  const clear = onClearFilters ?? narrowing.clear
  const lang = useContext(LangContext)
  const phone = usePhone()
  const place = useContext(ToolsPlace)
  const [sortPlace, setSortPlace] = useState<HTMLElement | null>(null)
  // With filters, a phone has the order in their sheet and not above the table.
  const sorts = !!sort && columns.some((c) => c.sort)
  const inSheet = phone && !!filters?.length && sorts
  const most = useContext(OnStart) ? ON_START : undefined
  const refocus = useRefocus()
  const long = useDrawn({ rows, rowKey, most, parts, list: refocus.list, view: `${narrowing.view}\n${!!onClearFilters}\n${sort?.by}\n${!!sort?.down}\n${own?.turn}` })
  useFit(refocus.list)
  const cut = most !== undefined && !!rows && (rows.length > most || !!own?.more || !!own?.cut)
  if (cut && !allHref && process.env.NODE_ENV !== 'production') {
    throw new Error(`The DataTable "${label}" stands on Start (a Page with state) and has ${parts ? parts.count : rows.length} rows. Start shows ${most}: give the table allHref, the address of the page with the whole list.`)
  }
  const row = tooled && (
    <>
      <search className="croft-bench-tools" aria-label={label}>
        {toolRow(phone, { search, filters, download, count: parts ? parts.count : rows && numberText(rows.length, lang), sorts: inSheet, setPlace: setSortPlace })}
      </search>
      {phone && download && <DownloadStatus className="croft-tools-status" busy={download.busy} error={download.error} />}
    </>
  )
  // The row stays where it is, whatever the table below says, so that the search keeps the focus while the person types.
  const framed = (body: ReactNode) => (
    <>
      {row && (place === undefined ? row : place && createPortal(row, place))}
      {body}
      {inSheet && sortPlace && createPortal(<InSheet value={true}><SortFields columns={columns} rows={known} sort={sort!} onSort={onSort!} /></InSheet>, sortPlace)}
    </>
  )
  if (failed) return framed(<Failed {...failed} />)
  if (rows?.length === 0 && !own?.more) return framed(<>{long.status}{clear ? <NoMatch onClear={refocus.after(clear)} /> : <Empty {...empty} />}</>)
  return framed(
    <>
      {long.status}
      {parts && most === undefined && <p className="croft-total">{parts.count ? `${t.total}: ${parts.count}` : <span className="croft-bone" />}</p>}
      {sorts && !inSheet && <TableOrder columns={columns} rows={known} sort={sort} onSort={onSort!} />}
      {long.before}
      {/* A time in a list is text alone: no tip and no stop for the Tab key, and a press on it is one on the row. */}
      <Still value={true}>
        <table className="croft-table" ref={refocus.list} tabIndex={-1} data-arrived={(waited && !!rows) || undefined} aria-label={rows ? label : `${label}: ${t.loading}`} aria-busy={!rows} aria-rowcount={long.count(1)}>
          <thead>
            <tr aria-rowindex={long.long ? 1 : undefined}>
              {columns.map((c) => (
                <th key={c.header} scope="col" data-end={c.numeric || undefined} aria-sort={c.sort && sort?.by === c.header ? (sort.down ? 'descending' : 'ascending') : undefined}>
                  {c.sort && sort ? <><SortButton column={c} rows={known} sort={sort} onSort={onSort} /><span>{c.header}</span></> : c.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody onFocus={long.near}>
            {!rows && <BoneRows columns={columns.length} rows={5} />}
            {rows?.slice(0, long.drawn).map((row, y) => (
              <tr key={rowKey(row)} aria-rowindex={long.long ? y + 2 : undefined}>
                {columns.map((c, i) => {
                  const value = c.cell(row)
                  const shown = <CellValue value={value} code={c.code} />
                  const href = i > 0 && !isEmpty(value) && c.href?.(row)
                  const words = wordsOf(value)
                  const cuts = isLongText(words)
                  // Without a link of its own or of its row, the cut text is what the keyboard stops on.
                  const body = cuts ? <Cut text={words} stop={!href && !rowHref}>{shown}</Cut> : shown
                  return (
                    <td key={c.header} data-long={LONG_WORD.test(words) || undefined} data-cut={cuts || undefined} data-label={c.header} data-end={c.numeric || undefined} data-code={c.code || undefined}>
                      {i > 0 ? (href ? <a className="croft-cell-link" href={href}>{body}</a>
                        // Over the cover of the row's link, so that the pointer reaches the text. A press still opens the
                        // row, and the keyboard has the link of the row for that.
                        : cuts && rowHref ? <a className="croft-cell-cover" href={rowHref(row)} tabIndex={-1}>{body}</a> : body) : (
                        <span className="croft-named">
                          {rowIcon && <Tile>{rowIcon(row)}</Tile>}{rowHref ? <a className="croft-row-link" href={rowHref(row)}>{body}</a> : body}
                        </span>
                      )}
                      {/* The part of the row's link in this cell, for a pointer alone (croft.css). */}
                      {i > 0 && rowHref && <a className="croft-row-cover" href={rowHref(row)} tabIndex={-1} aria-hidden="true" />}
                    </td>
                  )
                })}
              </tr>
            ))}
            {parts && most === undefined && long.waiting && <PartRows parts={parts} columns={columns.length} />}
          </tbody>
        </table>
      </Still>
      {long.after}
      {cut && (allHref
        ? <ActionButton action={{ label: `${t.showAll} (${parts ? parts.count : numberText(rows.length, lang)})`, href: allHref }} />
        // Only a build for production comes here without the link: it says that there is more.
        : <p className="croft-shown">{t.shown}: {most} {t.outOf} {parts ? parts.count : numberText(rows.length, lang)}</p>)}
    </>,
  )
}
