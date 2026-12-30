import { useEffect, useRef, useState } from 'react'
import {
  Actions, Button, Chart, Checkbox, CheckboxField, ChoiceField, Code, Comments, Conflict, ConfirmButton, DataGrid, DataTable, DateField, DateTimeField, DateTimeRangeField, EditPane, Facts, Failed, FailedPage, FileField, Form, Menu, Message, Meter, MissingPage, NumberField, Page, Row, Rows, RowsField, Section, Segmented, Select, SelectField, Status, Switch, TextField, TimeField, Timeline, Tip,
  useEdit, useSorted, type CellState, type Edit, type Range,
} from '../src'
import { COPIES, DEVICES, gb as size, STATES, type Copy } from './backups'
import { CUSTOMERS, PRODUCTS } from './orders'
import { at, f, NOW } from './shared'
import { useUploads, type Upload } from './uploads'

const DISK = [1310, 1420, 1480, 1590, 1700, 1784].map((value, i) => ({ label: f.month(new Date(2026, 6 + i)), value }))
const gb = (n: number) => f.size(n * 1e9)
/** A long made-up log: enough rows to draw them in portions. */
const LOG = Array.from({ length: 180 }, (_, i) => ({ id: i, name: ['Laptop Ani', 'Komputer w biurze', 'Serwer zdjęć', 'Telefon Łukasza'][(i * 7) % 4], day: at(-Math.floor(i / 4)), size: 1 + ((i * 37) % 41) }))
const LOG_COLUMNS = [
  { header: 'Urządzenie', cell: (x: (typeof LOG)[number]) => x.name, sort: (x: (typeof LOG)[number]) => x.name },
  { header: 'Dzień', cell: (x: (typeof LOG)[number]) => ({ at: x.day, day: true }) as const, sort: (x: (typeof LOG)[number]) => x.day },
  { header: 'Rozmiar', cell: (x: (typeof LOG)[number]) => gb(x.size), numeric: true, sort: (x: (typeof LOG)[number]) => x.size },
] as const
const ADMIN = 'Może to tylko administrator. Poproś: Anna Lis.'
const NO_ANSWER = 'Serwer nie odpowiada. Wyślij ponownie za chwilę.'
/** Each kind of cell: a value, a state, an empty one, and a second link beside the one of the row. */
const COPY_COLUMNS = [
  { header: 'Kopia', cell: (c: Copy) => c.id, code: true },
  { header: 'Urządzenie', cell: (c: Copy) => DEVICES.find((d) => d.id === c.device)!.name, href: (c: Copy) => `#/devices/${c.device}` },
  { header: 'Stan', cell: (c: Copy): CellState => ({ tone: STATES[c.state].tone, text: STATES[c.state].label }) },
  { header: 'Rozmiar', cell: (c: Copy) => (c.size ? size(c.size) : ''), numeric: true },
] as const
const MANY = COPIES.slice(0, 46)
const copies = { rowKey: (c: Copy) => c.id, rowHref: (c: Copy) => `#/copies/${c.id}`, columns: COPY_COLUMNS, empty: { title: 'Nie ma jeszcze żadnej kopii' } }
/** For the empty lists, which have no rows. */
const NONE: readonly string[] = []
const ONE = [{ header: 'Nazwa', cell: (r: string) => r }] as const

const BACK = { href: '#/catalog', label: 'Komponenty' }
export function CatalogFailed() {
  const [busy, setBusy] = useState(false)
  return <FailedPage text="Nie udało się wczytać urządzenia" back={BACK} busy={busy} onRetry={() => { setBusy(true); setTimeout(() => setBusy(false), 1200) }} />
}
export const CatalogMissing = () => <MissingPage text="Nie ma takiego urządzenia" list={{ href: BACK.href, label: 'Pokaż komponenty' }} />
/** A Start with a long table: it draws five rows and says how many there are. */
export const CatalogStart = () => (
  <Page back={BACK} state={{ tone: 'warn', title: 'Komputer w biurze nie ma świeżej kopii' }} action={{ label: 'Pokaż urządzenie', href: '#/devices/desktop' }}
    // The values of a chart are not a list of Start: all six stay.
    aside={<Section title="Zajęte miejsce"><Chart kind="time" label="Zajęte miejsce, ostatnie 6 miesięcy" names={['Miesiąc', 'Zajęte']} format={gb} points={DISK} /></Section>}>
    <Section title="Ostatnie kopie"><DataTable label="Ostatnie kopie" rows={MANY} {...copies} allHref="#/catalog/list" /></Section>
  </Page>
)
/** Five columns in the narrow part of a page with `aside`, with words longer than any column: they wrap. */
const WIDE = [
  { name: 'kopia-zapasowa-laptopa-ani-przed-wymianą-dysku-w-serwerowni-2026', plan: 'Codziennie', who: 'Anna Lis' },
  { name: 'Serwer zdjęć', plan: 'Przeciwpożarowa', who: 'Administratorzy' },
] as const
export const CatalogWide = () => (
  <Page back={BACK} title="Pięć kolumn" aside={<Section title="Zajęte miejsce"><p>Dysk w szafie jest zajęty w połowie.</p></Section>}>
    <Section title="Zestawy kopii">
      <DataTable label="Zestawy kopii" rows={WIDE} rowKey={(x) => x.name} empty={{ title: 'Nie ma jeszcze żadnej kopii' }} columns={[
        { header: 'Nazwa', cell: (x) => x.name }, { header: 'Stan', cell: (): CellState => ({ tone: 'bad', text: 'Brak świeżej kopii' }) },
        { header: 'Plan', cell: (x) => x.plan }, { header: 'Właściciel', cell: (x) => x.who }, { header: 'Rozmiar', cell: () => '1,1\u00a0TB', numeric: true },
      ]} />
    </Section>
  </Page>
)
/** The export of a list in the head of its page. The first try fails, to show what that looks like. */
export function CatalogList() {
  const [failed, setFailed] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string>()
  const [tries, setTries] = useState(0)
  const rows = failed ? MANY.filter((c) => c.state === 'failed') : MANY
  const make = () => {
    setBusy(true)
    setError(undefined)
    setTimeout(() => { setBusy(false); setTries(tries + 1); if (tries === 0) setError(NO_ANSWER) }, 1200)
  }
  return (
    <Page title="Ostatnie kopie" back={{ href: '#/catalog/start', label: 'Start z długą tabelą' }} download={{ shown: rows.length, all: MANY.length, busy, error, onDownload: make }}>
      <Section title="Widok"><Checkbox label="Tylko nieudane" checked={failed} onChange={setFailed} /></Section>
      <DataTable label="Ostatnie kopie" rows={rows} {...copies} />
    </Page>
  )
}

/** The name „Archiwum” never gets through, to show what a failed send looks like in the right column. */
function Rename({ name, onSave, onClose }: { name: string; onSave: (name: string) => void; onClose: () => void }) {
  const [draft, setDraft] = useState(name)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string>()
  const answer = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(answer.current), [])
  const save = () => {
    if (!draft) return
    if (draft !== 'Archiwum') { onSave(draft); return }
    setBusy(true)
    setError(undefined)
    answer.current = setTimeout(() => { setBusy(false); setError(NO_ANSWER) }, 1200)
  }
  return <EditPane title="Zmień nazwę" changed={draft !== name} busy={busy} error={error} onSave={save} onClose={onClose}><TextField label="Nazwa" value={draft} onChange={setDraft} error={draft ? undefined : 'Wpisz nazwę.'} /></EditPane>
}

/** What two people change at once. */
type Due = 'today' | 'tomorrow' | 'friday'
type Tents = { who: string; due: Due; note: string | null }
const DUE: Record<Due, string> = { today: 'Dziś', tomorrow: 'Jutro', friday: 'W piątek' }
const PEOPLE = ['Anna Lis', 'Kasia Sowa', 'Marek Wrona', 'Ewa Zima'].map((x) => ({ value: x, label: x }))
const DUES = (Object.keys(DUE) as Due[]).map((value) => ({ value, label: DUE[value] }))
const TENT_FIELDS = {
  who: { label: 'Osoba', text: (who: string) => who },
  due: { label: 'Termin', text: (due: Due) => DUE[due] },
  note: { label: 'Uwagi', text: (note: string | null) => note ?? '' },
}
const START: Tents = { who: 'Anna Lis', due: 'friday', note: 'Dwa duże namioty.' }
/** What Jan Kos saves, and what he saves the next time. */
const THEIRS: Tents = { who: 'Marek Wrona', due: 'today', note: 'Trzy duże. Mały odpada, bo kasa stanie w budynku. Wypożyczalnia przywiezie je w piątek po 14:00 i odbierze w poniedziałek rano. Potwierdzić trzeba do środy, inaczej rezerwacja przepada.' }
const AGAIN: Tents = { who: 'Ewa Zima', due: 'tomorrow', note: 'Cztery duże.' }

/** A made-up server with a second person. "Jan Kos po cichu": the server holds their value, refuses the save, and only
 *  then does the panel get it. "Serwer zwleka" and "Serwer milczy": the next save waits until one of the two buttons
 *  answers it, the second without `busy`. Like a real one, the server gives `null` for an emptied note. */
function useShared() {
  const [saved, setSaved] = useState(START)
  const [by, setBy] = useState({ who: 'Kasia Sowa', at: at(-1, 14, 5) })
  const [hidden, setHidden] = useState<Tents>()
  const [busy, setBusy] = useState(false)
  const [sent, setSent] = useState<string>()
  const [calls, setCalls] = useState(0)
  const [slow, setSlow] = useState<'busy' | 'quiet'>()
  const [waiting, setWaiting] = useState<{ changes: Partial<Tents>; done?: () => void }>()
  const [taken, setTaken] = useState(false)
  const answer = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(answer.current), [])
  const theirs = (value: Partial<Tents>) => { setSaved((now) => ({ ...now, ...value })); setBy({ who: 'Jan Kos', at: at(0, 9, 52) }) }
  const store = (changes: Partial<Tents>, done?: () => void) => {
    setSaved((now) => ({ ...now, ...changes, ...('note' in changes && { note: changes.note ?? null }) }))
    setBy({ who: 'Anna Lis', at: NOW })
    setSent(Object.entries(changes).map(([key, value]) => `${TENT_FIELDS[key as keyof Tents].label}: ${(TENT_FIELDS[key as keyof Tents].text as (v: unknown) => string)(value)}`).join(', ') || 'nic')
    done?.()
  }
  const save = (changes: Partial<Tents>, done?: () => void) => {
    setCalls((n) => n + 1)
    if (slow) {
      setWaiting({ changes, done })
      setBusy(slow === 'busy')
      return
    }
    if (hidden) {
      setBusy(true)
      answer.current = setTimeout(() => { setBusy(false); theirs(hidden); setHidden(undefined) }, 600)
      return
    }
    store(changes, done)
  }
  const answerWaiting = (stored: boolean) => {
    setBusy(false)
    setSlow(undefined)
    setWaiting(undefined)
    if (stored && waiting) store(waiting.changes, waiting.done)
  }
  // Buttons of the demo, among the fields, so that they are in reach also where the fields cover the screen.
  const others = (
    <Actions>
      <Button label="Zapisuje Jan Kos" onPress={() => theirs(saved.who === THEIRS.who ? AGAIN : THEIRS)} />
      <Button label="Jan Kos: sam termin" onPress={() => theirs({ due: THEIRS.due })} />
      <Button label="Jan Kos po cichu" onPress={() => setHidden(THEIRS)} />
      <Button label="Serwer zwleka" onPress={() => setSlow('busy')} />
      <Button label="Serwer milczy" onPress={() => setSlow('quiet')} />
      <Button label="Serwer zapisuje" onPress={() => answerWaiting(true)} />
      <Button label="Serwer odmawia" onPress={() => answerWaiting(false)} />
      <Button label="Termin zajęty" onPress={() => setTaken(true)} />
    </Actions>
  )
  const last = (
    <>
      {calls > 0 && <p data-calls={calls}>Wywołania zapisu: {calls}</p>}
      {sent && <p data-sent="">Wysłane: {sent}</p>}
    </>
  )
  return { saved, by, busy, save, others, last, taken }
}
function TentFields({ edit, shared: { by, taken } }: { edit: Edit<Tents>; shared: ReturnType<typeof useShared> }) {
  return (
    <>
      <SelectField label="Osoba" value={edit.draft.who} onChange={(who) => edit.set({ who })} options={PEOPLE} />
      <SelectField label="Termin" value={edit.draft.due} onChange={(due) => edit.set({ due })} options={DUES} error={taken ? 'Ten termin jest zajęty.' : undefined} />
      <TextField label="Uwagi" long optional value={edit.draft.note ?? ''} onChange={(note) => edit.set({ note: note || undefined })} />
      <Conflict edit={edit} by={by} fields={TENT_FIELDS} />
    </>
  )
}
function TentPane({ shared, onClose }: { shared: ReturnType<typeof useShared>; onClose: () => void }) {
  const edit = useEdit(shared.saved)
  return (
    <EditPane title="Zamówić namioty" edit={edit} busy={shared.busy} onSave={(changes) => shared.save(changes, onClose)} onClose={onClose}>
      <TentFields edit={edit} shared={shared} />
      {shared.others}
    </EditPane>
  )
}
/** Two people change the same order: on a page of settings, in the right column (`pane`) and in a form (`form`). */
export function CatalogTogether({ kind }: { kind?: string }) {
  const shared = useShared()
  const edit = useEdit(shared.saved)
  const [editing, setEditing] = useState(false)
  if (kind === 'pane') {
    return (
      <Page title="Dwie osoby: prawa kolumna" back={BACK}>
        {shared.last}
        <Section title="Zamówienie"><Facts items={[['Osoba', shared.saved.who], ['Termin', DUE[shared.saved.due]], ['Uwagi', shared.saved.note ?? 'Brak']]} /></Section>
        <Button label="Zmień" onPress={() => setEditing(true)} />
        {editing && <TentPane shared={shared} onClose={() => setEditing(false)} />}
      </Page>
    )
  }
  if (kind === 'form') {
    return (
      <Page title="Dwie osoby: formularz" back={BACK}>
        {shared.last}
        <Form submit="Zapisz" cancelHref={BACK.href} changed={edit.changed} busy={shared.busy} onSubmit={() => shared.save(edit.changes)}>
          <TentFields edit={edit} shared={shared} />
        </Form>
        {shared.others}
      </Page>
    )
  }
  return (
    <Page title="Dwie osoby: ustawienia" back={BACK} save={{ changes: Object.keys(edit.changes).length, busy: shared.busy, onSave: () => shared.save(edit.changes), onDiscard: edit.discard }}>
      {shared.last}
      <Section title="Zamówienie"><TentFields edit={edit} shared={shared} /></Section>
      {shared.others}
    </Page>
  )
}

/** Each field of time: empty, filled and with an error. */
function Times() {
  const [backup, setBackup] = useState<string>()
  const [test, setTest] = useState<string | undefined>('14:05')
  const [quiet, setQuiet] = useState<string | undefined>('07:00')
  const [abroad, setAbroad] = useState<string | undefined>('09:00')
  const [check, setCheck] = useState<Date>()
  const [meeting, setMeeting] = useState<Date | undefined>(at(1, 9, 30))
  const [past, setPast] = useState<Date | undefined>(at(-1, 12))
  // An hour before the hour that comes twice in Warsaw: type 2:30 to be asked which one.
  const [night, setNight] = useState<Date | undefined>(new Date(Date.UTC(2027, 9, 30, 23)))
  const [pause, setPause] = useState<Range>()
  const [away, setAway] = useState<Range | undefined>({ from: at(2, 14), to: at(2, 16) })
  const [works, setWorks] = useState<Range | undefined>({ from: at(3, 8), to: at(3, 9) })
  // More days than one, so it opens with both.
  const [repair, setRepair] = useState<Range | undefined>({ from: at(13, 8), to: at(16, 16) })
  // The night when the clocks go back in Warsaw: type 2:10 and 2:50 to be asked about both ends.
  const [shift, setShift] = useState<Range | undefined>({ from: new Date(Date.UTC(2027, 9, 30, 22)), to: new Date(Date.UTC(2027, 9, 31, 4)) })
  return (
    <>
      <Section title="Godzina">
        <TimeField label="Godzina kopii" value={backup} onChange={setBackup} />
        <TimeField label="Godzina testu dysku" hint="Test trwa około godziny" value={test} onChange={setTest} />
        <TimeField label="Cisza do" value={quiet} onChange={setQuiet} error="Biuro otwiera o 08:00." />
        <TimeField label="Godzina w biurze w Nowym Jorku" zone="America/New_York" value={abroad} onChange={setAbroad} />
      </Section>
      <Section title="Dzień z godziną">
        <DateTimeField label="Przegląd dysku" value={check} onChange={setCheck} today={NOW} />
        <DateTimeField label="Spotkanie" value={meeting} onChange={setMeeting} today={NOW} />
        <DateTimeField label="Przypomnienie" value={past} onChange={setPast} today={NOW} error="Ten termin już minął." />
        <DateTimeField label="Kopia w noc zmiany czasu" zone="Europe/Warsaw" value={night} onChange={setNight} today={NOW} />
      </Section>
      <Section title="Od do, z godzinami">
        <DateTimeRangeField label="Przerwa w kopiach" value={pause} onChange={setPause} today={NOW} />
        <DateTimeRangeField label="Wyjazd" value={away} onChange={setAway} today={NOW} />
        <DateTimeRangeField label="Prace w serwerowni" value={works} onChange={setWorks} today={NOW} error="W tym czasie trwa kopia serwera." />
        <DateTimeRangeField label="Remont sali" value={repair} onChange={setRepair} today={NOW} />
        <DateTimeRangeField label="Nocna zmiana" zone="Europe/Warsaw" value={shift} onChange={setShift} today={NOW} />
      </Section>
    </>
  )
}

/** A file in each state. They stand still; a file that is added or sent again goes on. */
const UPLOADS: readonly Upload[] = [
  { id: 'plan', name: 'Plan sali.png', size: 2_400_000, state: 'chosen' },
  { id: 'photos', name: 'Zdjęcia z przeglądu.pdf', size: 8_100_000, state: 'sending', percent: 45 },
  { id: 'list', name: 'Spis sprzętu.pdf', size: 340_000, state: 'sending' },
  { id: 'deal', name: 'Umowa serwisowa z bardzo długą nazwą, podpisana przez obie strony.pdf', size: 1_200_000, state: 'failed', error: 'Serwer nie odpowiada. Wyślij ponownie za chwilę.' },
  { id: 'offer', name: 'Oferta.pdf', size: 900, state: 'sent' },
]
function Files() {
  const one = useUploads()
  const many = useUploads({ start: UPLOADS })
  return (
    <Section title="Plik">
      <FileField label="Faktura" kinds={['.pdf']} maxMB={1} files={one.files} onAdd={one.replace} hint="Trafi do księgowości." />
      <FileField label="Załączniki" multiple kinds={['.pdf', '.jpg', '.png']} maxMB={10} files={many.files} onAdd={many.add} />
      <FileField label="Mapa mieszkania" kinds={['.png']} maxMB={5} files={[]} onAdd={() => {}} error="Wybierz plik z mapą." />
    </Section>
  )
}

/** What a restored file does when one of the same name is there. */
const CLASH = [
  { value: 'both', label: 'Zostaw oba', note: 'Przywrócony plik dostaje w nazwie datę kopii.' },
  { value: 'old', label: 'Zostaw obecny', note: 'Z kopii przyjdą tylko pliki, których brakuje.' },
  { value: 'new', label: 'Zastąp', note: 'Obecny plik znika. Tego nie da się cofnąć.' },
] as const
/** Names too long for one row, so they are a list. */
const WHERE = [
  { value: 'same', label: 'W to samo miejsce', note: 'Pliki wracają tam, skąd są z kopii.' },
  { value: 'new', label: 'Do nowego folderu', note: 'Nic obecnego nie zostanie zmienione.' },
  { value: 'disk', label: 'Na dysk zewnętrzny', note: 'Dysk musi być podłączony do końca.' },
] as const
function Choices() {
  const [empty, setEmpty] = useState<(typeof CLASH)[number]['value']>()
  const [filled, setFilled] = useState<(typeof CLASH)[number]['value'] | undefined>('both')
  const [wrong, setWrong] = useState<(typeof CLASH)[number]['value']>()
  const [where, setWhere] = useState<(typeof WHERE)[number]['value']>()
  return (
    <Section title="Wybór z opisem">
      <ChoiceField label="Gdy plik już jest" value={empty} onChange={setEmpty} options={CLASH} />
      <ChoiceField label="Gdy folder już jest" hint="Dotyczy też folderów w środku" value={filled} onChange={setFilled} options={CLASH} />
      <ChoiceField label="Gdy zdjęcie już jest" value={wrong} onChange={setWrong} options={CLASH} error={wrong ? undefined : 'Wybierz, co zrobić.'} />
      <ChoiceField label="Dokąd przywrócić" value={where} onChange={setWhere} options={WHERE} />
    </Section>
  )
}

/** Each number: empty, filled and with an error. */
function Numbers() {
  const [keep, setKeep] = useState<number>()
  const [space, setSpace] = useState<number | undefined>(2500.5)
  const [money, setMoney] = useState<number | undefined>(12500)
  const [warn, setWarn] = useState<number | undefined>(97)
  return (
    <Section title="Liczba">
      <NumberField label="Przechowuj kopie" unit="dni" min={1} max={3650} whole value={keep} onChange={setKeep} />
      <NumberField label="Miejsce na kopie" unit="GB" min={100} value={space} onChange={setSpace} />
      <NumberField label="Budżet na dyski" optional hint="Na cały rok." unit="zł" value={money} onChange={setMoney} />
      <NumberField label="Ostrzegaj, gdy zajęte" unit="%" min={1} max={100} value={warn} onChange={setWarn} error={warn !== undefined && warn > 95 ? 'Na następną kopię może zabraknąć miejsca.' : undefined} />
    </Section>
  )
}

type Reader = { id: string; mail: string; when: 'always' | 'bad' }
type Watched = { id: string; address: string }
const WHEN = [{ value: 'always', label: 'Zawsze' }, { value: 'bad', label: 'Przy problemie' }] as const
let readers = 0
let watched = 0
/** Two lists of rows without a sum in one form, the first with a list in the open one. */
function Readers() {
  const [rows, setRows] = useState<readonly Reader[]>(() => ['anna.lis', 'jan.kos', 'biuro'].map((who, i) => ({ id: who, mail: `${who}@example.com`, when: i === 1 ? 'bad' : 'always' })))
  const [hosts, setHosts] = useState<readonly Watched[]>(() => ['192.0.2.14', '192.0.2.20'].map((address) => ({ id: address, address })))
  return (
    <Section title="Lista w formularzu">
      <Form submit="Zapisz raport" cancelHref="#/catalog" changed={false} onSubmit={() => {}}>
        <RowsField
          label="Odbiorcy" optional add="Dodaj odbiorcę" rows={rows} onChange={setRows} rowKey={(r) => r.id} sum={false}
          blank={() => ({ id: `reader${readers++}`, mail: '', when: 'always' as const })}
          text={(r) => ({ name: r.mail, about: WHEN.find((w) => w.value === r.when)!.label })}
          check={(r) => ({ mail: /^\S+@\S+\.\S+$/.test(r.mail.trim()) ? undefined : 'Wpisz cały adres, np. jan@example.com.' })}
          fields={(r, set, error) => (
            <>
              <TextField label="E-mail" type="email" value={r.mail} onChange={(mail) => set({ mail })} error={error.mail} />
              <SelectField label="Kiedy wysyłać" value={r.when} onChange={(when) => set({ when })} options={WHEN} />
            </>
          )}
        />
        <RowsField
          label="Sprawdzane adresy" optional add="Dodaj adres" rows={hosts} onChange={setHosts} rowKey={(h) => h.id} sum={false}
          blank={() => ({ id: `watched${watched++}`, address: '' })}
          text={(h) => ({ name: h.address })}
          check={(h) => ({ address: h.address.trim() ? undefined : 'Wpisz adres.' })}
          fields={(h, set, error) => <TextField label="Adres" value={h.address} onChange={(address) => set({ address })} error={error.address} />}
        />
      </Form>
    </Section>
  )
}

export function Catalog() {
  const [on, setOn] = useState(true)
  const [view, setView] = useState<'day' | 'week'>('day')
  const [text, setText] = useState('')
  const [picked, setPicked] = useState('')
  const [said, setSaid] = useState([{ who: 'Jan Kos', when: at(-1, 14, 10), text: 'Dysk jest już podłączony.' }])
  const [draft, setDraft] = useState('')
  const [long, setLong] = useState('')
  const [date, setDate] = useState<Date | undefined>(at(1))
  const [name, setName] = useState('Dysk w szafie')
  const [editing, setEditing] = useState(false)
  const [tries, setTries] = useState(false)
  const [days, setDays] = useState<readonly string[]>(['mon'])
  const [sending, setSending] = useState<'busy' | 'failed'>()
  const log = useSorted(LOG, LOG_COLUMNS, { by: 'Dzień', down: true })
  const [customer, setCustomer] = useState('c2')
  const [products, setProducts] = useState<readonly string[]>(['p0', 'p26'])
  const [none, setNone] = useState<readonly string[]>([])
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
        {/* Only the answer to a test that the person started. */}
        <Message tone="ok">Połączenie działa.</Message>
      </Section>
      <Section title="Przyciski">
        <Actions>
          <Button label="Zmień" onPress={() => {}} /><Button label="Wysyłam…" onPress={() => {}} busy /><Button label="Niedostępny" onPress={() => {}} disabled={ADMIN} />
          <Menu label="Więcej" items={[{ label: 'Zmień nazwę', onPress: () => setPicked('Zmień nazwę') }, { label: 'Odłącz', onPress: () => setPicked('Odłącz') }, { label: 'Usuń dziennik', danger: true, onPress: () => setPicked('Usuń dziennik') }]} />
          <ConfirmButton label="Wstrzymaj kopie" danger={false} title="Wstrzymać kopie wszystkich urządzeń?" detail="Nowe kopie nie powstaną, dopóki ich nie wznowisz." confirm="Wstrzymaj" onConfirm={() => setPicked('Wstrzymaj kopie')} />
          <ConfirmButton label="Usuń" danger title={`Usunąć kopię z ${f.day(at(-18))}?`} detail="Tego nie da się cofnąć." confirm="Usuń kopię" onConfirm={() => setPicked('Usuń')} />
        </Actions>
        {picked && <p>Wybrano: {picked}</p>}
      </Section>
      <Section title="Dymek na rzeczy">
        <Facts items={[[<Tip key="kept" text="Ta kopia nie zniknie, gdy skończy się miejsce.">Zachowana</Tip>, 'Tak'], ['Rozmiar', <Tip key="size" text="Tyle miejsca zajęły nowe i zmienione pliki.">{gb(412)}</Tip>]]} />
      </Section>
      {/* Only for what people carry elsewhere. A long value wraps beside its button. */}
      <Section title="Kopiowanie">
        <Facts items={[['Adres', <Code key="a" copy="adres">192.0.2.14</Code>], ['Identyfikator', <Code key="i" copy="identyfikator">urzadzenie-przykladowe-w-szafie-na-drugim-pietrze-0007</Code>]]} />
      </Section>
      {/* A key is hidden at first. The second one was just made: it is shown, and cannot be read again. */}
      <Section title="Klucz">
        <Facts items={[
          ['Klucz', <Code key="k" copy="klucz" secret>przyklad-to-nie-jest-klucz-7c1e</Code>],
          ['Klucz dostępu', <Code key="a" copy="klucz dostępu" secret="once">przyklad-nowego-klucza-4d2a</Code>],
        ]} />
        <Rows><Row label="Klucz odzyskiwania" value={<Code copy="klucz odzyskiwania" secret>przyklad-odzyskiwania-0b9f</Code>} /></Rows>
      </Section>
      <Section title="Wybór">
        <Actions>
          <Switch label="Przełącznik" checked={on} onChange={setOn} />
          <Switch label="Przełącznik bez uprawnień" checked={false} onChange={() => {}} disabled={ADMIN} />
          <Segmented label="Widok" value={view} onChange={setView} options={[{ value: 'day', label: 'Dzień' }, { value: 'week', label: 'Tydzień' }]} />
          <Select label="Widok" value={view} onChange={setView} options={[{ value: 'day', label: 'Dzień' }, { value: 'week', label: 'Tydzień' }]} />
        </Actions>
        <Checkbox label="Zapamiętaj wybór" checked={on} onChange={setOn} />
        <Checkbox label="Zdjęcia" value={gb(128)} checked={on} onChange={setOn} />
      </Section>
      <Section title="Całe ekrany">
        <Rows>
          <Row label="Kolejka ze szczegółami" href="#/copies" />
          <Row label="Liczby i dwie kolumny" href="#/" />
          <Row label="Lista" href="#/devices" />
          <Row label="Czas i liczby" note="Każdy rodzaj czasu i liczby z jednostką" href="#/catalog/formats" />
          <Row label="Długie nazwy" note="Nazwy po 120 znaków, ucięte na końcu" href="#/catalog/long" />
          <Row label="Start z długą tabelą" note={`${f.count(46, { pl: { one: 'wiersz', few: 'wiersze', many: 'wierszy', other: 'wiersza' } })}, z czego 5 na Start`} href="#/catalog/start" />
          <Row label="Filtr ze 100 wartościami" href="#/catalog/orders" />
          <Row label="Lista w częściach" note="Serwer daje ją po 100 wierszy i nie mówi, ile ich jest" href="#/catalog/parts" />
          <Row label="Lista w częściach z liczbą od serwera" href="#/catalog/parts/total" />
          <Row label="Lista ucięta przez serwer" href="#/catalog/parts/cut" />
          <Row label="Tabela w częściach" href="#/catalog/parts/table" />
          <Row label="Formularz z długimi listami" href="#/catalog/order" />
          <Row label="Zamówienie z pozycjami" note="Wiersze, które się powtarzają" href="#/catalog/items" />
          <Row label="Formularz" href="#/devices/new" />
          <Row label="Dwie osoby: ustawienia" note="Ktoś zapisał to samo pole w międzyczasie" href="#/catalog/together" />
          <Row label="Dwie osoby: prawa kolumna" href="#/catalog/together/pane" />
          <Row label="Dwie osoby: formularz" href="#/catalog/together/form" />
          <Row label="Logowanie" href="#/sign-in" />
          <Row label="Logowanie z kodem" href="#/sign-in/code" />
          <Row label="Logowanie przez dostawcę" href="#/sign-in/provider?back=%23%2Fdevices%2Flaptop" />
          <Row label="Logowanie przez dostawcę: odmowa" href="#/sign-in/provider-refused" />
          <Row label="Logowanie przez dostawcę: brak odpowiedzi" href="#/sign-in/provider-silent" />
          <Row label="Strona, która się nie wczytała" href="#/catalog/failed" />
          <Row label="Wpis, którego nie ma" href="#/catalog/missing" />
          <Row label="Pierwsze uruchomienie" href="#/first" />
        </Rows>
      </Section>
      {/* Both belong to the frame of a panel, so they show there and not in a box. */}
      <Section title="Praca w tle i szukanie">
        <Rows>
          <Row label="Znak trwającej pracy" note="Obok dzwonka, dopóki coś trwa" href="#/devices/server" />
          <Row label="Szukanie w całym panelu" note="Lupa w rogu albo Ctrl K i ⌘ K, w makiecie SOC" href="soc.html" />
        </Rows>
      </Section>
      <Section title="Pola">
        {/* It never gets through, to show that what was typed stays. The name „Archiwum” is refused by the answer. */}
        <Form submit="Zapisz" cancelHref="#/catalog" changed={false} busy={sending === 'busy'} error={sending === 'failed' ? NO_ANSWER : undefined} onSubmit={() => { setSending('busy'); setTimeout(() => setSending('failed'), 1200) }}>
          <TextField label="Nazwa" hint="Widoczna na liście" value={text} onChange={setText} error={sending === 'failed' && text === 'Archiwum' ? 'Taka nazwa już jest.' : undefined} />
          <SelectField label="Widok" value={view} onChange={setView} options={[{ value: 'day', label: 'Dzień' }, { value: 'week', label: 'Tydzień' }]} />
          <DateField label="Termin" value={date} onChange={setDate} today={NOW} ready={[{ label: 'Jutro', date: at(1) }, { label: 'Bez terminu', date: undefined }]} empty="Bez terminu" />
          <TextField label="Opis" optional long value={long} onChange={setLong} />
          <CheckboxField label="Dni" values={days} onChange={setDays} options={[{ value: 'mon', label: 'pon.' }, { value: 'tue', label: 'wt.' }, { value: 'wed', label: 'śr.' }]} />
        </Form>
      </Section>
      <Section title="Pola z błędem">
        <TextField label="Adres" value="192.0.2" onChange={() => {}} error="Adres ma mieć cztery części, np. 192.0.2.14." />
        <TextField label="Uwagi do przywracania" long value={'Przywrócić tylko folder z fakturami.\nReszta ma zostać bez zmian.'} onChange={() => {}} error="Skróć uwagi do jednego zdania." />
        <DateField label="Przegląd kopii" value={at(-1)} onChange={() => {}} today={NOW} empty="Bez terminu" error="Ten dzień już minął." />
        <CheckboxField label="Foldery" values={[]} onChange={() => {}} options={[{ value: 'docs', label: 'Dokumenty' }, { value: 'photos', label: 'Zdjęcia' }]} error="Wybierz co najmniej jeden folder." />
      </Section>
      <Times />
      <Choices />
      <Numbers />
      {/* More than 15 options: the library gives the list a search. */}
      <Section title="Długie listy">
        <SelectField label="Klient" value={customer} onChange={setCustomer} options={CUSTOMERS} />
        <SelectField label="Płatnik" value={customer} onChange={setCustomer} options={CUSTOMERS} error="Ten klient ma niezapłaconą fakturę. Wybierz innego płatnika." />
        <CheckboxField label="Produkty" hint="Z oferty sklepu" values={products} onChange={setProducts} options={PRODUCTS} />
        <CheckboxField label="Gratisy" values={none} onChange={setNone} options={PRODUCTS} error={none.length ? undefined : 'Wybierz co najmniej jeden produkt.'} />
      </Section>
      <Section title="Komentarze">
        <Comments items={said} draft={draft} onDraft={setDraft} onAdd={(text) => setSaid([...said, { who: 'Anna Lis', when: NOW, text }])} />
      </Section>
      <Section title="Zajętość">
        <Meter label="Zdjęcia" value={40} max={100} text={f.percent(40)} limits={{ warn: 80, bad: 95 }} />
        <Meter label="Dokumenty" value={85} max={100} text={f.percent(85)} limits={{ warn: 80, bad: 95 }} />
        <Meter label="Filmy" value={97} max={100} text={f.percent(97)} limits={{ warn: 80, bad: 95 }} />
      </Section>
      <Section title="Wykres w czasie">
        <Chart kind="time" label="Zajęte miejsce, ostatnie 6 miesięcy" names={['Miesiąc', 'Zajęte']} format={gb} points={DISK} limit={{ label: 'Pojemność', value: 2000 }} />
      </Section>
      <Section title="Wykres porównania">
        <Chart kind="compare" label="Zajęte przez urządzenia" names={['Urządzenie', 'Zajęte']} format={gb} points={[{ label: 'Serwer zdjęć', value: 1130 }, { label: 'Komputer w biurze', value: 412 }, { label: 'Laptop Ani', value: 184 }]} />
      </Section>
      <Section title="Historia">
        <Timeline items={[{ text: 'Dysk podłączony', who: 'Jan Kos', when: at(0, 9, 10), tone: 'ok' }, { text: 'Test przerwany', who: 'Plan', when: at(-1, 3, 20), tone: 'bad' }, { text: 'Test rozpoczęty', who: 'Plan', when: at(-1, 3), tone: 'off' }]} />
      </Section>
      <Section title="Zmiana w prawej kolumnie">
        <Rows><Row label="Nazwa" value={name} /></Rows>
        <Button label="Zmień" onPress={() => setEditing(true)} />
        {editing && <Rename name={name} onSave={(n) => { setName(n); setEditing(false) }} onClose={() => setEditing(false)} />}
      </Section>
      <Readers />
      <Files />
      <Section title="Błąd wczytania">
        <Failed text="Nie udało się wczytać kopii" busy={tries} onRetry={() => { setTries(true); setTimeout(() => setTries(false), 1200) }} />
      </Section>
      <Section title="Tabela, która się nie wczytała">
        <DataTable label="Kopie z serwera" rows={undefined as string[] | undefined} rowKey={(r) => r} columns={ONE} empty={{ title: 'Nie ma jeszcze żadnej kopii' }}
          failed={{ text: 'Nie udało się wczytać listy kopii', busy: tries, onRetry: () => { setTries(true); setTimeout(() => setTries(false), 1200) } }} />
      </Section>
      <Section title="Wczytywanie">
        <DataTable label="Urządzenia" rows={undefined as string[] | undefined} rowKey={(r) => r} columns={[{ header: 'Nazwa', cell: (r) => r }, { header: 'Stan', cell: (r) => r }, { header: 'Rozmiar', cell: (r) => r, numeric: true }]} empty={{ title: 'Pusto' }} />
      </Section>
      <Section title="Komórki: wartość, stan i dwa linki">
        <DataTable label="Kopie z linkami" rows={COPIES.slice(0, 4)} {...copies} />
      </Section>
      <Section title="Długa tabela z sortowaniem">
        <DataTable label="Dziennik kopii" {...log} columns={LOG_COLUMNS} rowKey={(x) => String(x.id)} empty={{ title: 'Nie ma jeszcze żadnej kopii' }} />
      </Section>
      <Section title="Pusta tabela: jeszcze nic">
        <DataTable label="Kopie" rows={NONE} rowKey={(r) => r} columns={ONE}
          empty={{ title: 'Nie ma jeszcze żadnej kopii', text: 'Pierwsza powstanie dziś o 22:00.', action: { label: 'Zrób kopię teraz', onPress: () => setPicked('Zrób kopię teraz') } }} />
      </Section>
      <Section title="Pusta tabela: nic nie pasuje">
        <DataTable label="Kopie tabletu" rows={NONE} rowKey={(r) => r} columns={ONE} empty={{ title: 'Nie ma jeszcze żadnej kopii' }} onClearFilters={() => setPicked('Wyczyść filtry')} />
      </Section>
      <Section title="Pusta tabela: wszystko zrobione">
        <DataTable label="Zaległe kopie" rows={NONE} rowKey={(r) => r} columns={ONE} empty={{ done: true, title: 'Wszystko zrobione', text: 'Następny termin w czwartek.' }} />
      </Section>
      <Section title="Kolejka: szerokość kolumn">
        {/* `width` is where a column starts. The person changes it at its edge, and this browser remembers it. */}
        <DataGrid label="Kopie z szerokością kolumn" rows={COPIES.slice(0, 3)} rowKey={(c) => c.id} onSelect={(c) => setPicked(c.id)} empty="Nie ma jeszcze żadnej kopii"
          columns={[{ header: 'Numer', cell: (c) => c.id, fill: true }, { header: 'Urządzenie', cell: (c) => c.device, width: 200 }, { header: 'Kiedy', cell: (c) => c.at, width: 160 }]} />
      </Section>
      <Section title="Pusta kolejka: jeszcze nic">
        <DataGrid label="Zgłoszenia" rows={NONE} rowKey={(r) => r} columns={ONE} onSelect={() => {}}
          empty={{ title: 'Nie ma jeszcze żadnego zgłoszenia', action: { label: 'Dodaj zgłoszenie', onPress: () => setPicked('Dodaj zgłoszenie') } }} />
      </Section>
      <Section title="Pusta kolejka: nic nie pasuje">
        <DataGrid label="Zgłoszenia z filtrem" rows={NONE} rowKey={(r) => r} columns={ONE} onSelect={() => {}} empty="Nie ma jeszcze żadnego zgłoszenia" onClearFilters={() => setPicked('Wyczyść filtry')} />
      </Section>
      <Section title="Pusta kolejka: wszystko zrobione">
        <DataGrid label="Zgłoszenia do rozpatrzenia" rows={NONE} rowKey={(r) => r} columns={ONE} onSelect={() => {}} empty={{ done: true, title: 'Wszystkie zgłoszenia rozpatrzone' }} />
      </Section>
    </Page>
  )
}
