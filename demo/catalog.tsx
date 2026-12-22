import { Pin, RotateCcw } from 'lucide-react'
import { useState } from 'react'
import {
  Actions, Button, Checkbox, Code, ConfirmButton, DataGrid, DataTable, Facts, Form, Menu, Meter, Message, More, Page, Pane, Raw, Row, Rows, Section, Segmented, Select, SelectField, Status, Switch, TextField, Toast,
  useFilter, useSorted, Workbench, type GridColumn, type Tone,
} from '../src'

type Backup = { id: string; device: string; state: 'done' | 'late' | 'failed'; size: number; made: number; kept: boolean; note?: string }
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
  { header: 'Zachowana', cell: (b) => (b.kept ? 'Tak' : ''), yields: true, sort: (b) => Number(b.kept) }, { header: 'Rozmiar', cell: (b) => `${b.size} GB`, numeric: true, yields: true, sort: (b) => b.size },
  { header: 'Dzień', cell: (b) => `${b.made}.11`, numeric: true, sort: (b) => b.made },
]
/** Sorting, filters with several values, the bar for selected rows and the details of one entry, on the screen they belong to. */
export function CatalogQueue() {
  const [backups, setBackups] = useState(BACKUPS)
  const [checked, setChecked] = useState<ReadonlySet<string>>(new Set())
  const [undo, setUndo] = useState<{ text: string; before?: Backup[] }>()
  const state = useFilter({ label: 'Stan', all: 'Każdy stan', options: (['failed', 'late', 'done'] as const).map((value) => ({ value, label: STATES[value].label })) })
  const device = useFilter({ label: 'Urządzenie', all: 'Wszystkie urządzenia', options: DEVICES.map((d) => ({ value: d, label: d })) })
  const sorted = useSorted(backups.filter((b) => state.has(b.state) && device.has(b.device)), BACKUP_COLUMNS, { by: 'Dzień', down: true })
  const picked = new Set(sorted.rows.filter((b) => checked.has(b.id)).map((b) => b.id))
  const [openId, setOpenId] = useState<string>()
  const [focus, setFocus] = useState<{ key: string }>()
  const open = sorted.rows.find((b) => b.id === openId)
  const close = (b: Backup) => { setFocus({ key: b.id }); setOpenId(undefined) }
  const change = (text: string, next: Backup[]) => { setUndo({ text: `${text}: ${picked.size}`, before: backups }); setBackups(next); setChecked(new Set()) }
  const remove = (b: Backup) => {
    const at = sorted.rows.indexOf(b)
    const next = sorted.rows[at + 1] ?? sorted.rows[at - 1]
    changeOne(b, 'Usunięta kopia')
    setOpenId(next?.id)
    if (next) setFocus({ key: next.id })
  }
  const changeOne = (b: Backup, text: string, next?: Partial<Backup>) => { setUndo({ text: `${text}: ${b.id}`, before: backups }); setBackups(next ? backups.map((x) => (x.id === b.id ? { ...x, ...next } : x)) : backups.filter((x) => x.id !== b.id)) }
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
        detail={open && (
          <Pane
            title={open.device} status={<Status tone={STATES[open.state].tone}>{STATES[open.state].label}</Status>} onClose={() => close(open)}
            actions={[
              { label: 'Zachowaj', icon: <Pin size={18} aria-hidden />, disabled: open.kept, onPress: () => changeOne(open, 'Zachowana kopia', { kept: true }) },
              { label: 'Przywróć…', icon: <RotateCcw size={18} aria-hidden />, danger: true, question: { title: `Przywrócić kopię ${open.id}?`, detail: `Zastąpi obecne pliki: ${open.device}. Tego nie da się cofnąć.`, confirm: 'Przywróć', onConfirm: () => setUndo({ text: `Przywracanie: ${open.id}` }) } },
              { label: 'Opisz…', note: { title: `Opis kopii ${open.id}`, field: 'Opis', confirm: 'Zapisz', onConfirm: (note) => changeOne(open, 'Opisana kopia', { note }) } },
              { label: 'Usuń', danger: true, onPress: () => remove(open) },
            ]}
          >
            <Section title="Kopia">
              <Facts items={[['Numer', <Code key="n">{open.id}</Code>], ['Dzień', `${open.made}.11`], ['Rozmiar', `${open.size} GB`], ['Zachowana', open.kept ? 'Tak' : 'Nie'], ...(open.note ? [['Opis', open.note] as const] : [])]} />
            </Section>
            <Section title="Zawartość">
              <Rows><Row label="Dokumenty" value={`${Math.round(open.size * 0.2)} GB`} /><Row label="Zdjęcia" value={`${Math.round(open.size * 0.7)} GB`} /><Row label="Inne" value={`${open.size - Math.round(open.size * 0.2) - Math.round(open.size * 0.7)} GB`} /></Rows>
            </Section>
            <Section title="Przebieg">
              <Facts items={[['22:00', 'Start'], ['22:41', open.state === 'failed' ? 'Przerwana: brak połączenia' : 'Koniec']]} />
              <More label="Dziennik"><Raw label="Dziennik">{`22:00:03 start ${open.id}\n22:00:04 wersja 4.2.1\n22:41:17 ${open.state === 'failed' ? 'błąd: brak połączenia' : 'gotowe'}`}</Raw></More>
            </Section>
          </Pane>
        )}
      >
        <DataGrid label="Kopie" {...sorted} columns={BACKUP_COLUMNS} rowKey={(b) => b.id} selected={open?.id} onSelect={(b) => setOpenId(b.id)} focus={focus} checked={checked} onCheck={setChecked} empty="Żadna kopia nie pasuje do filtrów." />
      </Workbench>
      {undo && <Toast onClose={() => setUndo(undefined)} action={undo.before && { label: 'Cofnij', onPress: () => { if (undo.before) setBackups(undo.before); setUndo(undefined) } }}>{undo.text}</Toast>}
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
          <Button label="Zmień" onPress={() => {}} /><Button label="Wysyłam…" onPress={() => {}} busy /><Button label="Niedostępny" onPress={() => {}} disabled />
          <Menu label="Więcej" items={[{ label: 'Zmień nazwę', onPress: () => setPicked('Zmień nazwę') }, { label: 'Odłącz', onPress: () => setPicked('Odłącz') }, { label: 'Usuń dziennik', danger: true, onPress: () => setPicked('Usuń dziennik') }]} />
          <ConfirmButton label="Wstrzymaj kopie" danger={false} title="Wstrzymać kopie wszystkich urządzeń?" detail="Nowe kopie nie powstaną, dopóki ich nie wznowisz." confirm="Wstrzymaj" onConfirm={() => setPicked('Wstrzymaj kopie')} />
          <ConfirmButton label="Usuń" danger title="Usunąć kopię z 4 grudnia?" detail="Tego nie da się cofnąć." confirm="Usuń kopię" onConfirm={() => setPicked('Usuń')} />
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
      <Section title="Całe ekrany">
        <Rows>
          <Row label="Kolejka ze szczegółami" href="#/catalog/queue" />
          <Row label="Liczby i dwie kolumny" href="#/" />
          <Row label="Lista" href="#/devices" />
          <Row label="Formularz" href="#/devices/new" />
        </Rows>
      </Section>
      <Section title="Pola">
        <Form submit="Zapisz" cancelHref="#/catalog" onSubmit={() => {}}>
          <TextField label="Nazwa" hint="Widoczna na liście" value={text} onChange={setText} />
          <SelectField label="Widok" value={view} onChange={setView} options={[{ value: 'day', label: 'Dzień' }, { value: 'week', label: 'Tydzień' }]} />
          <TextField label="Adres" value="192.0.2" onChange={() => {}} error="Adres ma mieć cztery części, np. 192.0.2.14." />
        </Form>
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
