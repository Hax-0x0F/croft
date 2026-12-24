import { FileText, Folder, FolderOpen, Pin, RotateCcw } from 'lucide-react'
import { useState } from 'react'
import {
  Button, Code, ConfirmButton, DataGrid, Facts, MissingPage, More, Pane, Raw, Row, Rows, Section, Status, Timeline, Toast, useDateFilter, useFilter, useSorted, Workbench,
  type CellState, type Failure, type GridColumn,
} from '../src'
import { find, gb, mb, STATES, type Copy, type Device, type Entry } from './backups'
import { OFFLINE } from './faults'
import { f, go, NOW, upper } from './shared'
import { download } from './uploads'

const state = (c: Copy): CellState => ({ tone: STATES[c.state].tone, text: STATES[c.state].label })
const filesOf = (copy: string, path: readonly string[]) => `#/files/${copy}${path.map((p) => `/${encodeURIComponent(p)}`).join('')}`

/** Sorting, filters with several values, the bar for selected rows and the details of one entry. `start` comes from the
 *  address: a device to filter by, or a copy to open. */
export function Copies({ copies, setCopies, devices, start, unread, offline }: { copies: readonly Copy[]; setCopies: (next: readonly Copy[]) => void; devices: readonly Device[]; start?: string; unread?: Failure; offline: boolean }) {
  const nameOf = (id: string) => devices.find((d) => d.id === id)?.name ?? 'Usunięte urządzenie'
  const columns: readonly GridColumn<Copy>[] = [
    { header: 'Kopia', cell: (c) => c.id, code: true, phone: 'hide', sort: (c) => c.id }, { header: 'Urządzenie', cell: (c) => nameOf(c.device), fill: true, phone: 'name', sort: (c) => nameOf(c.device) },
    { header: 'Stan', cell: state, phone: 'end', sort: (c) => STATES[c.state].rank }, { header: 'Zachowana', cell: (c) => (c.kept ? 'Tak' : ''), phone: 'hide', yields: true, sort: (c) => Number(c.kept) },
    { header: 'Kiedy', cell: (c) => c.at, numeric: true, sort: (c) => c.at }, { header: 'Rozmiar', cell: (c) => (c.size ? gb(c.size) : ''), numeric: true, yields: true, sort: (c) => c.size },
  ]
  const [checked, setChecked] = useState<ReadonlySet<string>>(new Set())
  const [undo, setUndo] = useState<{ text: string; before?: readonly Copy[] }>()
  const states = useFilter({ label: 'Stan', all: 'Każdy stan', options: (['failed', 'late', 'done'] as const).map((value) => ({ value, label: STATES[value].label })) })
  const device = useFilter({ label: 'Urządzenie', all: 'Wszystkie urządzenia', options: devices.map((d) => ({ value: d.id, label: d.name })), initial: start ? [start] : [] })
  const days = useDateFilter({ label: 'Kiedy', all: 'Cały czas', today: NOW })
  const sorted = useSorted(copies.filter((c) => states.has(c.state) && device.has(c.device) && days.has(c.at)), columns, { by: 'Kiedy', down: true })
  const picked = new Set(sorted.rows.filter((c) => checked.has(c.id)).map((c) => c.id))
  const [openId, setOpenId] = useState(start)
  const [focus, setFocus] = useState<{ key: string }>()
  const open = sorted.rows.find((c) => c.id === openId)
  const [making, setMaking] = useState(false)
  const [noFile, setNoFile] = useState<string>()
  // As if the server made the file: it takes a moment, and without a connection there is none.
  const make = (rows: readonly Copy[]) => {
    setMaking(true)
    setNoFile(undefined)
    setTimeout(() => {
      setMaking(false)
      if (offline) { setNoFile('Nie ma pliku, bo brakuje połączenia z serwerem. Pobierz ponownie, gdy wróci.'); return }
      const lines = [['Kopia', 'Urządzenie', 'Stan', 'Kiedy', 'Rozmiar (GB)'], ...rows.map((c) => [c.id, nameOf(c.device), STATES[c.state].label, f.stamp(c.at), String(c.size)])]
      // With a mark of its encoding, so that a sheet reads the Polish letters.
      download('kopie.csv', `\ufeff${lines.map((line) => line.map((cell) => `"${cell.replaceAll('"', '""')}"`).join(';')).join('\r\n')}`, 'text/csv;charset=utf-8')
    }, 900)
  }
  const close = (c: Copy) => { setFocus({ key: c.id }); setOpenId(undefined) }
  const change = (text: string, next: readonly Copy[]) => { setUndo({ text: `${text}: ${f.number(picked.size)}`, before: copies }); setCopies(next); setChecked(new Set()) }
  const changeOne = (c: Copy, text: string, next?: Partial<Copy>) => { setUndo({ text: `${text}: ${c.id}`, before: copies }); setCopies(next ? copies.map((x) => (x.id === c.id ? { ...x, ...next } : x)) : copies.filter((x) => x.id !== c.id)) }
  const remove = (c: Copy) => {
    const at = sorted.rows.indexOf(c)
    const next = sorted.rows[at + 1] ?? sorted.rows[at - 1]
    changeOne(c, 'Usunięta kopia')
    setOpenId(next?.id)
    if (next) setFocus({ key: next.id })
  }
  const failed = open?.state === 'failed'
  /** When the open copy did something, so many seconds after it began. */
  const after = (seconds: number) => new Date(open!.at.getTime() + seconds * 1000)
  return (
    <>
      <Workbench
        title="Kopie" count={f.number(sorted.rows.length)} filters={[states, device, days]}
        download={unread ? undefined : { shown: sorted.rows.length, all: copies.length, busy: making, error: noFile, onDownload: (what) => make(what === 'shown' ? sorted.rows : copies) }}
        selection={{ count: picked.size, onClear: () => setChecked(new Set()), actions: (
          <>
            <Button label="Zachowaj" disabled={offline && OFFLINE} onPress={() => change('Zachowane kopie', copies.map((c) => (picked.has(c.id) ? { ...c, kept: true } : c)))} />
            <Button label="Usuń" danger disabled={offline && OFFLINE} onPress={() => change('Usunięte kopie', copies.filter((c) => !picked.has(c.id)))} />
          </>
        ) }}
        detail={open && (
          <Pane
            title={nameOf(open.device)} status={<Status tone={state(open).tone}>{state(open).text}</Status>} onClose={() => close(open)}
            actions={[
              { label: 'Pokaż pliki', icon: <FolderOpen size={18} aria-hidden />, ...(failed ? { disabled: 'Nieudana kopia nie ma plików.', onPress: () => {} } : { href: filesOf(open.id, []) }) },
              { label: 'Przywróć…', icon: <RotateCcw size={18} aria-hidden />, danger: true, disabled: failed ? 'Nieudanej kopii nie da się przywrócić.' : offline && OFFLINE, question: { title: `Przywrócić kopię ${open.id}?`, detail: `Zastąpi obecne pliki: ${nameOf(open.device)}. Tego nie da się cofnąć.`, confirm: 'Przywróć', onConfirm: () => setUndo({ text: `Przywracanie: ${open.id}` }) } },
              { label: 'Opisz…', disabled: offline && OFFLINE, note: { title: `Opis kopii ${open.id}`, field: 'Opis', confirm: 'Zapisz', onConfirm: (note) => changeOne(open, 'Opisana kopia', { note }) } },
              { label: 'Zachowaj', icon: <Pin size={18} aria-hidden />, disabled: open.kept ? 'Ta kopia jest już zachowana.' : failed ? 'Nieudanej kopii nie ma po co zachować.' : offline && OFFLINE, onPress: () => changeOne(open, 'Zachowana kopia', { kept: true }) },
              { label: 'Usuń', danger: true, disabled: offline && OFFLINE, onPress: () => remove(open) },
            ]}
          >
            <Section title="Kopia">
              <Facts items={[['Numer', <Code key="n">{open.id}</Code>], ['Kiedy', open.at], ['Rozmiar', open.size ? gb(open.size) : 'Brak'], ['Zachowana', open.kept ? 'Tak' : 'Nie'], ...(open.note ? [['Opis', open.note] as const] : [])]} />
            </Section>
            <Section title="Przebieg">
              <Timeline items={[
                failed ? { text: 'Przerwana: brak połączenia', when: after(60), tone: 'bad' } : { text: 'Gotowa', when: after(open.size * 150), tone: 'ok' },
                { text: 'Rozpoczęta', when: open.at, tone: 'off' },
              ]} />
              <More label="Dziennik"><Raw label="Dziennik">{`${after(3).toISOString()} start ${open.id}\n${after(4).toISOString()} wersja 4.2.1\n${failed ? `${after(34).toISOString()} błąd: brak połączenia` : 'gotowe'}`}</Raw></More>
            </Section>
          </Pane>
        )}
      >
        <DataGrid label="Kopie" failed={unread} {...sorted} columns={columns} rowKey={(c) => c.id} selected={open?.id} onSelect={(c) => setOpenId(c.id)} focus={focus} checked={checked} onCheck={setChecked} empty={copies.length ? 'Żadna kopia nie pasuje do filtrów.' : 'Nie ma jeszcze żadnej kopii.'} />
      </Workbench>
      {undo && <Toast onClose={() => setUndo(undefined)} action={undo.before && { label: 'Cofnij', onPress: () => { if (undo.before) setCopies(undo.before); setUndo(undefined) } }}>{undo.text}</Toast>}
    </>
  )
}

const files = (n: number) => f.count(n, { pl: { one: 'element', few: 'elementy', many: 'elementów', other: 'elementu' } })
// Folders stay above files, also when the order turns.
const FILE_COLUMNS: readonly GridColumn<Entry>[] = [
  { header: 'Nazwa', cell: (e) => e.name, fill: true, sort: (e) => e.name },
  { header: 'Zmieniony', cell: (e) => e.changed, numeric: true, yields: true, sort: (e) => e.changed },
  { header: 'Rozmiar', cell: (e) => mb(e.size), numeric: true, phone: 'end', sort: (e) => e.size },
]

/** The files of one copy. A folder opens in the same list, a file in the right column. */
export function Files({ copy, device, older, path }: { copy: Copy; device: string; older: readonly Copy[]; path: readonly string[] }) {
  const here = find(path)
  const [query, setQuery] = useState('')
  const [checked, setChecked] = useState<ReadonlySet<string>>(new Set())
  const [openName, setOpenName] = useState<string>()
  const [focus, setFocus] = useState<{ key: string }>()
  const [said, setSaid] = useState<string>()
  const matching = here?.items?.filter((e) => e.name.toLowerCase().includes(query.trim().toLowerCase())) ?? []
  const byOrder = useSorted(matching, FILE_COLUMNS, { by: 'Nazwa' })
  const rows = [...byOrder.rows.filter((e) => e.items), ...byOrder.rows.filter((e) => !e.items)]
  const picked = rows.filter((e) => checked.has(e.name))
  const open = rows.find((e) => e.name === openName)
  const back = path.length
    ? { href: filesOf(copy.id, path.slice(0, -1)), label: path.length > 1 ? path[path.length - 2] : `${device}, ${f.when(copy.at)}` }
    : { href: `#/copies/${copy.id}`, label: `Kopia ${copy.id}` }
  if (!here?.items) return <MissingPage text="Nie ma takiego folderu" list={{ href: filesOf(copy.id, []), label: 'Pokaż pliki' }} />
  const restore = (what: string) => `Zastąpi obecny stan na urządzeniu „${device}”: ${what}. Tego nie da się cofnąć.`
  return (
    <>
      <Workbench
        title={path.length ? here.name : `${device}, ${f.when(copy.at)}`} count={files(here.items.length)} back={back}
        search={{ label: 'Szukaj w folderze', value: query, onChange: setQuery }}
        selection={{ count: picked.length, onClear: () => setChecked(new Set()), actions: (
          <ConfirmButton label="Przywróć…" danger title={`Przywrócić ${files(picked.length)}?`} detail={restore(picked.map((e) => e.name).join(', '))} confirm="Przywróć"
            onConfirm={() => { setSaid(`Przywracanie: ${files(picked.length)}`); setChecked(new Set()) }} />
        ) }}
        detail={open && (
          <Pane title={open.name} onClose={() => { setFocus({ key: open.name }); setOpenName(undefined) }}
            actions={[{ label: 'Przywróć…', icon: <RotateCcw size={18} aria-hidden />, danger: true, question: { title: `Przywrócić „${open.name}”?`, detail: restore(open.name), confirm: 'Przywróć', onConfirm: () => setSaid(`Przywracanie: ${open.name}`) } }]}>
            <Section title="Plik"><Facts items={[['Folder', path.join(' / ') || 'Pliki'], ['Zmieniony', open.changed], ['Rozmiar', mb(open.size)]]} /></Section>
            <Section title="W starszych kopiach">
              <Rows>{older.slice(0, 4).map((c) => <Row key={c.id} label={upper(f.when(c.at))} value={c.at < open.changed ? 'Wcześniejsza wersja' : 'Ta sama wersja'} href={filesOf(c.id, path)} />)}</Rows>
            </Section>
          </Pane>
        )}
      >
        <DataGrid
          label="Pliki" {...byOrder} rows={rows} columns={FILE_COLUMNS} rowKey={(e) => e.name} rowIcon={(e) => (e.items ? <Folder /> : <FileText />)} selected={open?.name} focus={focus} checked={checked} onCheck={setChecked}
          onSelect={(e) => { if (e.items) go(filesOf(copy.id, [...path, e.name])); else setOpenName(e.name) }} empty="Żaden plik nie pasuje."
        />
      </Workbench>
      {said && <Toast onClose={() => setSaid(undefined)}>{said}</Toast>}
    </>
  )
}
