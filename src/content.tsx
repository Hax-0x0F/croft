import { ChevronLeft, ChevronRight, Inbox } from 'lucide-react'
import { useId, useRef, useState, type ReactNode } from 'react'
import { ActionButton } from './button'
import { HighlightRow, type Highlights } from './charts'
import { SaveBar, type Save } from './edit'
import { useNoticed } from './motion'
import { useScreen } from './screen'
import { useTexts } from './texts'
import { Tip } from './tip'
import type { Action, Tone, UpTo5 } from './types'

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
 *  in a word gets a filled label, a number only its colour, and a sentence a coloured mark: a filled sentence shouts. */
export function Status({ tone, children }: { tone: Tone; children: string }) {
  const form = /^\d+$/.test(children) ? 'number' : children.length > LONGEST_LABEL && tone !== 'ok' ? 'sentence' : 'word'
  const ref = useRef<HTMLSpanElement>(null)
  useNoticed(ref, children, tone === 'busy')
  return <span ref={ref} className="croft-status" data-tone={tone} data-form={form}>{(tone === 'busy' || form === 'sentence') && <Glyph tone={tone} />}{children}</span>
}

type PageProps = { back?: { href: string; label: string }; children: ReactNode
  /** What matters most here, one to three numbers, over the full width above the groups. */
  highlights?: Highlights
  /** Groups of less weight. They stand to the right of the others in a wide window and below them in a narrow one. */
  aside?: ReactNode } & (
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
 *  with `aside`, as wide for a table that is a screen of its own, narrow for settings, narrower for a form. */
export function Page({ title, status, state, back, action, save, highlights, aside, children }: PageProps) {
  const heading = useScreen(title ?? state?.title ?? '')
  return (
    <div className="croft-page">
      {back && <a className="croft-back" href={back.href}><ChevronLeft size={18} aria-hidden />{back.label}</a>}
      <header className="croft-head">
        {state?.tone
          ? <div className="croft-state" data-tone={state.tone}><Glyph tone={state.tone} /><h1 ref={heading} tabIndex={-1}>{state.title}</h1></div>
          : <div className="croft-title"><h1 ref={heading} tabIndex={-1}>{title ?? state?.title}</h1>{status && <Status tone={status.tone}>{status.text}</Status>}</div>}
        {action && <ActionButton action={action} kind="primary" />}
      </header>
      {highlights && <HighlightRow items={highlights} />}
      {aside ? <div className="croft-columns"><div>{children}</div><div>{aside}</div></div> : children}
      {save && <SaveBar {...save} onLeft={() => heading.current?.focus({ preventScroll: true })} />}
    </div>
  )
}

/** A named group in one box. */
export function Section({ title, icon, children }: { title: string; icon?: ReactNode; children: ReactNode }) {
  const id = useId()
  return (
    <section className="croft-section" aria-labelledby={id}>
      <h2 id={id}>{icon}{title}</h2>
      <div>{children}</div>
    </section>
  )
}

export function Rows({ children }: { children: ReactNode }) {
  return <div className="croft-rows">{children}</div>
}
type RowProps = { label: string; note?: string; icon?: ReactNode } & (
  /** `tip`: one short sentence about this row, on its name. Not on a row that opens something. */
  | { value?: ReactNode; href?: never; onPress?: never; control?: never; tip?: string }
  | { value?: ReactNode; href: string | undefined; onPress?: never; control?: never; tip?: never }
  /** The whole row opens something on this screen. */
  | { value?: ReactNode; onPress: () => void; href?: never; control?: never; tip?: never }
  | { control: ReactNode; value?: never; href?: never; onPress?: never; tip?: string }
)
/** An icon on a tint of the accent. It decorates a name beside it, so screen readers skip it. */
export function Tile({ children }: { children: ReactNode }) {
  return <span className="croft-tile" aria-hidden="true">{children}</span>
}

/** Name on the left, one value or one control on the right. */
export function Row({ label, note, icon, value, href, onPress, control, tip }: RowProps) {
  const body = (
    <>
      {icon && <Tile>{icon}</Tile>}
      <div className="croft-row-name">{tip ? <Tip text={tip}>{label}</Tip> : label}{note && <small>{note}</small>}</div>
      <div className="croft-row-value" data-control={control ? '' : undefined}>{control ?? value}{(href || onPress) && <ChevronRight size={18} aria-hidden />}</div>
    </>
  )
  if (onPress) return <button type="button" className="croft-row" onClick={onPress}>{body}</button>
  return href ? <a className="croft-row" href={href}>{body}</a> : <div className="croft-row">{body}</div>
}

/** Many facts at once, close together. For values that are read, not changed; otherwise use Rows. */
export function Facts({ items }: { items: readonly (readonly [label: ReactNode, value: ReactNode])[] }) {
  return <dl className="croft-facts">{items.map(([label, value], i) => <div key={i}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
}

/** An address, identifier, version or number to compare or copy: fixed width, with a clear 0 and 1. */
export function Code({ children }: { children: string | number }) {
  return <span className="croft-code">{children}</span>
}

/** Second-line information: there when asked for. */
export function More({ label, children }: { label: string; children: ReactNode }) {
  return <details className="croft-more"><summary>{label}</summary><div>{children}</div></details>
}

/** Machine output, shown as it came. */
export function Raw({ label, children }: { label: string; children: string }) {
  return <pre className="croft-raw" aria-label={label} tabIndex={0}>{children}</pre>
}

export type Failure = { text: string; onRetry: () => void
  /** Trying now. */
  busy?: boolean }
/** Something did not load. It never looks like an empty list, which would say that there is nothing. */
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
/** A whole screen that did not load, in place of its `Page`. `back` is where it was reached from. */
export function FailedPage({ text, onRetry, busy, back }: Failure & { back?: { href: string; label: string } }) {
  const t = useTexts()
  return <Lone tone="bad" title={text} back={back}><ActionButton action={{ label: t.retry, onPress: onRetry, busy }} /></Lone>
}
/** The entry of this address is not there, in place of its `Page`. `list` leads to the others, and its words say so. */
export function MissingPage({ text, list }: { text: string; list: { href: string; label: string } }) {
  return <Lone tone="off" title={text}><ActionButton action={list} /></Lone>
}

/** A message about one group, inside it. Messages about the app go to `Shell notices`. */
export function Message({ tone, children, action }: { tone: 'warn' | 'bad' | 'off'; children: string; action?: Action }) {
  return (
    <div className="croft-notice" data-tone={tone} role={tone === 'bad' ? 'alert' : 'status'}>
      <Glyph tone={tone} /><p>{children}</p>{action && <ActionButton action={action} />}
    </div>
  )
}

/** Share of a whole. `limits` says from what percentage it is a warning and an error. Only the app knows that, so it is
 *  required, and `false` means that no share is a problem, as with progress. */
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

export type EmptyState = { title: string; text?: string; icon?: ReactNode; action?: Action }
/** Nothing here yet: says so, and what to do about it. */
export function Empty({ title, text, icon, action }: EmptyState) {
  return (
    <div className="croft-empty">
      <span aria-hidden="true">{icon ?? <Inbox size={36} strokeWidth={1.5} />}</span>
      <strong>{title}</strong>{text && <p>{text}</p>}{action && <ActionButton action={action} />}
    </div>
  )
}

/** Grey lines in the shape of what is coming, so the page does not jump. For anything but a table, which has its own. */
export function Loading({ lines = 3 }: { lines?: number }) {
  const t = useTexts()
  return <div className="croft-loading"><span className="croft-only" role="status">{t.loading}</span>{Array.from({ length: lines }, (_, i) => <span key={i} className="croft-bone" />)}</div>
}
/** Internal: placeholder rows of a table. */
export function BoneRows({ columns, rows }: { columns: number; rows: number }) {
  return Array.from({ length: rows }, (_, y) => <tr key={y} aria-hidden="true">{Array.from({ length: columns }, (_, x) => <td key={x}><span className="croft-bone" /></td>)}</tr>)
}

export type Column<T> = { header: string; cell: (row: T) => ReactNode; numeric?: boolean; code?: boolean }
/** At most five columns; the rest belongs on the row's own page (`rowHref`). `empty` is required.
 *  `rows` undefined means they are still loading. */
export function DataTable<T>({ label, columns, rows, rowKey, rowHref, rowIcon, failed, empty }: {
  /** The rows could not be read. It stands in place of the table. */
  failed?: Failure
  label: string; columns: UpTo5<Column<T>>; rows: readonly T[] | undefined; rowKey: (row: T) => string
  rowHref?: (row: T) => string; rowIcon?: (row: T) => ReactNode; empty: EmptyState
}) {
  const t = useTexts()
  const [waited] = useState(!rows)
  if (failed) return <Failed {...failed} />
  if (rows?.length === 0) return <Empty {...empty} />
  return (
    <table className="croft-table" data-arrived={(waited && !!rows) || undefined} aria-label={rows ? label : `${label}: ${t.loading}`} aria-busy={!rows}>
      <thead><tr>{columns.map((c) => <th key={c.header} scope="col" data-end={c.numeric || undefined}>{c.header}</th>)}</tr></thead>
      <tbody>
        {!rows && <BoneRows columns={columns.length} rows={5} />}
        {rows?.map((row) => (
          <tr key={rowKey(row)}>
            {columns.map((c, i) => (
              <td key={c.header} data-label={c.header} data-end={c.numeric || undefined} data-code={c.code || undefined}>
                {i > 0 ? c.cell(row) : (
                  <span className="croft-named">
                    {rowIcon && <Tile>{rowIcon(row)}</Tile>}{rowHref ? <a href={rowHref(row)}>{c.cell(row)}</a> : c.cell(row)}
                  </span>
                )}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  )
}
