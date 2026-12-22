import { CalendarClock, ChartColumn, HardDrive, Laptop, Monitor, Pencil, Plus, RefreshCw, Server, Smartphone, Tablet } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import {
  Button, Chart, Checkbox, Code, ConfirmButton, DataTable, Facts, Form, Meter, Page, Row, Rows, Section, Segmented, Select, SelectField, Status, Switch, TextField,
  type Theme,
} from '../src'
import { DISK, gb, isFresh, isLate, KEEP, lastGood, nextCopy, planOf, REPEAT, STATES, stateOf, USED, type Copy, type Device, type Keep } from './backups'
import type { BrandName } from './main'
import { at, day, daysTo, HOURS, plural, upper, weekday, when } from './shared'

const ICONS: Record<string, ReactNode> = { laptop: <Laptop />, desktop: <Monitor />, server: <Server />, phone: <Smartphone />, tablet: <Tablet /> }
const iconOf = (d: Device) => ICONS[d.id] ?? <HardDrive />
/** What all screens of this demo read. */
export type Data = { devices: readonly Device[]; copies: readonly Copy[]; running: Readonly<Record<string, number>> }
const stateLabel = (d: Device, { copies, running }: Data) => { const s = stateOf(d, copies, running); return <Status tone={s.tone}>{s.label}</Status> }
const last = (d: Device, copies: readonly Copy[]) => { const x = lastGood(copies, d.id); return x ? upper(when(x)) : 'Nigdy' }

export function Overview(data: Data) {
  const { devices, copies } = data
  const active = devices.filter((d) => d.repeat !== 'off')
  const late = active.find((d) => isLate(d, copies))
  const used = devices.reduce((s, d) => s + d.size, 0)
  const next = active.map((d) => ({ d, at: nextCopy(d)! })).toSorted((a, b) => a.at.getTime() - b.at.getTime())[0]
  const good = copies.filter((c) => c.state !== 'failed')
  const week = Array.from({ length: 7 }, (_, i) => i - 7).map((n) => ({ label: weekday(at(n)), value: good.filter((c) => daysTo(c.at) === n).length }))
  const fresh = devices.filter((d) => isFresh(copies, d.id)).length
  return (
    <Page
      state={late ? { tone: 'warn', title: `${late.name} nie ma świeżej kopii` } : { tone: 'ok', title: 'Kopie są aktualne' }}
      action={late && { label: 'Pokaż urządzenie', href: `#/devices/${late.id}` }}
      highlights={[
        { label: 'udanych kopii', value: String(week.reduce((s, p) => s + p.value, 0)), href: '#/copies', chart: { kind: 'trend', caption: 'Ostatnie 7 dni', points: week } },
        { label: plural(fresh, 'urządzenie ma świeżą kopię', 'urządzenia mają świeżą kopię', 'urządzeń ma świeżą kopię'), value: `${fresh} z ${devices.length}`, href: '#/devices', chart: { kind: 'share', part: fresh, whole: devices.length } },
        { label: 'zajęte na dysku z kopiami', value: `${gb(used).replace(' TB', '')} z ${gb(DISK)}`, href: '#/disk', chart: { kind: 'share', part: used, whole: DISK } },
      ]}
      aside={
        <>
          {next && <Section title="Następna kopia"><Rows><Row icon={<CalendarClock />} label={upper(when(next.at))} value={next.d.name} href={`#/devices/${next.d.id}`} /></Rows></Section>}
          <Section title="Dysk z kopiami"><Rows><Row icon={<ChartColumn />} label="Dysk w szafie" value={`${gb(DISK - used)} wolne`} href="#/disk" /></Rows></Section>
        </>
      }
    >
      <Section title="Urządzenia">
        <Rows>{devices.map((d) => <Row key={d.id} icon={iconOf(d)} label={d.name} value={stateLabel(d, data)} href={`#/devices/${d.id}`} />)}</Rows>
      </Section>
    </Page>
  )
}

export function Devices(data: Data) {
  return (
    <Page title="Urządzenia" action={{ label: 'Dodaj urządzenie', icon: <Plus size={18} aria-hidden />, href: '#/devices/new' }}>
      <DataTable
        label="Urządzenia" rows={data.devices} rowKey={(d) => d.id} rowHref={(d) => `#/devices/${d.id}`}
        rowIcon={iconOf} empty={{ title: 'Nie ma jeszcze żadnego urządzenia' }}
        columns={[
          { header: 'Nazwa', cell: (d) => d.name },
          { header: 'Stan', cell: (d) => stateLabel(d, data) },
          { header: 'Plan', cell: planOf },
          { header: 'Ostatnia kopia', cell: (d) => last(d, data.copies) },
          { header: 'Rozmiar', cell: (d) => (d.size ? gb(d.size) : '–'), numeric: true },
        ]}
      />
    </Page>
  )
}

const BACK = { href: '#/devices', label: 'Urządzenia' }
export const NoDevice = () => <Page title="Nie ma takiego urządzenia" back={BACK}>{null}</Page>

export function DevicePage({ device, onCopy, onRemove, ...data }: Data & { device: Device; onCopy: () => void; onRemove: () => void }) {
  const { copies, running } = data
  const share = running[device.id]
  const own = copies.filter((c) => c.device === device.id)
  const good = lastGood(copies, device.id)
  const late = isLate(device, copies)
  const next = nextCopy(device)
  return (
    <Page title={device.name} back={BACK} action={{ label: share === undefined ? 'Zrób kopię' : 'Kopiowanie…', icon: <RefreshCw size={18} aria-hidden />, onPress: onCopy, busy: share !== undefined }}
      status={late ? { tone: 'warn', text: good ? `Brak świeżej kopii od ${-daysTo(good)} dni` : 'Nie ma jeszcze żadnej kopii' } : undefined}
      aside={
        <>
          <Section title="Plan">
            <Facts items={[['Kopia', planOf(device)], ['Następna', next ? upper(when(next)) : 'Brak'], ['Przechowuj', KEEP.find((k) => k.value === device.keep)!.label], ['Szyfrowanie', device.encrypt ? 'Tak' : 'Nie']]} />
            <Button label="Zmień" icon={<Pencil size={16} aria-hidden />} href={`#/devices/${device.id}/edit`} />
          </Section>
          <Section title="Połączenie"><Facts items={[['Adres', <Code key="a">{device.address}</Code>], ['Ostatni kontakt', device.repeat === 'off' ? 'Nigdy' : late ? '14.12, 21:48' : 'Przed chwilą']]} /></Section>
          <Section title="Usuwanie">
            <ConfirmButton
              label="Usuń urządzenie" danger title={`Usunąć „${device.name}”?`} detail="Znikną też wszystkie jego kopie. Tego nie da się cofnąć."
              confirm="Usuń z kopiami" typeToConfirm={{ label: `Wpisz: ${device.name}`, text: device.name }} onConfirm={onRemove}
            />
          </Section>
        </>
      }
    >
      {share !== undefined && <Section title="Trwa kopia"><Meter label="Skopiowane" value={share} max={100} text={`${Math.floor(share)} %`} limits={false} /></Section>}
      <Section title="Ostatnie kopie">
        <DataTable
          label="Ostatnie kopie" rows={own.slice(0, 6)} rowKey={(c) => c.id} rowHref={(c) => `#/copies/${c.id}`}
          empty={{ title: 'Nie ma jeszcze żadnej kopii', text: next && `Pierwsza powstanie ${when(next)}.` }}
          columns={[
            { header: 'Kiedy', cell: (c) => upper(when(c.at)) }, { header: 'Stan', cell: (c) => <Status tone={STATES[c.state].tone}>{STATES[c.state].label}</Status> },
            { header: 'Rozmiar', cell: (c) => (c.size ? gb(c.size) : '–'), numeric: true },
          ]}
        />
        {own.length > 6 && <Button label={`Pokaż wszystkie (${own.length})`} href={`#/copies/${device.id}`} />}
      </Section>
    </Page>
  )
}

const FRESH: Device = { id: '', name: '', address: '', size: 0, repeat: 'daily', hour: '22', keep: '90', encrypt: true }
export function DeviceForm({ device, onSave }: { device?: Device; onSave: (d: Device) => void }) {
  const [draft, setDraft] = useState(device ?? FRESH)
  const [sent, setSent] = useState(false)
  const set = (change: Partial<Device>) => setDraft((d) => ({ ...d, ...change }))
  const next = nextCopy(draft)
  const back = device ? { href: `#/devices/${device.id}`, label: device.name } : BACK
  return (
    <Page title={device ? 'Zmień urządzenie' : 'Nowe urządzenie'} back={back}>
      <Form submit={device ? 'Zapisz' : 'Dodaj urządzenie'} cancelHref={back.href} onSubmit={() => { setSent(true); if (draft.name && draft.address) onSave(draft) }}>
        <TextField label="Nazwa" value={draft.name} onChange={(name) => set({ name })} error={sent && !draft.name ? 'Wpisz nazwę urządzenia.' : undefined} />
        <TextField label="Adres" hint="Adres IP lub nazwa w sieci" value={draft.address} onChange={(address) => set({ address })} error={sent && !draft.address ? 'Wpisz adres urządzenia.' : undefined} />
        <SelectField label="Rób kopię" value={draft.repeat} onChange={(repeat) => set({ repeat })} options={REPEAT} />
        {draft.repeat !== 'off' && <SelectField label="Godzina" hint={next && `Następna kopia: ${when(next)}`} value={draft.hour} onChange={(hour) => set({ hour })} options={HOURS} />}
        <SelectField label="Przechowuj kopie" value={draft.keep} onChange={(keep) => set({ keep })} options={KEEP} />
        <Checkbox label="Szyfruj kopie" note="Bez hasła nikt ich nie odczyta, Ty również." checked={draft.encrypt} onChange={(encrypt) => set({ encrypt })} />
      </Form>
    </Page>
  )
}

export function Disk({ devices }: Data) {
  const used = devices.reduce((s, d) => s + d.size, 0)
  const bySize = devices.filter((d) => d.size).toSorted((a, b) => b.size - a.size)
  return (
    <Page
      title="Dysk w szafie"
      highlights={[
        { label: 'zajęte', value: `${gb(used).replace(' TB', '')} z ${gb(DISK)}`, chart: { kind: 'share', part: used, whole: DISK } },
        { label: 'przybywa średnio co miesiąc', value: gb((USED[11].value - USED[0].value) / 11) },
        { label: 'zostało przy tym tempie', value: '20 miesięcy' },
      ]}
      aside={
        <>
          <Section title="Urządzenia">
            <Chart kind="compare" label="Zajęte przez urządzenia" names={['Urządzenie', 'Zajęte']} format={gb} points={bySize.map((d) => ({ label: d.name, value: d.size }))} />
          </Section>
          <Section title="Dysk" icon={<HardDrive />}>
            <Facts items={[['Stan', 'Sprawny'], ['Ostatni test', upper(when(at(-2, 3)))], ['Następny test', upper(day(at(5)))], ['Połączenie', 'USB']]} />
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

export function Settings({ theme, setTheme, brand, setBrand }: { theme: Theme; setTheme: (t: Theme) => void; brand: BrandName; setBrand: (b: BrandName) => void }) {
  const [mail, setMail] = useState(true)
  const [power, setPower] = useState(false)
  const [full, setFull] = useState(true)
  const [keep, setKeep] = useState<Keep>('90')
  return (
    <Page title="Ustawienia">
      <Section title="Kopie">
        <Rows>
          <Row label="Tylko przy ładowaniu" control={<Switch label="Tylko przy ładowaniu" checked={power} onChange={setPower} />} />
          <Row label="Nowe urządzenia przechowują kopie" control={<Select label="Nowe urządzenia przechowują kopie" value={keep} onChange={setKeep} options={KEEP} />} />
        </Rows>
      </Section>
      <Section title="Powiadomienia">
        <Rows>
          <Row label="E-mail o zaległej kopii" note="Po 3 dniach bez kopii" control={<Switch label="E-mail o zaległej kopii" checked={mail} onChange={setMail} />} />
          <Row label="E-mail o pełnym dysku" note="Gdy zostanie mniej niż 10 %" control={<Switch label="E-mail o pełnym dysku" checked={full} onChange={setFull} />} />
        </Rows>
      </Section>
      <Section title="Wygląd">
        <Rows>
          <Row label="Motyw" control={<Segmented label="Motyw" value={theme} onChange={setTheme} options={[{ value: 'system', label: 'System' }, { value: 'light', label: 'Jasny' }, { value: 'dark', label: 'Ciemny' }]} />} />
          <Row label="Marka" control={<Segmented label="Marka" value={brand} onChange={setBrand} options={[{ value: 'marine', label: 'Morska' }, { value: 'plum', label: 'Śliwka' }, { value: 'brick', label: 'Cegła' }]} />} />
        </Rows>
      </Section>
    </Page>
  )
}
