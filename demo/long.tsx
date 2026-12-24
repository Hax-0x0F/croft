// Long names, of 120 characters and more, to show where they are cut and how the whole of one is read (docs/text.md).
import { HardDrive } from 'lucide-react'
import { useState } from 'react'
import { Button, DataGrid, DataTable, Facts, MissingPage, Page, Pane, Row, Rows, Section, Select, Status, Workbench, type CellState } from '../src'

const BASE = 'Kopia przed aktualizacją systemu na komputerze w biurze rachunkowym na drugim piętrze, pełna, z bazą danych klientów'
type Item = { id: string; name: string; place: string; state: CellState; size: string }
const SHARE = 'Dysk w szafie na drugim piętrze, udział „kopie-biura-rachunkowego”, folder z kopiami sprzed aktualizacji systemu i po niej'
/** The first two differ only at the end, so cut names look the same. The third has no space at all. */
export const LONG_ITEMS: readonly Item[] = [
  { id: 'a', name: `${BASE}, 1 grudnia`, place: SHARE, state: { tone: 'ok', text: 'Gotowa' }, size: '212\u00a0GB' },
  { id: 'b', name: `${BASE}, 15 grudnia, po poprawkach`, place: 'Dysk w szafie', state: { tone: 'bad', text: 'Nieudana: dysk w szafie nie odpowiadał przez całą noc' }, size: '218\u00a0GB' },
  { id: 'c', name: 'kopia-zapasowa-laptopa-ani-przed-wymianą-dysku-w-serwerowni-i-po-wymianie-zasilacza-oraz-pamięci-operacyjnej-wersja-druga-2026', place: 'Dysk w szafie', state: { tone: 'ok', text: 'Gotowa' }, size: '14\u00a0GB' },
  { id: 'd', name: 'Zdjęcia z wyjazdu', place: 'Dysk w szafie', state: { tone: 'ok', text: 'Gotowa' }, size: '9\u00a0GB' },
]
const HOME = '#/catalog/long'
const href = (x: Item) => `${HOME}/${x.id}`
/** Pinned in the menu while one of these screens is open. */
export const PINNED = LONG_ITEMS.slice(0, 2).map((x) => ({ href: href(x), label: x.name, icon: <HardDrive size={20} aria-hidden /> }))

const COPIES = [
  { value: 'short', label: 'Zdjęcia z wyjazdu' },
  { value: 'long', label: `${BASE}, 15 grudnia, po poprawkach` },
] as const

function Start() {
  const [copy, setCopy] = useState<(typeof COPIES)[number]['value']>('long')
  return (
    <Page title="Długie nazwy" back={{ href: '#/catalog', label: 'Komponenty' }}>
      <Section title="Kopie z wpisami">
        <DataTable label="Kopie z wpisami" rows={LONG_ITEMS} rowKey={(x) => x.id} rowHref={href} empty={{ title: 'Nie ma jeszcze żadnej kopii' }} columns={[
          { header: 'Nazwa', cell: (x) => x.name }, { header: 'Stan', cell: (x) => x.state }, { header: 'Miejsce', cell: (x) => x.place }, { header: 'Rozmiar', cell: (x) => x.size, numeric: true },
        ]} />
      </Section>
      {/* Nothing opens a row here, so a cut text is a stop of the keyboard and opens its tip on a tap. */}
      <Section title="Kopie bez szczegółów">
        <DataTable label="Kopie bez szczegółów" rows={LONG_ITEMS} rowKey={(x) => x.id} empty={{ title: 'Nie ma jeszcze żadnej kopii' }} columns={[
          { header: 'Nazwa', cell: (x) => x.name }, { header: 'Urządzenie', cell: () => 'Laptop Ani', href: () => '#/devices/laptop' }, { header: 'Rozmiar', cell: (x) => x.size, numeric: true },
        ]} />
      </Section>
      <Section title="Wartości w wierszach">
        <Rows>
          <Row label="Folder docelowy" value={SHARE} />
          <Row label="Ostatnia kopia" value={LONG_ITEMS[1].name} href={href(LONG_ITEMS[1])} />
          <Row label="Przywracana kopia" control={<Select label="Przywracana kopia" value={copy} onChange={setCopy} options={COPIES} />} />
          <Row label="Kolejka z długimi nazwami" href={`${HOME}/queue`} />
        </Rows>
      </Section>
    </Page>
  )
}

/** The details of one entry: the title and each value wrap, so the whole of each is read. */
const facts = (x: Item) => <Facts items={[['Nazwa', x.name], ['Miejsce', x.place], ['Rozmiar', x.size]]} />

const QUEUE_COLUMNS = [
  { header: 'Nazwa', cell: (x: Item) => x.name, fill: true }, { header: 'Miejsce', cell: (x: Item) => x.place },
  { header: 'Stan', cell: (x: Item) => x.state, phone: 'end' }, { header: 'Rozmiar', cell: (x: Item) => x.size, numeric: true },
] as const
function Queue() {
  const [open, setOpen] = useState<string>()
  const [query, setQuery] = useState('')
  const rows = LONG_ITEMS.filter((x) => x.name.toLowerCase().includes(query.toLowerCase()))
  const entry = rows.find((x) => x.id === open)
  return (
    <Workbench
      title="Długie nazwy w kolejce" back={{ href: HOME, label: 'Długie nazwy' }}
      search={{ label: 'Szukaj kopii', value: query, onChange: setQuery }}
      detail={entry && (
        <Pane title={entry.name} status={<Status tone={entry.state.tone}>{entry.state.text}</Status>} onClose={() => setOpen(undefined)} actions={[]}>
          <Section title="Kopia">{facts(entry)}</Section>
        </Pane>
      )}
    >
      <DataGrid label="Kopie" rows={rows} rowKey={(x) => x.id} selected={open} onSelect={(x) => setOpen(x.id)} columns={QUEUE_COLUMNS} empty="Nie ma jeszcze żadnej kopii" />
    </Workbench>
  )
}

export function CatalogLong({ at }: { at?: string }) {
  if (!at) return <Start />
  if (at === 'queue') return <Queue />
  const entry = LONG_ITEMS.find((x) => x.id === at)
  if (!entry) return <MissingPage text="Nie ma takiej kopii" list={{ href: HOME, label: 'Pokaż kopie' }} />
  return (
    <Page title={entry.name} back={{ href: HOME, label: 'Długie nazwy' }}>
      <Section title="Kopia">{facts(entry)}<Button label="Pokaż listę" href={HOME} /></Section>
    </Page>
  )
}
