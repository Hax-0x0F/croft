// Lists that a made-up slow server gives in parts: orders in a queue and reports in a table (docs/lists.md).
import { useRef, useState } from 'react'
import { Button, DataGrid, DataTable, Page, Row, Rows, Section, Select, Toast, useFilter, useParts, Workbench, type CellState, type GridColumn, type Part, type Sort, type TableColumns } from '../src'
import { CUSTOMERS } from './orders'
import { at, f, go } from './shared'

/** The rows of one part, and how long the server takes. The test holds a state by these two numbers. */
const PART = 100
const [FIRST, NEXT] = [750, 1350]
/** Where the server of the cut list stops. */
const LIMIT = 200

const STATES = { new: { tone: 'warn', label: 'Nowe' }, baking: { tone: 'busy', label: 'W piecu' }, done: { tone: 'ok', label: 'Gotowe' } } as const
type State = keyof typeof STATES
type Order = { id: string; number: number; customer: string; what: string; state: State; sum: number }
const WHAT = ['Chleb żytni', 'Tort na 12 osób', 'Bułki, 40 sztuk', 'Rogale, 24 sztuki', 'Chałka', 'Drożdżówki, 30 sztuk', 'Bagietki, 20 sztuk']
/** 268 made-up orders of a bakery. */
const ORDERS: readonly Order[] = Array.from({ length: 268 }, (_, i) => ({
  id: `z${i}`, number: 2268 - i, customer: CUSTOMERS[(i * 37) % 500].label, what: WHAT[(i * 3) % 7],
  state: (['new', 'baking', 'done', 'done'] as const)[i % 4], sum: 18 + ((i * 37) % 140),
}))

type Report = { id: string; at: Date; device: string; ok: boolean; size: number }
const DEVICES = ['Komputer w biurze', 'Laptop Ani', 'Serwer w piwnicy', 'Kasa', 'Telefon Jana']
const REPORTS: readonly Report[] = Array.from({ length: 241 }, (_, i) => ({
  id: `r${i}`, at: at(-Math.floor(i / 5), 2, (i * 11) % 60), device: DEVICES[i % 5], ok: i % 23 !== 4, size: (2 + ((i * 29) % 88)) * 1e9,
}))

/** The answer of the made-up server: the part that starts at `next`, after a while. */
function serve<T>(all: readonly T[], next: string | undefined, signal: AbortSignal, { fails, total, limit }: { fails?: boolean; total?: boolean; limit?: number } = {}) {
  const from = Number(next ?? 0)
  const kept = all.slice(0, limit)
  const to = Math.min(from + PART, kept.length)
  return new Promise<Part<T>>((yes, no) => {
    const timer = setTimeout(() => (fails ? no(new Error('made up')) : yes({
      rows: kept.slice(from, to), next: to < kept.length ? String(to) : undefined, total: total ? all.length : undefined,
      cut: to === kept.length && all.length > kept.length,
    })), next === undefined ? FIRST : NEXT)
    signal.addEventListener('abort', () => { clearTimeout(timer); no(signal.reason) })
  })
}

/** The server puts the whole list in order, also the rows that the panel does not have. */
function ordered<T>(rows: readonly T[], columns: readonly { header: string; sort?: (row: T) => string | number | Date }[], { by, down }: Sort) {
  const value = columns.find((c) => c.header === by)!.sort!
  const { compare } = new Intl.Collator('pl', { numeric: true })
  return rows.toSorted((a, b) => {
    const [x, y] = [value(a), value(b)]
    return (typeof x === 'string' ? compare(x, String(y)) : Number(x) - Number(y)) * (down ? -1 : 1)
  })
}

/** A switch for the next part that the server is asked for. It does not touch the first part of a view. */
function useFailing() {
  const [on, setOn] = useState(false)
  const armed = useRef(false)
  return {
    control: <Select label="Serwer" value={on ? 'bad' : 'good'} onChange={(next) => { setOn(next === 'bad'); armed.current = next === 'bad' }}
      options={[{ value: 'good', label: 'Serwer działa' }, { value: 'bad', label: 'Następna część się nie uda' }]} />,
    take: (next: string | undefined) => {
      if (next === undefined || !armed.current) return false
      armed.current = false
      setOn(false)
      return true
    },
  }
}

const COLUMNS: readonly GridColumn<Order>[] = [
  { header: 'Numer', cell: (o) => String(o.number), code: true, sort: (o) => o.number },
  { header: 'Klient', cell: (o) => o.customer, phone: 'name', sort: (o) => o.customer },
  // The server of this list cannot sort by it, so it has no arrow.
  { header: 'Zamówienie', cell: (o) => o.what, fill: true },
  { header: 'Stan', cell: (o): CellState => ({ tone: STATES[o.state].tone, text: STATES[o.state].label }), phone: 'end' },
  { header: 'Kwota', cell: (o) => f.money(o.sum, 'PLN'), numeric: true, sort: (o) => o.sum },
]
const fits = (o: Order, query: string, states: readonly State[]) => `${o.number} ${o.customer} ${o.what}`.toLowerCase().includes(query.trim().toLowerCase())
  && (!states.length || states.includes(o.state))

function Orders({ total, limit }: { total?: boolean; limit?: number }) {
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState<Sort>({ by: 'Numer', down: true })
  const state = useFilter({ label: 'Stan', all: 'Każdy stan', options: (['new', 'baking', 'done'] as const).map((value) => ({ value, label: STATES[value].label })) })
  const failing = useFailing()
  // What the server holds.
  const stock = useRef(ORDERS)
  const list = useParts({
    view: { query, states: state.values, sort },
    failed: 'Nie udało się wczytać zamówień',
    load: (view, next, signal) => serve(ordered(stock.current.filter((o) => fits(o, view.query, view.states)), COLUMNS, view.sort), next, signal, { fails: failing.take(next), total, limit }),
  })
  const [said, setSaid] = useState<string>()
  const finish = () => {
    const picked = list.picked
    const done = (o: Order): Order => ({ ...o, state: 'done' })
    const hit = picked.all ? (o: Order) => fits(o, query, state.values) && !picked.except.has(o.id) : (o: Order) => picked.keys.has(o.id)
    stock.current = stock.current.map((o) => (hit(o) ? done(o) : o))
    // All that match may be rows that have not come, so the view is asked for again. Some rows change where they are.
    if (picked.all) list.reload()
    else list.change((rows) => rows.map((o) => (hit(o) ? done(o) : o)))
    const count = picked.all ? list.total === undefined ? undefined : list.total - picked.except.size : picked.keys.size
    setSaid(count === undefined ? 'Wszystkie pasujące oznaczone jako gotowe' : `Oznaczone jako gotowe: ${f.number(count)}`)
    list.pick({ all: false, keys: new Set() })
  }
  return (
    <>
      <Workbench
        title="Zamówienia" count={list.count} back={{ href: '#/catalog', label: 'Komponenty' }}
        search={{ label: 'Szukaj zamówienia', value: query, onChange: setQuery }} filters={[state]} tools={failing.control}
        selection={{ of: list, actions: <Button label="Oznacz jako gotowe" onPress={finish} /> }}
      >
        <DataGrid label="Zamówienia" columns={COLUMNS} parts={list} rowKey={(o) => o.id} checkable sort={sort} onSort={setSort}
          onSelect={(o) => setSaid(`To próbka: zamówienie ${o.number} nie ma tu ekranu.`)} empty={{ done: true, title: 'Nie ma zamówień' }} />
      </Workbench>
      {said && <Toast onClose={() => setSaid(undefined)}>{said}</Toast>}
    </>
  )
}

const REPORT_COLUMNS: TableColumns<Report> = [
  { header: 'Kopia', cell: (r) => r.at, sort: (r) => r.at },
  { header: 'Urządzenie', cell: (r) => r.device },
  { header: 'Wynik', cell: (r): CellState => (r.ok ? { tone: 'ok', text: 'Udana' } : { tone: 'bad', text: 'Nieudana' }) },
  { header: 'Rozmiar', cell: (r) => (r.ok ? f.size(r.size) : ''), numeric: true, sort: (r) => r.size },
]

function Reports() {
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState<Sort>({ by: 'Kopia', down: true })
  const failing = useFailing()
  const list = useParts({
    view: { query, sort },
    failed: 'Nie udało się wczytać raportów',
    load: (view, next, signal) => serve(ordered(REPORTS.filter((r) => r.device.toLowerCase().includes(view.query.trim().toLowerCase())), REPORT_COLUMNS, view.sort), next, signal, { fails: failing.take(next) }),
  })
  return (
    <Page title="Raporty w częściach" back={{ href: '#/catalog', label: 'Komponenty' }}>
      <Section title="Próbka"><Rows><Row label="Serwer" control={failing.control} /></Rows></Section>
      <DataTable label="Raporty" columns={REPORT_COLUMNS} parts={list} rowKey={(r) => r.id} rowHref={() => '#/copies'} sort={sort} onSort={setSort}
        search={{ label: 'Szukaj urządzenia', value: query, onChange: setQuery }} empty={{ title: 'Brak raportów' }} />
    </Page>
  )
}

/** `kind` comes from the address: `total` for a server that says the number, `cut` for one that stops at a limit. */
export function CatalogParts({ kind }: { kind?: string }) {
  if (kind === 'table') return <Reports />
  if (kind && kind !== 'total' && kind !== 'cut') go('#/catalog/parts')
  return <Orders total={kind === 'total'} limit={kind === 'cut' ? LIMIT : undefined} />
}
