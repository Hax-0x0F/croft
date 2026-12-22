import { useState } from 'react'
import {
  Actions, Button, Checkbox, ConfirmButton, DataGrid, DataTable, Menu, Meter, Message, Page, Row, Rows, Section, Segmented, Select, Status, Switch, TextField, Toast,
  useFilter, useSorted, Workbench, type GridColumn, type Tone,
} from '../src'

type Backup = { id: string; device: string; state: 'done' | 'late' | 'failed'; size: number; made: number; kept: boolean }
const STATES: Record<Backup['state'], { label: string; tone: Tone; rank: number }> = {
  failed: { label: 'Nieudana', tone: 'bad', rank: 2 }, late: { label: 'Spóźniona', tone: 'warn', rank: 1 }, done: { label: 'Gotowa', tone: 'ok', rank: 0 },
}
const DEVICES = ['Laptop Ani', 'Komputer w biurze', 'Serwer zdjęć', 'Łukasz, telefon', 'Tablet']
const BACKUPS: Backup[] = Array.from({ length: 30 }, (_, i) => ({
  id: `K-${130 - i}`, device: DEVICES[(i * 3) % 5], state: i % 7 === 2 ? 'failed' : i % 5 === 3 ? 'late' : 'done', size: 12 + ((i * 37) % 180), made: 30 - i, kept: i % 9 === 0,
}))
const BACKUP_COLUMNS: readonly GridColumn<Backup>[] = [
  { header: 'Kopia', cell: (b) => b.id, code: true, sort: (b) => b.id }, { header: 'Urządzenie', cell: (b) => b.device, fill: true, sort: (b) => b.device },
  { header: 'Stan', cell: (b) => <Status tone={STATES[b.state].tone}>{STATES[b.state].label}</Status>, sort: (b) => STATES[b.state].rank },
  { header: 'Zachowana', cell: (b) => (b.kept ? 'Tak' : ''), sort: (b) => Number(b.kept) }, { header: 'Rozmiar', cell: (b) => `${b.size} GB`, numeric: true, sort: (b) => b.size },
  { header: 'Dzień', cell: (b) => `${b.made}.11`, numeric: true, sort: (b) => b.made },
]
/** Sorting, filters with several values and the bar for selected rows, on the screen they belong to. */
export function CatalogQueue() {
  const [backups, setBackups] = useState(BACKUPS)
  const [checked, setChecked] = useState<ReadonlySet<string>>(new Set())
  const [undo, setUndo] = useState<{ text: string; before: Backup[] }>()
  const state = useFilter({ label: 'Stan', all: 'Każdy stan', options: (['failed', 'late', 'done'] as const).map((value) => ({ value, label: STATES[value].label })) })
  const device = useFilter({ label: 'Urządzenie', all: 'Wszystkie urządzenia', options: DEVICES.map((d) => ({ value: d, label: d })) })
  const sorted = useSorted(backups.filter((b) => state.has(b.state) && device.has(b.device)), BACKUP_COLUMNS, { by: 'Dzień', down: true })
  const picked = new Set(sorted.rows.filter((b) => checked.has(b.id)).map((b) => b.id))
  const flip = (id: string) => { const next = new Set(checked); if (!next.delete(id)) next.add(id); setChecked(next) }
  const change = (text: string, next: Backup[]) => { setUndo({ text: `${text}: ${picked.size}`, before: backups }); setBackups(next); setChecked(new Set()) }
  return (
    <>
      <Workbench
        title="Kopie" count={String(sorted.rows.length)} filters={[state, device]}
        selection={{ count: picked.size, onClear: () => setChecked(new Set()), actions: (
          <>
            <Button label="Zachowaj" onPress={() => change('Zachowane kopie', backups.map((b) => (picked.has(b.id) ? { ...b, kept: true } : b)))} />
            <Button label="Usuń" danger onPress={() => change('Usunięte kopie', backups.filter((b) => !picked.has(b.id)))} />
          </>
        ) }}
      >
        <DataGrid label="Kopie" {...sorted} columns={BACKUP_COLUMNS} rowKey={(b) => b.id} onSelect={(b) => flip(b.id)} checked={checked} onCheck={setChecked} empty="Żadna kopia nie pasuje do filtrów." />
      </Workbench>
      {undo && <Toast onClose={() => setUndo(undefined)} action={{ label: 'Cofnij', onPress: () => { setBackups(undo.before); setUndo(undefined) } }}>{undo.text}</Toast>}
    </>
  )
}

export function Catalog() {
  const [on, setOn] = useState(true)
  const [view, setView] = useState<'day' | 'week'>('day')
  const [text, setText] = useState('')
  const [picked, setPicked] = useState('')
  return (
    <Page title="Komponenty">
      <Section title="Stan">
        <Actions>
          <Status tone="ok">Działa</Status><Status tone="warn">Uwaga</Status><Status tone="bad">Błąd</Status>
          <Status tone="off">Wyłączone</Status><Status tone="busy">Trwa</Status>
        </Actions>
      </Section>
      <Section title="Komunikat">
        <Message tone="bad" action={{ label: 'Połącz ponownie', onPress: () => {} }}>Brak połączenia z dyskiem kopii.</Message>
        <Message tone="warn">Zostało mało miejsca. Usuń stare kopie albo dodaj dysk.</Message>
        <Message tone="off">Kopie są wstrzymane do jutra.</Message>
      </Section>
      <Section title="Przyciski">
        <Actions>
          <Button label="Zmień" onPress={() => {}} /><Button label="Niedostępny" onPress={() => {}} disabled />
          <Menu label="Więcej" items={[{ label: 'Zmień nazwę', onPress: () => setPicked('Zmień nazwę') }, { label: 'Odłącz', danger: true, onPress: () => setPicked('Odłącz') }]} />
          <ConfirmButton label="Usuń" title="Usunąć kopię z 4 grudnia?" detail="Tego nie da się cofnąć." confirm="Usuń kopię" onConfirm={() => setPicked('Usuń')} />
        </Actions>
        {picked && <p>Wybrano: {picked}</p>}
      </Section>
      <Section title="Wybór">
        <Actions>
          <Switch label="Przełącznik" checked={on} onChange={setOn} />
          <Segmented label="Widok" value={view} onChange={setView} options={[{ value: 'day', label: 'Dzień' }, { value: 'week', label: 'Tydzień' }]} />
          <Select label="Widok" value={view} onChange={setView} options={[{ value: 'day', label: 'Dzień' }, { value: 'week', label: 'Tydzień' }]} />
        </Actions>
        <Checkbox label="Zapamiętaj wybór" checked={on} onChange={setOn} />
      </Section>
      <Section title="Kolejka">
        <Rows><Row label="Sortowanie, filtry i zaznaczanie" href="#/catalog/queue" /></Rows>
      </Section>
      <Section title="Pola">
        <TextField label="Nazwa" hint="Widoczna na liście" value={text} onChange={setText} />
        <TextField label="Adres" value="192.0.2" onChange={() => {}} error="Adres ma mieć cztery części, np. 192.0.2.14." />
      </Section>
      <Section title="Zajętość">
        <Meter label="Zdjęcia" value={40} max={100} text="40 %" limits={{ warn: 80, bad: 95 }} />
        <Meter label="Dokumenty" value={85} max={100} text="85 %" limits={{ warn: 80, bad: 95 }} />
        <Meter label="Filmy" value={97} max={100} text="97 %" limits={{ warn: 80, bad: 95 }} />
      </Section>
      <Section title="Wczytywanie">
        <DataTable label="Urządzenia" rows={undefined as string[] | undefined} rowKey={(r) => r} columns={[{ header: 'Nazwa', cell: (r) => r }, { header: 'Stan', cell: (r) => r }, { header: 'Rozmiar', cell: (r) => r, numeric: true }]} empty={{ title: 'Pusto' }} />
      </Section>
      <Section title="Pusta tabela">
        <DataTable label="Kopie" rows={[] as string[]} rowKey={(r) => r} columns={[{ header: 'Data', cell: (r) => r }]}
          empty={{ title: 'Nie ma jeszcze żadnej kopii', text: 'Pierwsza powstanie dziś o 22:00.', action: { label: 'Zrób kopię teraz', onPress: () => {} } }} />
      </Section>
    </Page>
  )
}
