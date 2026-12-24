// Question 2: the width of a column. The list is drawn by hand with the classes of DataGrid, because the library has no
// widths: the line between two names is the handle.
import { Menu } from '@base-ui/react/menu'
import { ArrowDown, ArrowLeftRight, ArrowUp, ChevronsUpDown, FileText, Minus, Plus, RotateCcw } from 'lucide-react'
import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react'
import { Facts, Pane, Section, Status, Tile, useSorted, Workbench, type GridColumn, type Sort } from '../../../src'
import { CellValue } from '../../../src/content'
import { FILES, hours, mb, TASKS, type File, type Task } from './data'
import { useActs, useSaid, Win, type Props } from './shared'

/** `width`: where the column starts. One column has none and takes what is left. */
type Sized<T> = GridColumn<T> & Named
/** `least`: a state and a time are never cut, a name may be. */
type Named = { header: string; width?: number; least?: number }
const LEAST = 84, LEAST_REST = 150, STEP = 24
const least = (c: Named) => c.least ?? (c.width === undefined ? LEAST_REST : LEAST)

const TASK: readonly Sized<Task>[] = [
  { header: 'Zadanie', cell: (x) => x.name, sort: (x) => x.name },
  { header: 'Projekt', cell: (x) => x.project, width: 130, yields: true, sort: (x) => x.project },
  { header: 'Dla kogo', cell: (x) => x.who, width: 170, sort: (x) => x.who },
  { header: 'Praca', cell: (x) => hours(x.hours), width: 90, numeric: true, yields: true, sort: (x) => x.hours || 0 },
  { header: 'Termin', cell: (x) => x.due, width: 150, least: 126, sort: (x) => x.days },
  { header: 'Stan', cell: (x) => x.state, width: 136, least: 136, sort: (x) => x.state.text },
]
const FILE: readonly Sized<File>[] = [
  { header: 'Nazwa', cell: (x) => x.name, sort: (x) => x.name },
  { header: 'Folder', cell: (x) => x.folder, width: 130, yields: true, sort: (x) => x.folder },
  { header: 'Rozmiar', cell: (x) => mb(x.size), width: 110, least: 100, numeric: true, sort: (x) => x.size },
  { header: 'Wersje', cell: (x) => x.versions, width: 100, numeric: true, yields: true, sort: (x) => x.versions },
  { header: 'Zmienił', cell: (x) => x.who, width: 160, sort: (x) => x.who },
  { header: 'Zmieniony', cell: (x) => x.changed, width: 146, least: 138, sort: (x) => -x.ago },
]

/** The same as two presses on the first edge, for a person who looks before they try. */
const WIDEN = ['fit', 'Dopasuj pierwszą kolumnę'] as const
const widen = () => document.querySelector('.w-edge')?.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 2 }))

export function Widths({ v, p, lines }: Props) {
  const scrolls = v === 3
  return <div className="lines widths" data-lines={lines} data-grip={v === 2 ? 'always' : 'near'} data-scrolls={scrolls || undefined}>{p === 'a' ? <Tasks scrolls={scrolls} /> : <Files scrolls={scrolls} />}</div>
}

function Tasks({ scrolls }: { scrolls: boolean }) {
  const [open, setOpen] = useState<string>()
  const [text, setText] = useState('')
  const [said, say] = useSaid()
  const list = useSorted(TASKS.filter((x) => `${x.name} ${x.who}`.toLowerCase().includes(text.trim().toLowerCase())), TASK, { by: 'Termin' })
  const task = TASKS.find((x) => x.id === open)
  const acts = useActs([WIDEN, ['side', task ? 'Zamknij szczegóły' : 'Otwórz szczegóły']], (id) => (id === 'fit' ? widen() : setOpen(task ? undefined : 'Z-52')))
  return (
    <Win kind="tasks" here={1}>
      <Workbench title="Zadania" count={String(list.rows.length)} search={{ label: 'Szukaj zadania', value: text, onChange: setText }}
        detail={task && (
          <Pane title={task.name} status={<Status tone={task.state.tone}>{task.state.text}</Status>} onClose={() => setOpen(undefined)} actions={[{ label: 'Zakończ', onPress: () => say('To próbka: zadanie zostaje na liście.') }, { label: 'Przełóż na jutro', onPress: () => say('To próbka: termin się nie zmienia.') }]}>
            <Section title="Opis"><p>{task.text}</p></Section>
            <Section title="Dane"><Facts items={[['Projekt', task.project], ['Dla kogo', task.who], ['Termin', task.due], ['Praca', hours(task.hours) || '–']]} /></Section>
          </Pane>
        )}>
        <SizedGrid label="Zadania" columns={TASK} {...list} rowKey={(x) => x.id} selected={open} onSelect={(x) => setOpen(x.id)} scrolls={scrolls} />
      </Workbench>
      {said}{acts}
    </Win>
  )
}
function Files({ scrolls }: { scrolls: boolean }) {
  const [open, setOpen] = useState<string>()
  const [text, setText] = useState('')
  const [said, say] = useSaid()
  const list = useSorted(FILES.filter((x) => `${x.name} ${x.who}`.toLowerCase().includes(text.trim().toLowerCase())), FILE, { by: 'Zmieniony', down: true })
  const one = FILES.find((x) => x.id === open)
  const acts = useActs([WIDEN, ['side', one ? 'Zamknij szczegóły' : 'Otwórz szczegóły']], (id) => (id === 'fit' ? widen() : setOpen(one ? undefined : 'f3')))
  return (
    <Win kind="copies" here={1}>
      <Workbench title="Pliki w kopii" count={String(list.rows.length)} back={{ href: '#urzadzenie', label: 'Laptop Anny' }} search={{ label: 'Szukaj pliku', value: text, onChange: setText }}
        detail={one && (
          <Pane title={one.name} onClose={() => setOpen(undefined)} actions={[{ label: 'Przywróć', onPress: () => say('To próbka: nic nie zostało przywrócone.') }, { label: 'Pobierz', onPress: () => say('To próbka: nie ma czego pobrać.') }]}>
            <Section title="Dane"><Facts items={[['Rodzaj', one.text], ['Folder', one.folder], ['Rozmiar', mb(one.size)], ['Wersje', one.versions], ['Zmienił', one.who], ['Zmieniony', one.changed]]} /></Section>
          </Pane>
        )}>
        <SizedGrid label="Pliki w kopii" columns={FILE} {...list} rowKey={(x) => x.id} rowIcon={() => <FileText />} selected={open} onSelect={(x) => setOpen(x.id)} scrolls={scrolls} />
      </Workbench>
      {said}{acts}
    </Win>
  )
}

/** The widths on screen. `give`: they always fill the list, and the column without a width takes what is left. */
function layout(columns: readonly Named[], own: Readonly<Record<string, number>>, room: number, scrolls: boolean) {
  const want = columns.map((c) => own[c.header] ?? c.width)
  const rest = want.findIndex((w) => w === undefined)
  const sum = want.reduce<number>((n, w) => n + (w ?? 0), 0)
  const now = want.map((w, i) => w ?? Math.max(least(columns[i]), room - sum))
  if (scrolls) return now
  // More than fits: every column gives a share of what it has above its least width.
  let over = now.reduce((n, w) => n + w, 0) - room
  if (over > 0) {
    const spare = now.map((w, i) => Math.max(0, w - least(columns[i])))
    const all = spare.reduce((n, w) => n + w, 0) || 1
    return now.map((w, i) => w - spare[i] * Math.min(1, over / all))
  }
  if (rest < 0 && over < 0) { const i = columns.findIndex((c) => c.width === undefined); now[Math.max(0, i)] -= over; over = 0 }
  return now
}

function SizedGrid<T>({ label, columns: all, rows, rowKey, rowIcon, sort, onSort, selected, onSelect, scrolls }: {
  label: string; columns: readonly Sized<T>[]; rows: readonly T[]; rowKey: (row: T) => string; rowIcon?: (row: T) => ReactNode
  sort: Sort; onSort: (next: Sort) => void; selected?: string; onSelect: (row: T) => void; scrolls: boolean
}) {
  const table = useRef<HTMLTableElement>(null)
  const [room, setRoom] = useState(0)
  const [own, setOwn] = useState<Readonly<Record<string, number>>>({})
  const columns = selected === undefined ? all : all.filter((c) => !c.yields || c.header === sort.by)
  useLayoutEffect(() => {
    const list = table.current!.closest<HTMLElement>('.croft-bench-list')!
    const measure = () => { setRoom(list.clientWidth); table.current?.style.setProperty('--tall', `${Math.min(list.clientHeight, table.current.offsetHeight)}px`) }
    measure()
    const watch = new ResizeObserver(measure)
    watch.observe(list)
    watch.observe(table.current!)
    return () => watch.disconnect()
  }, [])
  const wide = layout(columns, own, room, scrolls)
  const sum = wide.reduce((n, w) => n + w, 0)

  /** Sets column `i` to `to` px. Where the list does not scroll, the next columns pay for it, one after another. */
  const size = (i: number, to: number, from = wide) => {
    const next = [...from]
    if (scrolls) next[i] = Math.max(least(columns[i]), to)
    else {
      const need = Math.max(least(columns[i]), to) - from[i]
      // Growing takes from each of the others what it can spare, first after the edge and then before it. Shrinking gives
      // the room back to those after the edge.
      const share = (which: readonly number[], by: number, weight: (j: number) => number) => {
        const all = which.reduce((n, j) => n + weight(j), 0)
        const part = by > 0 ? Math.min(by, all) : by
        if (all > 0) for (const j of which) next[j] -= (part * weight(j)) / all
        return part
      }
      const after = columns.map((_, j) => j).filter((j) => j > i), before = columns.map((_, j) => j).filter((j) => j < i)
      const spare = (j: number) => Math.max(0, next[j] - least(columns[j]))
      const got = need > 0 ? share(after, need, spare) : share(after, need, (j) => from[j])
      to = from[i] + got + (need > got ? share(before, need - got, spare) : 0)
      next[i] = Math.max(least(columns[i]), to)
    }
    // The column without a width stays "what is left" where the list does not scroll, so that it can still give way.
    setOwn((was) => ({ ...was, ...Object.fromEntries(columns.flatMap((c, j) => (scrolls ? (j === i ? [[c.header, next[j]]] : []) : c.width === undefined ? [] : [[c.header, next[j]]]))) }))
  }
  const fit = (i: number) => {
    // Without its limits for a moment, each cell is as wide as its text.
    const el = table.current!
    el.dataset.measure = ''
    const need = [...el.querySelectorAll<HTMLElement>(`tr > :nth-child(${i + 1}) > .w-in`)].map((x) => { const style = getComputedStyle(x.parentElement!); return x.offsetWidth + parseFloat(style.paddingLeft) + parseFloat(style.paddingRight) + 3 })
    delete el.dataset.measure
    size(i, Math.ceil(Math.max(...need)))
  }
  const move = (e: KeyboardEvent) => {
    const step = { ArrowDown: 1, ArrowUp: -1 }[e.key]
    if (!step) return
    const names = [...table.current!.querySelectorAll<HTMLElement>('tbody button')]
    const next = names[names.indexOf(document.activeElement as HTMLElement) + step]
    e.preventDefault()
    next?.focus()
    if (selected !== undefined) next?.click()
  }
  return (
    <table className="croft-grid w-grid" ref={table} aria-label={label} style={{ width: scrolls ? Math.max(sum, room) : room }}>
      <colgroup>{columns.map((c, i) => <col key={c.header} style={{ width: wide[i] }} />)}{scrolls && <col />}</colgroup>
      <thead><tr>
        {columns.map((c, i) => {
          const now = sort.by === c.header
          const down = now ? !sort.down : typeof c.sort!(rows[0] ?? ({} as T)) === 'number'
          const Arrow = !now ? ChevronsUpDown : sort.down ? ArrowDown : ArrowUp
          return (
            <th key={c.header} scope="col" data-end={c.numeric || undefined} aria-sort={now ? (sort.down ? 'descending' : 'ascending') : undefined} style={{ zIndex: 20 - i }}>
              <span className="w-in"><button type="button" title={down ? 'Sortuj malejąco' : 'Sortuj rosnąco'} onClick={() => onSort({ by: c.header, down })}><span>{c.header}</span><Arrow size={14} strokeWidth={now ? 2.4 : 2} aria-hidden /></button></span>
              {(scrolls || i < columns.length - 1) && <Handle name={c.header} last={i === columns.length - 1} at={() => wide} onSize={(from, by) => size(i, from[i] + by, from)} onFit={() => fit(i)} onReset={() => setOwn({})} />}
            </th>
          )
        })}
        {scrolls && <th className="w-none" aria-hidden="true" />}
      </tr></thead>
      <tbody onKeyDown={move}>
        {rows.map((row) => {
          const key = rowKey(row)
          return (
            <tr key={key} data-selected={key === selected || undefined} onClick={() => onSelect(row)}>
              {columns.map((c, i) => (
                <td key={c.header} data-end={c.numeric || undefined}>
                  <span className="w-in">{i === 0 ? <button type="button" aria-current={key === selected || undefined}>{rowIcon && <Tile>{rowIcon(row)}</Tile>}{c.cell(row) as string}</button> : <CellValue value={c.cell(row)} />}</span>
                </td>
              ))}
              {scrolls && <td className="w-none" />}
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}

/** The edge of a column. Drag it, press it twice to fit the text, or press it once for the same as buttons. */
function Handle({ name, last, at, onSize, onFit, onReset }: {
  name: string; last: boolean; at: () => readonly number[]; onSize: (from: number[], by: number) => void; onFit: () => void; onReset: () => void
}) {
  const [open, setOpen] = useState(false)
  const [held, setHeld] = useState(false)
  const from = useRef<{ x: number; wide: number[]; moved: boolean }>(undefined)
  const wait = useRef<ReturnType<typeof setTimeout>>(undefined)
  const edge = useRef<HTMLButtonElement>(null)
  useEffect(() => () => clearTimeout(wait.current), [])
  const drag = (e: PointerEvent) => {
    const start = from.current
    if (!start) return
    const by = e.clientX - start.x
    if (!start.moved && Math.abs(by) < 3) return
    if (!start.moved) { start.moved = true; setHeld(true); setOpen(false) }
    onSize(start.wide, by)
  }
  const step = (by: number) => onSize([...at()], by)
  const item = (icon: ReactNode, label: string, run: () => void, stay = false) => <Menu.Item className="croft-item" closeOnClick={!stay} onClick={run}><span className="croft-item-name">{icon}{label}</span></Menu.Item>
  return (
    <>
      <button type="button" ref={edge} className="w-edge" data-held={held || undefined} data-open={open || undefined} data-last={last || undefined} aria-label={`Szerokość kolumny: ${name}`} aria-haspopup="menu" aria-expanded={open}
        onPointerDown={(e) => { if (e.button) return; e.currentTarget.setPointerCapture(e.pointerId); from.current = { x: e.clientX, wide: [...at()], moved: false } }}
        onPointerMove={drag} onPointerUp={() => { setHeld(false); setTimeout(() => { from.current = undefined }) }} onPointerCancel={() => { setHeld(false); from.current = undefined }}
        onKeyDown={(e) => { const by = { ArrowLeft: -STEP, ArrowRight: STEP }[e.key]; if (by) { e.preventDefault(); step(by) } }}
        onClick={(e) => {
          clearTimeout(wait.current)
          if (from.current?.moved) return
          if (e.detail > 1) { setOpen(false); onFit() } else if (e.detail === 0) setOpen(true); else wait.current = setTimeout(() => setOpen(true), 230)
        }} />
      <Menu.Root open={open} onOpenChange={setOpen} modal={false}>
        <Menu.Portal>
          <Menu.Positioner anchor={edge} align="center" sideOffset={4} collisionPadding={8}>
            <Menu.Popup className="croft-popup" aria-label={`Szerokość kolumny: ${name}`} finalFocus={edge}>
              {item(<Plus size={16} aria-hidden />, 'Szersza', () => step(STEP), true)}
              {item(<Minus size={16} aria-hidden />, 'Węższa', () => step(-STEP), true)}
              {item(<ArrowLeftRight size={16} aria-hidden />, 'Dopasuj do treści', onFit)}
              <Menu.Separator className="w-line" />
              {item(<RotateCcw size={16} aria-hidden />, 'Wszystkie jak na początku', onReset)}
            </Menu.Popup>
          </Menu.Positioner>
        </Menu.Portal>
      </Menu.Root>
    </>
  )
}
