// Question 4: a list that the server sends in parts. How a number reads that nobody knows exactly, and what stands at
// the end of the list while the next part comes, or when it did not come.
import { LoaderCircle } from 'lucide-react'
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { DataGrid, DataTable, Page, Workbench, type Column, type GridColumn, type Sort } from '../../../src'
import { ActionButton } from '../../../src/button'
import { BoneRows, Failed, Glyph } from '../../../src/content'
import { usePhone } from '../../../src/screen'
import { useActs, useSaid, Win, type Props } from './shared'

export type Item = { id: string; name: string; who: string; when: string; rank: number; size: string; bytes: number; state: 'ok' | 'warn' | 'bad' }
const PART = 100
const WHO = ['Jan Kos', 'Ewa Sowa', 'Marek Dudek', 'Zofia Kruk', 'Piotr Wrona', 'Iga Czapla', 'Adam Szpak', 'Lena Gil']
const WHAT = ['Chleb żytni', 'Tort na 12 osób', 'Bułki, 40 sztuk', 'Rogale, 24 sztuki', 'Chałka', 'Drożdżówki, 30 sztuk', 'Bagietki, 20 sztuk']
const FROM = ['Komputer w biurze', 'Laptop Anny', 'Serwer w piwnicy', 'Kasa', 'Telefon Jana']
const two = (n: number) => String(n).padStart(2, '0')
const stateOf = (i: number): Item['state'] => (i % 23 === 4 ? 'bad' : i % 17 === 9 ? 'warn' : 'ok')
const day = (i: number) => `${two(23 - (i % 23))}.${two(12 - Math.floor(i / 23) % 12)}`
export const ORDERS: readonly Item[] = Array.from({ length: 268 }, (_, i) => ({ id: `z${i}`, name: `${2268 - i}`, who: WHO[(i * 5) % 8], when: WHAT[(i * 3) % 7], rank: 2268 - i, size: `${18 + ((i * 37) % 140)},00 zł`, bytes: 18 + ((i * 37) % 140), state: stateOf(i) }))
export const REPORTS: readonly Item[] = Array.from({ length: 241 }, (_, i) => ({ id: `r${i}`, name: `${day(Math.floor(i / 5))}, 02:${two((i * 11) % 60)}`, who: FROM[i % 5], when: '', rank: -i, size: `${2 + ((i * 29) % 88)} GB`, bytes: 2 + ((i * 29) % 88), state: stateOf(i) }))

type Step = 'idle' | 'busy' | 'failed' | 'again'
/** A made-up slow server: it sends `part` rows and says only whether there are more. */
export function useServer(all: readonly Item[], view: string, part = PART) {
  const [s, set] = useState<{ view: string; count: number; step: Step }>({ view, count: part, step: 'idle' })
  if (s.view !== view) set({ view, count: 0, step: 'busy' })
  const breaks = useRef(false)
  useEffect(() => {
    if (s.step !== 'busy' && s.step !== 'again') return
    const timer = setTimeout(() => {
      if (breaks.current && s.count) { breaks.current = false; set({ ...s, step: 'failed' }) } else set({ ...s, count: Math.min(s.count + part, all.length), step: 'idle' })
    }, s.count ? 2600 : 700)
    return () => clearTimeout(timer)
  }, [s, all, part])
  const more = s.count < all.length
  return {
    rows: s.count || s.step === 'idle' ? all.slice(0, s.count) : undefined, more, step: s.step,
    next: () => set((x) => (x.step === 'idle' && x.count < all.length ? { ...x, step: 'busy' } : x)),
    retry: () => set((x) => ({ ...x, step: 'again' })),
    breakNext: () => { breaks.current = true },
  }
}
type Server = ReturnType<typeof useServer>

/** The end of the list, in the box of the list. Coming into view, it asks for the next part. */
export function End({ v, server: { rows, more, step, next, retry }, kinds, columns, grid }: { v: number; server: Server; kinds: string; columns: number; grid?: boolean }) {
  const box = useRef<HTMLDivElement>(null)
  const phone = usePhone()
  const [body, setBody] = useState<Element | null>(null)
  const count = rows?.length ?? 0
  useLayoutEffect(() => setBody(box.current!.parentElement!.querySelector('tbody')), [count, step])
  const latest = useRef(next)
  useEffect(() => { latest.current = next })
  useEffect(() => {
    if (step !== 'idle' || !more) return
    // The library draws its rows in portions, and the server is asked after the last of them.
    const timer = setInterval(() => { if (body && body.children.length >= count && box.current!.getBoundingClientRect().top < innerHeight) latest.current() }, 120)
    return () => clearInterval(timer)
  }, [body, count, step, more])
  // The sentence can be taller than what stood in its place.
  useEffect(() => { if (step === 'failed') { const list = box.current!.closest('.croft-bench-list') ?? document.documentElement; list.scrollTop = list.scrollHeight } }, [body, step])
  // "Try again" leaves when the rows come. The focus goes on to the first of them, once the library has drawn it.
  const was = useRef({ count, step })
  useEffect(() => {
    const from = was.current
    was.current = { count, step }
    if (from.step !== 'again' || count <= from.count) return
    let left = 20
    const timer = setInterval(() => {
      const row = body?.children[from.count]?.querySelector<HTMLElement>('button, a')
      if (row && document.activeElement === document.body) row.focus({ preventScroll: true })
      if (row || !--left) clearInterval(timer)
    }, 50)
    return () => clearInterval(timer)
  }, [body, count, step])
  const text = `Nie udało się wczytać kolejnych ${kinds}.`
  const coming = step === 'busy' && count > 0
  const inRow = (inside: ReactNode) => <tr className="end-row"><td colSpan={columns}>{inside}</td></tr>
  return (
    <div ref={box} className="end">
      <span className="croft-only" role="status">{coming ? 'Wczytuję kolejne' : ''}</span>
      {body && createPortal(
        coming ? (v === 1 ? (phone && grid ? [0, 1, 2].map((i) => <tr key={i} className="end-row end-two" aria-hidden="true"><td colSpan={2}><span className="croft-bone" /><span className="croft-bone" /></td></tr>) : <BoneRows columns={columns} rows={3} />) : inRow(<p className="end-line"><LoaderCircle className="croft-turning" size={16} aria-hidden />Wczytuję kolejne</p>))
          : step === 'failed' || step === 'again' ? inRow(v === 1
            ? <Failed text={text} onRetry={retry} busy={step === 'again'} />
            : <div className="end-line" role="alert"><Glyph tone="bad" /><p>{text}</p><ActionButton action={{ label: 'Spróbuj ponownie', onPress: retry, busy: step === 'again' }} /></div>) : null, body)}
    </div>
  )
}

/** Goes down until nothing is left to draw. */
function toEnd() {
  let left = 60, still = 0
  ;(document.activeElement as HTMLElement | null)?.blur()
  const timer = setInterval(() => {
    const end = document.querySelector('.end')
    const list = document.querySelector('.croft-bench-list') ?? document.documentElement
    list.scrollTop = list.scrollHeight
    still = end && end.getBoundingClientRect().top < innerHeight ? still + 1 : 0
    if (!--left || still > 8) clearInterval(timer)
  }, 40)
}

const about = (v: number, { rows, more }: Server) => (!rows ? undefined : !more ? String(rows.length) : v === 1 ? `${rows.length}+` : `ponad ${rows.length}`)
const ordered = (all: readonly Item[], sort: Sort) => {
  const by = (x: Item) => (sort.by === 'Klient' || sort.by === 'Urządzenie' ? x.who : sort.by === 'Kwota' || sort.by === 'Rozmiar' ? x.bytes : x.rank)
  return all.toSorted((a, b) => { const [x, y] = [by(a), by(b)]; return (typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y), 'pl')) * (sort.down ? -1 : 1) })
}

function Orders({ v }: { v: number }) {
  const [text, setText] = useState('')
  const [sort, setSort] = useState<Sort>({ by: 'Numer', down: true })
  const wanted = text.trim().toLowerCase()
  const [all, setAll] = useState(ORDERS)
  const view = `${wanted}/${sort.by}/${sort.down}`
  const [shown, setShown] = useState(view)
  if (shown !== view) { setShown(view); setAll(ordered(ORDERS.filter((x) => `${x.name} ${x.who} ${x.when}`.toLowerCase().includes(wanted)), sort)) }
  const server = useServer(all, view)
  const [said, say] = useSaid()
  const acts = useParting(server)
  const columns: readonly GridColumn<Item>[] = [
    { header: 'Numer', cell: (x) => x.name, code: true, sort: (x) => x.rank },
    { header: 'Klient', cell: (x) => x.who, sort: (x) => x.who, phone: 'name' },
    { header: 'Zamówienie', cell: (x) => x.when, fill: true },
    { header: 'Stan', cell: (x) => ({ tone: x.state, text: { ok: 'Gotowe', warn: 'W piecu', bad: 'Spóźnione' }[x.state] }), phone: 'end' },
    { header: 'Kwota', cell: (x) => x.size, numeric: true, sort: (x) => x.bytes },
  ]
  return (
    <Win kind="shops" here={1}>
      <Workbench title="Zamówienia" count={about(v, server)} search={{ label: 'Szukaj zamówienia', value: text, onChange: setText }}>
        <DataGrid label="Zamówienia" columns={columns} rows={server.rows} rowKey={(x) => x.id} sort={sort} onSort={setSort} onSelect={(x) => say(`To próbka: zamówienie ${x.name} nie ma tu ekranu.`)} empty="Brak zamówień" />
        <End v={v} server={server} kinds="zamówień" columns={5} grid />
      </Workbench>
      {acts}{said}
    </Win>
  )
}
function Reports({ v }: { v: number }) {
  const [sort, setSort] = useState<Sort>({ by: 'Kopia', down: true })
  const [all, setAll] = useState(REPORTS)
  const server = useServer(all, `${sort.by}/${sort.down}`)
  const acts = useParting(server)
  const columns: readonly [Column<Item> & { href?: never }, ...Column<Item>[]] = [
    { header: 'Kopia', cell: (x) => x.name, sort: (x) => x.rank },
    { header: 'Urządzenie', cell: (x) => x.who, sort: (x) => x.who },
    { header: 'Wynik', cell: (x) => ({ tone: x.state, text: { ok: 'Udana', warn: 'Niepełna', bad: 'Nieudana' }[x.state] }) },
    { header: 'Rozmiar', cell: (x) => (x.state === 'bad' ? '' : x.size), numeric: true, sort: (x) => x.bytes },
  ]
  const number = about(v, server)
  return (
    <Win kind="copies" here={2}>
      <Page title="Raporty">
        <p className="above">{number ? `${number} raportów` : <span className="croft-bone" />}</p>
        <DataTable label="Raporty" columns={columns as Parameters<typeof DataTable<Item>>[0]['columns']} rows={server.rows} rowKey={(x) => x.id} rowHref={(x) => `#${x.id}`} sort={sort} onSort={(next) => { setSort(next); setAll(ordered(REPORTS, next)) }} empty={{ title: 'Brak raportów' }} />
        <End v={v} server={server} kinds="raportów" columns={4} />
      </Page>
      {acts}
    </Win>
  )
}
function useParting(server: Server): ReactNode {
  return useActs([['end', 'Przewiń na koniec'], ['fail', 'Następna część się nie uda']], (id) => { if (id === 'fail') server.breakNext(); toEnd() })
}
export const Parts = ({ v, p }: Props) => (p === 'b' ? <Reports v={v} /> : <Orders v={v} />)
