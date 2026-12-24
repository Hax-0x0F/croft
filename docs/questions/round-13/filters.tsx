// The question: where the search and the filters of a table on an ordinary page stand. The tools themselves are those of
// a `Workbench`; only their place is drawn here by hand.
import { Dialog } from '@base-ui/react/dialog'
import { Lightbulb, SlidersHorizontal, Wrench, X } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { DataTable, Page, Row, Rows, SearchField, Section, Select, useFilter, useSorted, type Filter, type Sort, type TableColumns } from '../../../src'
import { ActionButton } from '../../../src/button'
import { Narrowing } from '../../../src/content'
import { InSheet } from '../../../src/controls'
import { clearAll, Filters, inUse, SheetFilters } from '../../../src/filter'
import { usePhone } from '../../../src/screen'
import { SortFields } from '../../../src/sort'
import { useTexts } from '../../../src/texts'
import { DEVICES, TOOLS, type Device, type Tool } from './data'
import { useActs, Win } from './shared'

const options = (values: readonly string[]) => [...new Set(values)].map((value) => ({ value, label: value }))
const fold = (s: string) => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replaceAll('ł', 'l')

type Tools<T> = { label: string; text: string; setText: (text: string) => void; filters: readonly Filter[]; count: number; columns: TableColumns<T>; rows: readonly T[]; sort: Sort; onSort: (next: Sort) => void }
/** The search and the filters. On a phone the filters and the order go into a sheet, as in a `Workbench`. */
function Bar<T>({ label, text, setText, filters, count, columns, rows, sort, onSort }: Tools<T>) {
  const t = useTexts()
  const phone = usePhone()
  const used = inUse(filters)
  const search = <SearchField label={label} value={text} onChange={setText} />
  if (!phone) return <search className="croft-bench-tools">{search}<Filters filters={filters} /></search>
  return (
    <search className="croft-bench-tools">
      {search}
      <Dialog.Root>
        <Dialog.Trigger className="croft-button"><SlidersHorizontal size={16} aria-hidden />{used ? `${t.filter}: ${used}` : t.filter}</Dialog.Trigger>
        <Dialog.Portal>
          <Dialog.Backdrop className="croft-backdrop" />
          <Dialog.Popup className="croft-sheet">
            <header><Dialog.Title>{t.filter}</Dialog.Title><Dialog.Close className="croft-icon" aria-label={t.close}><X size={18} aria-hidden /></Dialog.Close></header>
            <InSheet value={true}><div><SheetFilters filters={filters} /><SortFields columns={columns} rows={rows} sort={sort} onSort={onSort} /></div></InSheet>
            <footer>
              <Dialog.Close className="croft-button" data-kind="primary">{t.show}: {count}</Dialog.Close>
              {used > 0 && <ActionButton action={{ label: t.clear, onPress: () => clearAll(filters) }} />}
            </footer>
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>
    </search>
  )
}

/** The group that an agent makes today: a row with a name for each choice. */
function ShowGroup({ label, text, setText, filters }: Pick<Tools<never>, 'label' | 'text' | 'setText' | 'filters'>) {
  return (
    <Section title="Pokaż">
      <Rows>
        <Row label="Szukaj" control={<SearchField label={label} value={text} onChange={setText} />} />
        {filters.map((f) => <Row key={f.label} label={f.label} control={<Select label={f.label} value={f.values[0] ?? 'all'} onChange={(v) => f.onChange(v === 'all' ? [] : [v])} options={[{ value: 'all', label: f.all }, ...f.options]} />} />)}
      </Rows>
    </Section>
  )
}

/** The table with its tools in the place of one version. `name`: the table is one group of several. */
function Listed<T>({ v, name, icon, bar, table }: { v: number; name?: string; icon: ReactNode; bar: Tools<T>; table: ReactNode }) {
  const { text, setText, filters } = bar
  const clear = text.trim() || inUse(filters) > 0 ? () => { setText(''); clearAll(filters) } : undefined
  const list = <Narrowing value={{ view: [text, ...filters.map((f) => f.values.join())].join('\n'), clear }}>{table}</Narrowing>
  if (v === 1) return <><ShowGroup {...bar} />{name ? <Section title={name} icon={icon}>{list}</Section> : list}</>
  const tools = <Bar {...bar} />
  const inside = v === 3
  if (!name) return <div className="f-one">{!inside && tools}<div className="f-box" data-inside={inside || undefined}>{inside && tools}{list}</div></div>
  return (
    <section className="croft-section f-group" aria-label={name}>
      <h2>{icon}{name}</h2>
      {!inside && tools}
      <div data-inside={inside || undefined}>{inside && tools}{list}</div>
    </section>
  )
}

function useListed<T extends { name: string }>({ all, columns, first, filters, has }: { all: readonly T[]; columns: TableColumns<T>; first: string; filters: readonly Filter[]; has: (row: T) => boolean }) {
  const [text, setText] = useState('')
  const list = useSorted(all.filter((x) => has(x) && fold(x.name).includes(fold(text.trim()))), columns, { by: columns[0].header })
  const acts = useActs([['none', 'Nic nie pasuje'], ['one', 'Jeden filtr'], ['off', 'Bez filtrów']], (id) => {
    clearAll(filters)
    if (id !== 'off') filters[0].onChange([first])
    setText(id === 'none' ? 'kajak' : '')
  })
  return { list, acts, bar: { text, setText, filters, count: list.rows.length, columns, ...list } }
}

const TOOL: TableColumns<Tool> = [
  { header: 'Narzędzie', cell: (x) => x.name, sort: (x) => x.name },
  { header: 'Rodzaj', cell: (x) => x.kind, sort: (x) => x.kind },
  { header: 'Stan', cell: (x) => x.state, sort: (x) => x.state.text },
  { header: 'Wraca', cell: (x) => x.back, sort: (x) => x.days },
  { header: 'Za dobę', cell: (x) => `${x.price} zł`, numeric: true, sort: (x) => x.price },
]
export function Rental({ v }: { v: number }) {
  const kind = useFilter({ label: 'Rodzaj', all: 'Każdy rodzaj', options: options(TOOLS.map((x) => x.kind)), initial: ['Ogród'] })
  const state = useFilter({ label: 'Stan', all: 'Każdy stan', options: options(TOOLS.map((x) => x.state.text)) })
  const { list, acts, bar } = useListed({ all: TOOLS, columns: TOOL, first: 'Ogród', filters: [kind, state], has: (x) => kind.has(x.kind) && state.has(x.state.text) })
  return (
    <Win kind="rental" here={1} who={['Jan Kos', 'Obsługa']}>
      <Page title="Narzędzia" action={{ label: 'Dodaj narzędzie', href: '#nowe' }}>
        <Listed v={v} icon={<Wrench />} bar={{ label: 'Szukaj narzędzia', ...bar }}
          table={<DataTable label="Narzędzia" columns={TOOL} {...list} rowKey={(x) => x.id} rowHref={(x) => `#${x.id}`} rowIcon={() => <Wrench />} empty={{ title: 'Brak narzędzi' }} />} />
      </Page>
      {acts}
    </Win>
  )
}

const DEVICE: TableColumns<Device> = [
  { header: 'Urządzenie', cell: (x) => x.name, sort: (x) => x.name },
  { header: 'Pokój', cell: (x) => x.room, sort: (x) => x.room },
  { header: 'Stan', cell: (x) => x.state, sort: (x) => x.state.text },
  { header: 'Bateria', cell: (x) => (x.battery === '' ? '' : `${x.battery}%`), numeric: true, sort: (x) => x.battery || 0 },
]
export function Home({ v }: { v: number }) {
  const room = useFilter({ label: 'Pokój', all: 'Każdy pokój', options: options(DEVICES.map((x) => x.room)), initial: ['Salon'] })
  const state = useFilter({ label: 'Stan', all: 'Każdy stan', options: options(DEVICES.map((x) => x.state.text)) })
  const { list, acts, bar } = useListed({ all: DEVICES, columns: DEVICE, first: 'Salon', filters: [room, state], has: (x) => room.has(x.room) && state.has(x.state.text) })
  return (
    <Win kind="home" here={2} who={['Anna Lis', 'Administrator']}>
      <Page title="Parter" back={{ href: '#2', label: 'Piętra' }}>
        <Section title="Ogrzewanie"><Rows><Row label="Salon" value="21,5°C" /><Row label="Kuchnia" value="20°C" /></Rows></Section>
        <Listed v={v} name="Urządzenia" icon={null} bar={{ label: 'Szukaj urządzenia', ...bar }}
          table={<DataTable label="Urządzenia" columns={DEVICE} {...list} rowKey={(x) => x.id} rowHref={(x) => `#${x.id}`} rowIcon={() => <Lightbulb />} empty={{ title: 'Brak urządzeń' }} />} />
        <Section title="Same z siebie"><Rows><Row label="Rolety w dół" value="po zachodzie słońca" /><Row label="Światło w korytarzu" value="gdy ktoś wejdzie" /></Rows></Section>
      </Page>
      {acts}
    </Win>
  )
}
