// Question 5: "select all" in a list that has more rows than it has loaded. The versions differ only in the bar.
import { Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Button, ConfirmButton, DataGrid, Segmented, Toast, Workbench, type GridColumn } from '../../../src'
import { End, ORDERS, REPORTS, useServer, type Item } from './parts'
import { plural, useSaid, Win, type Props } from './shared'

const KITS = {
  // The server says how many there are.
  a: {
    kind: 'shops', at: 1, title: 'Zamówienia', find: 'Szukaj zamówienia', kinds: 'zamówień', all: ORDERS.slice(0, 40), part: 15, known: true, empty: 'Brak zamówień',
    columns: [
      { header: 'Klient', cell: (x) => x.who }, { header: 'Numer', cell: (x) => x.name, code: true }, { header: 'Zamówienie', cell: (x) => x.when, fill: true },
      { header: 'Kwota', cell: (x) => x.size, numeric: true, phone: 'end' },
    ],
  },
  // The server says only that there are more.
  b: {
    kind: 'copies', at: 2, title: 'Stare kopie', find: 'Szukaj kopii', kinds: 'kopii', all: REPORTS, part: 100, known: false, empty: 'Brak starych kopii',
    columns: [{ header: 'Kopia', cell: (x) => x.name }, { header: 'Urządzenie', cell: (x) => x.who, fill: true }, { header: 'Rozmiar', cell: (x) => x.size, numeric: true, phone: 'end' }],
  },
} as const satisfies Record<'a' | 'b', { columns: readonly GridColumn<Item>[]; [x: string]: unknown }>

/** `first`: the rows that were loaded at the press. `all`: also those that are not loaded, without `keys`. */
type Picked = { how: 'some' | 'first' | 'all'; keys: ReadonlySet<string> }
const NONE: Picked = { how: 'some', keys: new Set() }

export function AllOfThem({ v, p }: Props) {
  const kit = KITS[p === 'b' ? 'b' : 'a']
  const [text, setText] = useState('')
  const [stock, setStock] = useState<readonly Item[]>(kit.all)
  const [turn, setTurn] = useState(0)
  const wanted = text.trim().toLowerCase()
  const [found, setFound] = useState<{ stock: readonly Item[]; wanted: string; rows: readonly Item[] }>({ stock, wanted, rows: stock })
  const matching = found.stock === stock && found.wanted === wanted ? found.rows : stock.filter((x) => `${x.name} ${x.who} ${x.when}`.toLowerCase().includes(wanted))
  if (matching !== found.rows) setFound({ stock, wanted, rows: matching })
  const server = useServer(matching, `${wanted}/${turn}`, kit.part)
  const rows = server.rows ?? []
  // The sample opens as after a press on the box in the header.
  const [picked, pick] = useState<Picked>(() => (v === 2 ? { how: 'all', keys: new Set() } : { how: 'first', keys: new Set(kit.all.slice(0, kit.part).map((x) => x.id)) }))
  const [undo, setUndo] = useState<{ text: string; back?: readonly Item[] }>()
  const [said, say] = useSaid()

  const checked = picked.how === 'all' ? new Set(rows.filter((x) => !picked.keys.has(x.id)).map((x) => x.id)) : picked.keys
  const total = matching.length
  const more = server.more
  const firstOnes = () => pick({ how: more ? 'first' : 'some', keys: new Set(rows.map((x) => x.id)) })
  const everything = () => pick({ how: 'all', keys: new Set() })
  // The pressed words leave the bar, and the focus goes on to its first button.
  const then = (run: () => void) => () => { run(); requestAnimationFrame(() => document.querySelector<HTMLElement>('.croft-bar .croft-button')?.focus()) }
  const onCheck = (next: ReadonlySet<string>) => {
    if (next.size === 0) return pick(NONE)
    // Many at once: the press on "select all" and not on a row.
    if (next.size === rows.length && next.size - checked.size > 1) return v === 2 && more ? everything() : firstOnes()
    if (picked.how === 'all') return pick({ how: 'all', keys: new Set(rows.filter((x) => !next.has(x.id)).map((x) => x.id)) })
    pick({ how: 'some', keys: next })
  }
  const chosen = picked.how === 'all' ? matching.filter((x) => !picked.keys.has(x.id)) : matching.filter((x) => picked.keys.has(x.id))
  // What the server has not told, the panel does not say.
  const known = kit.known || !more || picked.how !== 'all'
  const without = picked.keys.size
  const size = picked.keys.size
  const says = picked.how === 'first' && more ? `Zaznaczono: pierwsze ${size}${kit.known ? ` z ${total}` : ''}`
    : picked.how !== 'all' ? `Zaznaczono: ${size}`
    : without ? (known ? `Zaznaczono: ${total - without} z ${total}` : `Zaznaczono: wszystkie oprócz ${without}`)
    : known ? `Zaznaczono: wszystkie ${total}` : `Zaznaczono: wszystkie, ponad ${rows.length}`
  const allWord = kit.known ? `Zaznacz wszystkie ${total}` : 'Zaznacz też dalsze'
  const both = more && (picked.how === 'first' || (picked.how === 'all' && !without))

  const act = (word: string) => {
    const gone = new Set(chosen.map((x) => x.id))
    setUndo({ text: `${word}: ${gone.size}.`, back: p === 'b' ? undefined : stock })
    setStock(stock.filter((x) => !gone.has(x.id)))
    setTurn(turn + 1)
    pick(NONE)
  }
  const copies = plural(chosen.length, 'kopię', 'kopie', 'kopii')
  return (
    <Win kind={kit.kind} here={kit.at}>
      <Workbench title={kit.title} count={!server.rows ? undefined : kit.known || !more ? String(total) : `${rows.length}+`} search={{ label: kit.find, value: text, onChange: (next) => { setText(next); pick(NONE) } }}
        selection={{
          count: picked.how === 'all' ? Math.max(1, total - without) : size, onClear: () => pick(NONE),
          actions: (
            <>
              <span className="sel">
                <span className="sel-text" role="status">{v === 3 && both ? 'Zaznaczono:' : says}</span>
                {v === 3 && both && <Segmented label="Zaznaczono" value={picked.how} onChange={(x) => (x === 'all' ? everything() : firstOnes())} options={[{ value: 'first', label: `Pierwsze ${picked.how === 'first' ? size : rows.length}` }, { value: 'all', label: kit.known ? `Wszystkie ${total}` : 'Wszystkie' }]} />}
                {v === 1 && both && picked.how === 'first' && <button type="button" className="croft-link-button" onClick={then(everything)}>{allWord}</button>}
                {v === 2 && both && picked.how === 'all' && <button type="button" className="croft-link-button" onClick={then(firstOnes)}>Tylko pierwsze {rows.length}</button>}
              </span>
              {p === 'b'
                ? <ConfirmButton label="Usuń" icon={<Trash2 size={16} aria-hidden />} danger title={known ? `Usunąć ${copies}?` : without ? `Usunąć wszystkie kopie oprócz ${without}?` : 'Usunąć wszystkie kopie?'} detail={known ? 'Tego nie da się cofnąć.' : `Jest ich ponad ${rows.length}, także te, których nie widać na liście. Tego nie da się cofnąć.`} confirm={known ? `Usuń ${copies}` : 'Usuń kopie'} onConfirm={() => act('Usunięto')} />
                : <Button label="Przesuń na jutro" onPress={() => act('Przesunięto na jutro')} />}
            </>
          ),
        }}>
        <DataGrid label={kit.title} columns={kit.columns} rows={server.rows} rowKey={(x) => x.id} checked={checked} onCheck={onCheck} onSelect={(x) => say(`To próbka: „${x.name}” nie ma tu ekranu.`)} empty={{ title: kit.empty, done: true }} />
        <End v={1} server={server} kinds={kit.kinds} columns={kit.columns.length + 1} grid />
      </Workbench>
      {undo ? <Toast onClose={() => setUndo(undefined)} action={undo.back && { label: 'Cofnij', onPress: () => { setStock(undo.back!); setTurn(turn + 1); setUndo(undefined) } }}>{undo.text}</Toast> : said}
    </Win>
  )
}
