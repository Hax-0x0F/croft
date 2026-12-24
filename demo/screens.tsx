import { CalendarClock, ChartColumn, HardDrive, Laptop, Monitor, Pencil, Plus, RefreshCw, Server, Smartphone, Tablet } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import {
  Actions, Button, Chart, Checkbox, Code, ConfirmButton, DataTable, EditPane, Empty, Facts, Form, Message, Meter, MissingPage, NumberField, Page, Row, Rows, Section, Segmented, SelectField, Status, Switch, TextField, Timeline, useAddress, useFilter, useSorted,
  type CellState, type Failure, type TableColumns, type Theme,
} from '../src'
import { DISK, gb, isFresh, isLate, KEEP, keyOf, lastGood, nextCopy, planOf, REPEAT, STATES, stateOf, USED, type Change, type Copy, type Device, type Keep } from './backups'
import { OFFLINE } from './faults'
import type { BrandName } from './main'
import { at, changesIn, daysTo, f, HOURS, MONTHS, NOW, SINCE_DAYS, upper } from './shared'
import { download } from './uploads'

const ICONS: Record<string, ReactNode> = { laptop: <Laptop />, desktop: <Monitor />, server: <Server />, phone: <Smartphone />, tablet: <Tablet /> }
const iconOf = (d: Device) => ICONS[d.id] ?? <HardDrive />
/** What all screens of this demo read. */
export type Data = { devices: readonly Device[]; copies: readonly Copy[]; running: Readonly<Record<string, number>>; changes: readonly Change[]; offline: boolean; unread?: Failure }
const stateCell = (d: Device, { copies, running }: Pick<Data, 'copies' | 'running'>): CellState => { const s = stateOf(d, copies, running); return { tone: s.tone, text: s.label } }
const stateLabel = (d: Device, data: Pick<Data, 'copies' | 'running'>) => { const s = stateCell(d, data); return <Status tone={s.tone}>{s.text}</Status> }
const last = (d: Device, copies: readonly Copy[]) => lastGood(copies, d.id) ?? 'Nigdy'

/** A new panel: one sentence and one button. Each is the next step on the way to the first copy. */
function FirstRun({ devices, running, offline, onCopy }: Data & { onCopy: (device: string) => void }) {
  const device = devices[0]
  const busy = !!device && running[device.id] !== undefined
  return (
    <Page
      state={{ tone: false, title: !device ? 'Dodaj pierwsze urządzenie' : busy ? `Trwa pierwsza kopia: ${device.name}` : `Zrób pierwszą kopię: ${device.name}` }}
      action={!device
        ? { label: 'Dodaj urządzenie', icon: <Plus size={18} aria-hidden />, href: '#/devices/new' }
        : { label: busy ? 'Kopiowanie…' : 'Zrób kopię', icon: <RefreshCw size={18} aria-hidden />, busy, disabled: offline && OFFLINE, onPress: () => onCopy(device.id) }}
    >{null}</Page>
  )
}

export function Overview(data: Data & { onCopy: (device: string) => void }) {
  const { devices, copies } = data
  if (!copies.length) return <FirstRun {...data} />
  const active = devices.filter((d) => d.repeat !== 'off')
  const late = active.find((d) => isLate(d, copies))
  const used = devices.reduce((s, d) => s + d.size, 0)
  const next = active.map((d) => ({ d, at: nextCopy(d)! })).toSorted((a, b) => a.at.getTime() - b.at.getTime())[0]
  const good = copies.filter((c) => c.state !== 'failed')
  const week = Array.from({ length: 7 }, (_, i) => i - 6).map((n) => ({ label: f.weekday(at(n)), value: good.filter((c) => daysTo(c.at) === n).length }))
  const fresh = devices.filter((d) => isFresh(copies, d.id)).length
  const made = week.reduce((s, p) => s + p.value, 0)
  return (
    <Page
      state={late ? { tone: 'warn', title: `${late.name} nie ma świeżej kopii` } : { tone: 'ok', title: 'Kopie są aktualne' }}
      action={late && { label: 'Pokaż urządzenie', href: `#/devices/${late.id}` }}
      highlights={[
        { label: f.plural(made, { pl: { one: 'udana kopia', few: 'udane kopie', many: 'udanych kopii', other: 'udanej kopii' } }), value: f.number(made), href: '#/copies', chart: { kind: 'trend', caption: 'Ostatnie 7 dni', points: week } },
        { label: f.plural(fresh, { pl: { one: 'urządzenie ma świeżą kopię', few: 'urządzenia mają świeżą kopię', many: 'urządzeń ma świeżą kopię', other: 'urządzenia ma świeżą kopię' } }), value: `${f.number(fresh)} z ${f.number(devices.length)}`, href: '#/devices', chart: { kind: 'share', part: fresh, whole: devices.length } },
        { label: 'zajęte na dysku z kopiami', value: `${gb(used)} z ${gb(DISK)}`, href: '#/disk', chart: { kind: 'share', part: used, whole: DISK } },
      ]}
      aside={
        <>
          {next && <Section title="Następna kopia"><Rows><Row icon={<CalendarClock />} label={upper(f.when(next.at))} value={next.d.name} href={`#/devices/${next.d.id}`} /></Rows></Section>}
          <Section title="Dysk z kopiami"><Rows><Row icon={<ChartColumn />} label="Dysk w szafie" value={`${gb(DISK - used)} wolne`} href="#/disk" /></Rows></Section>
        </>
      }
    >
      <Section title="Urządzenia">
        <Rows>{devices.slice(0, 5).map((d) => <Row key={d.id} icon={iconOf(d)} label={d.name} value={stateLabel(d, data)} href={`#/devices/${d.id}`} />)}</Rows>
        {devices.length > 5 && <Button label={`Pokaż wszystkie (${f.number(devices.length)})`} href="#/devices" />}
      </Section>
    </Page>
  )
}

const STATE_OPTIONS = [{ value: 'ok', label: 'Aktualna' }, { value: 'warn', label: 'Zaległa' }, { value: 'off', label: 'Wyłączona' }, { value: 'busy', label: 'Kopiowanie' }] as const

/** A list that is the whole page: its search, filters and order stand in one row above the table and in the address. */
export function Devices(data: Data) {
  const [text, setText] = useAddress('szukaj', '')
  const state = useFilter({ label: 'Stan', all: 'Każdy stan', options: STATE_OPTIONS, address: 'stan' })
  const plan = useFilter({ label: 'Plan', all: 'Każdy plan', options: REPEAT, address: 'plan' })
  const columns: TableColumns<Device> = [
    { header: 'Nazwa', cell: (d) => d.name, sort: (d) => d.name },
    { header: 'Stan', cell: (d) => stateCell(d, data), sort: (d) => stateCell(d, data).text },
    { header: 'Plan', cell: planOf },
    { header: 'Ostatnia kopia', cell: (d) => last(d, data.copies), sort: (d) => lastGood(data.copies, d.id) ?? new Date(0) },
    { header: 'Rozmiar', cell: (d) => (d.size ? gb(d.size) : ''), numeric: true, sort: (d) => d.size },
  ]
  const needle = text.trim().toLocaleLowerCase('pl')
  const list = useSorted(data.devices.filter((d) => state.has(stateOf(d, data.copies, data.running).tone as (typeof STATE_OPTIONS)[number]['value']) && plan.has(d.repeat) && d.name.toLocaleLowerCase('pl').includes(needle)), columns, { by: 'Nazwa' }, { address: 'sort' })
  const make = (what: 'shown' | 'all') => {
    const lines = [['Urządzenie', 'Adres', 'Plan', 'Rozmiar (GB)'], ...(what === 'shown' ? list.rows : data.devices).map((d) => [d.name, d.address, planOf(d), String(d.size)])]
    // With a mark of its encoding, so that a sheet reads the Polish letters.
    download('urzadzenia.csv', `\ufeff${lines.map((line) => line.map((cell) => `"${cell.replaceAll('"', '""')}"`).join(';')).join('\r\n')}`, 'text/csv;charset=utf-8')
  }
  return (
    <Page title="Urządzenia" action={{ label: 'Dodaj urządzenie', icon: <Plus size={18} aria-hidden />, href: '#/devices/new' }}>
      <DataTable
        label="Urządzenia" {...list} rowKey={(d) => d.id} rowHref={(d) => `#/devices/${d.id}`}
        rowIcon={iconOf} empty={{ title: 'Nie ma jeszcze żadnego urządzenia' }} columns={columns}
        search={{ label: 'Szukaj urządzenia', value: text, onChange: setText }} filters={[state, plan]}
        download={{ shown: list.rows.length, all: data.devices.length, onDownload: make }}
      />
    </Page>
  )
}

const BACK = { href: '#/devices', label: 'Urządzenia' }
export const NoDevice = () => <MissingPage text="Nie ma takiego urządzenia" list={{ href: BACK.href, label: 'Pokaż urządzenia' }} />

const KEEPS = (k: Keep) => KEEP.find((x) => x.value === k)!.label
/** The same fields on the page of a new device and in the column that changes one. */
function PlanFields({ draft, set }: { draft: Device; set: (change: Partial<Device>) => void }) {
  const next = nextCopy(draft)
  return (
    <>
      <SelectField label="Rób kopię" value={draft.repeat} onChange={(repeat) => set({ repeat })} options={REPEAT} />
      {draft.repeat !== 'off' && <SelectField label="Godzina" hint={next && `Następna kopia: ${f.when(next)}`} value={draft.hour} onChange={(hour) => set({ hour })} options={HOURS} />}
      <SelectField label="Przechowuj kopie" value={draft.keep} onChange={(keep) => set({ keep })} options={KEEP} />
      <Checkbox label="Szyfruj kopie" note="Bez hasła nikt ich nie odczyta, Ty również." checked={draft.encrypt} onChange={(encrypt) => set({ encrypt })} />
    </>
  )
}
function NameFields({ draft, set }: { draft: Device; set: (change: Partial<Device>) => void }) {
  return (
    <>
      <TextField label="Nazwa" value={draft.name} onChange={(name) => set({ name })} error={draft.name ? undefined : 'Wpisz nazwę urządzenia.'} />
      <TextField label="Adres" hint="Adres IP lub nazwa w sieci" value={draft.address} onChange={(address) => set({ address })} error={draft.address ? undefined : 'Wpisz adres urządzenia.'} />
    </>
  )
}
function DeviceEdit({ device, what, onSave, onClose }: { device: Device; what: 'plan' | 'name'; onSave: (d: Device) => void; onClose: () => void }) {
  const [draft, setDraft] = useState(device)
  const set = (change: Partial<Device>) => setDraft((d) => ({ ...d, ...change }))
  const changed = changesIn(draft, device) > 0
  const save = () => { if (!draft.name || !draft.address) return; if (changed) onSave(draft); onClose() }
  return (
    <EditPane title={what === 'plan' ? 'Zmień plan' : 'Zmień urządzenie'} changed={changed} onSave={save} onClose={onClose}>
      {what === 'plan' ? <PlanFields draft={draft} set={set} /> : <NameFields draft={draft} set={set} />}
    </EditPane>
  )
}

/** A pretend test of the connection. The computer in the office does not answer. A new test takes the old answer away,
 *  so that an old "works" never stands beside a running test. A change of the address takes it away too. */
function useTest(device: Device) {
  const [answer, setAnswer] = useState<{ address: string; tone: 'ok' | 'bad'; text: string }>()
  const [busy, setBusy] = useState(false)
  const waiting = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(waiting.current), [])
  const run = () => {
    setBusy(true)
    setAnswer(undefined)
    waiting.current = setTimeout(() => {
      setBusy(false)
      setAnswer(device.id === 'desktop'
        ? { address: device.address, tone: 'bad', text: 'Urządzenie nie odpowiada pod tym adresem. Sprawdź, czy jest włączone.' }
        : { address: device.address, tone: 'ok', text: 'Połączenie działa.' })
    }, 900)
  }
  return { busy, run, answer: answer?.address === device.address ? answer : undefined }
}

export function DevicePage({ device, onChange, onCopy, onRemove, ...data }: Data & { device: Device; onChange: (d: Device, text: string) => void; onCopy: () => void; onRemove: () => void }) {
  const { copies, running, changes, offline, unread } = data
  const [editing, setEditing] = useState<'plan' | 'name'>()
  const test = useTest(device)
  const share = running[device.id]
  const own = copies.filter((c) => c.device === device.id)
  const good = lastGood(copies, device.id)
  const late = isLate(device, copies)
  const next = nextCopy(device)
  const edit = (what: 'plan' | 'name') => <Button label="Zmień" icon={<Pencil size={16} aria-hidden />} disabled={offline && OFFLINE} onPress={() => setEditing(what)} />
  return (
    <Page title={device.name} back={BACK} action={{ label: share === undefined ? 'Zrób kopię' : 'Kopiowanie…', icon: <RefreshCw size={18} aria-hidden />, onPress: onCopy, busy: share !== undefined, disabled: offline && OFFLINE }}
      status={late ? { tone: 'warn', text: good ? `Brak świeżej kopii od ${f.count(-daysTo(good), SINCE_DAYS)}` : 'Nie ma jeszcze żadnej kopii' } : undefined}
      aside={
        <>
          <Section title="Plan">
            <Facts items={[['Kopia', planOf(device)], ['Następna', next ?? 'Brak'], ['Przechowuj', KEEPS(device.keep)], ['Szyfrowanie', device.encrypt ? 'Tak' : 'Nie']]} />
            {edit('plan')}
          </Section>
          <Section title="Połączenie">
            <Facts items={[['Adres', <Code key="a" copy="adres">{device.address}</Code>], ['Ostatni kontakt', device.repeat === 'off' ? 'Nigdy' : !good ? 'Jeszcze nie było' : late ? at(-8, 21, 48) : new Date(NOW.getTime() - 20_000)]]} />
            {test.answer && <Message tone={test.answer.tone}>{test.answer.text}</Message>}
            <Actions>
              <Button label="Sprawdź połączenie" busy={test.busy} disabled={offline && OFFLINE} onPress={test.run} />
              {edit('name')}
            </Actions>
          </Section>
          <Section title="Klucz urządzenia">
            <Facts items={[['Klucz', <Code key="k" copy="klucz urządzenia" secret>{keyOf(device)}</Code>]]} />
            <ConfirmButton
              label="Wymień klucz" danger disabled={offline && OFFLINE} title={`Wymienić klucz urządzenia „${device.name}”?`} detail="Dotychczasowy klucz przestanie działać od razu. Kopie nie powstaną, dopóki urządzenie nie dostanie nowego."
              confirm="Wymień klucz" onConfirm={() => onChange({ ...device, key: (device.key ?? 1) + 1 }, 'Wymieniony klucz urządzenia')}
            />
          </Section>
          <Section title="Zmiany"><Timeline items={changes.filter((c) => c.device === device.id).map((c) => ({ text: c.text, who: c.who, when: c.at, tone: 'off' }))} /></Section>
          <Section title="Usuwanie">
            <ConfirmButton
              label="Usuń urządzenie" danger disabled={offline && OFFLINE} title={`Usunąć „${device.name}”?`} detail="Znikną też wszystkie jego kopie. Tego nie da się cofnąć."
              confirm="Usuń z kopiami" typeToConfirm={{ label: `Wpisz: ${device.name}`, text: device.name }} onConfirm={onRemove}
            />
          </Section>
        </>
      }
    >
      {share !== undefined && <Section title="Trwa kopia"><Meter label="Skopiowane" value={share} max={100} text={f.percent(Math.floor(share))} limits={false} /></Section>}
      <Section title="Ostatnie kopie">
        <DataTable
          label="Ostatnie kopie" failed={unread} rows={own.slice(0, 6)} rowKey={(c) => c.id} rowHref={(c) => `#/copies/${c.id}`}
          empty={{ title: 'Nie ma jeszcze żadnej kopii', text: next && `Pierwsza powstanie ${f.when(next)}.` }}
          columns={[
            { header: 'Kiedy', cell: (c) => c.at }, { header: 'Stan', cell: (c) => ({ tone: STATES[c.state].tone, text: STATES[c.state].label }) },
            { header: 'Rozmiar', cell: (c) => (c.size ? gb(c.size) : ''), numeric: true },
          ]}
        />
        {!unread && own.length > 6 && <Button label={`Pokaż wszystkie (${f.number(own.length)})`} href={`#/copies/${device.id}`} />}
      </Section>
      {editing && <DeviceEdit key={editing} device={device} what={editing} onSave={(d) => onChange(d, editing === 'plan' ? `Plan: ${planOf(d).toLowerCase()}, ${KEEPS(d.keep).toLowerCase()}` : `Nazwa i adres: ${d.name}, ${d.address}`)} onClose={() => setEditing(undefined)} />}
    </Page>
  )
}

const FRESH: Device = { id: '', name: '', address: '', size: 0, repeat: 'daily', hour: '22', keep: '90', encrypt: true }
export function DeviceForm({ onSave }: { onSave: (d: Device) => void }) {
  const [draft, setDraft] = useState(FRESH)
  const [busy, setBusy] = useState(false)
  const set = (change: Partial<Device>) => setDraft((d) => ({ ...d, ...change }))
  // As if the device had to answer first.
  const answer = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(answer.current), [])
  return (
    <Page title="Nowe urządzenie" back={BACK}>
      <Form submit="Dodaj urządzenie" cancelHref={BACK.href} changed={changesIn(draft, FRESH) > 0} busy={busy} onSubmit={() => { if (!draft.name || !draft.address) return; setBusy(true); answer.current = setTimeout(() => onSave(draft), 600) }}>
        <NameFields draft={draft} set={set} />
        <PlanFields draft={draft} set={set} />
      </Form>
    </Page>
  )
}

export function Disk({ devices, copies }: Data) {
  const used = devices.reduce((s, d) => s + d.size, 0)
  const bySize = devices.filter((d) => d.size).toSorted((a, b) => b.size - a.size)
  if (!copies.length) return <Page title="Dysk w szafie"><Empty title="Nie ma jeszcze żadnej kopii" /></Page>
  return (
    <Page
      title="Dysk w szafie"
      highlights={[
        { label: 'zajęte', value: `${gb(used)} z ${gb(DISK)}`, chart: { kind: 'share', part: used, whole: DISK } },
        { label: 'przybywa średnio co miesiąc', value: gb((USED[11].value - USED[0].value) / 11) },
        { label: 'zostało przy tym tempie', value: f.count(20, MONTHS) },
      ]}
      aside={
        <>
          <Section title="Urządzenia">
            <Chart kind="compare" label="Zajęte przez urządzenia" names={['Urządzenie', 'Zajęte']} format={gb} points={bySize.map((d) => ({ label: d.name, value: d.size }))} />
          </Section>
          <Section title="Dysk" icon={<HardDrive />}>
            <Facts items={[['Stan', 'Sprawny'], ['Ostatni test', at(-2, 3)], ['Następny test', { at: at(5), day: true }], ['Połączenie', 'USB']]} />
          </Section>
        </>
      }
    >
      <Section title="Ostatnie 12 miesięcy">
        <Chart kind="time" label="Zajęte miejsce, ostatnie 12 miesięcy" names={['Miesiąc', 'Zajęte']} format={gb} points={USED} limit={{ label: 'Pojemność', value: DISK }} />
      </Section>
    </Page>
  )
}

export type Settled = { theme: Theme; brand: BrandName; power: boolean; keep: number | undefined; mail: boolean; full: boolean }
/** Nothing here is in force before "Zapisz". Only the look shows at once, so that a person can judge it. */
export function Settings({ saved, onSave, onLook }: { saved: Settled; onSave: (s: Settled) => void; onLook: (s: Settled) => void }) {
  const [draft, setDraft] = useState(saved)
  const [busy, setBusy] = useState(false)
  const set = (change: Partial<Settled>) => { const next = { ...draft, ...change }; setDraft(next); onLook(next) }
  // Leaving without saving takes the look back too.
  const last = useRef({ saved, onLook })
  useEffect(() => { last.current = { saved, onLook } })
  useEffect(() => () => last.current.onLook(last.current.saved), [])
  const save = () => { if (draft.keep === undefined) return; setBusy(true); setTimeout(() => { onSave(draft); setBusy(false) }, 600) }
  return (
    <Page title="Ustawienia" save={{ changes: changesIn(draft, saved), busy, onSave: save, onDiscard: () => set(saved) }}>
      <Section title="Kopie">
        <Rows>
          <Row label="Tylko przy ładowaniu" tip="Laptop na baterii poczeka z kopią, aż podłączysz zasilanie." control={<Switch label="Tylko przy ładowaniu" checked={draft.power} onChange={(power) => set({ power })} />} />
          <Row label="Nowe urządzenia przechowują kopie" control={<NumberField label="Nowe urządzenia przechowują kopie" unit="dni" min={1} max={3650} whole value={draft.keep} onChange={(keep) => set({ keep })} error={draft.keep === undefined ? 'Wpisz, przez ile dni.' : undefined} />} />
        </Rows>
      </Section>
      <Section title="Powiadomienia">
        <Rows>
          <Row label="E-mail o zaległej kopii" note="Po 3 dniach bez kopii" control={<Switch label="E-mail o zaległej kopii" checked={draft.mail} onChange={(mail) => set({ mail })} />} />
          <Row label="E-mail o pełnym dysku" note={`Gdy zostanie mniej niż ${f.percent(10)}`} control={<Switch label="E-mail o pełnym dysku" checked={draft.full} onChange={(full) => set({ full })} />} />
        </Rows>
      </Section>
      <Section title="Wygląd">
        <Rows>
          <Row label="Motyw" control={<Segmented label="Motyw" value={draft.theme} onChange={(theme) => set({ theme })} options={[{ value: 'system', label: 'System' }, { value: 'light', label: 'Jasny' }, { value: 'dark', label: 'Ciemny' }]} />} />
          <Row label="Marka" control={<Segmented label="Marka" value={draft.brand} onChange={(brand) => set({ brand })} options={[{ value: 'marine', label: 'Morska' }, { value: 'plum', label: 'Śliwka' }, { value: 'brick', label: 'Cegła' }]} />} />
        </Rows>
      </Section>
    </Page>
  )
}
