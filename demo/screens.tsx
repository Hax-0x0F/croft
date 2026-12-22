import { CalendarClock, HardDrive, Laptop, Monitor, Plus, RefreshCw, Server, Tablet } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import {
  Checkbox, Code, ConfirmButton, DataTable, Facts, Form, Page, Row, Rows, Section, Segmented, Select, SelectField, Status, Switch, TextField,
  type Theme, type Tone,
} from '../src'
import type { BrandName } from './main'

type Item = { id: string; name: string; last: string; size: string; tone: Tone; state: string; address: string }
const DEVICES: Item[] = [
  { id: 'laptop', name: 'Laptop Ani', last: 'dziś, 08:12', size: '184 GB', tone: 'ok', state: 'Aktualna', address: '192.0.2.14' },
  { id: 'desktop', name: 'Komputer w biurze', last: '9 dni temu', size: '412 GB', tone: 'warn', state: 'Zaległa', address: '192.0.2.20' },
  { id: 'server', name: 'Serwer zdjęć', last: 'trwa', size: '1,2 TB', tone: 'busy', state: 'Kopiowanie', address: '192.0.2.31' },
  { id: 'tablet', name: 'Tablet', last: 'nigdy', size: '–', tone: 'off', state: 'Wyłączona', address: '192.0.2.45' },
]

const ICONS: Record<string, ReactNode> = { laptop: <Laptop />, desktop: <Monitor />, server: <Server />, tablet: <Tablet /> }

const MADE = [['śr.', 2], ['czw.', 3], ['pt.', 3], ['sob.', 1], ['niedz.', 2], ['pon.', 3], ['wt.', 3]].map(([label, value]) => ({ label: String(label), value: Number(value) }))

export function Overview() {
  return (
    <Page
      state={{ tone: 'warn', title: 'Komputer w biurze nie ma świeżej kopii' }}
      action={{ label: 'Pokaż komputer', href: '#/devices/desktop' }}
      highlights={[
        { label: 'kopie w tym tygodniu', value: '17', chart: { kind: 'trend', caption: 'Ostatnie 7 dni', points: MADE } },
        { label: 'urządzenia mają świeżą kopię', value: '2 z 4', chart: { kind: 'share', part: 2, whole: 4 } },
        { label: 'zajęte na dysku z kopiami', value: '1,8 z 4 TB', chart: { kind: 'share', part: 1.8, whole: 4 } },
      ]}
      aside={
        <>
          <Section title="Następna kopia">
            <Rows><Row icon={<CalendarClock />} label="Dziś, 22:00" value="3 urządzenia" /></Rows>
          </Section>
          <Section title="Dysk z kopiami" icon={<HardDrive />}>
            <Facts items={[['Nazwa', 'Dysk w szafie'], ['Wolne', '2,2 TB'], ['Ostatni test', 'wczoraj, 03:00']]} />
          </Section>
        </>
      }
    >
      <Section title="Urządzenia">
        <Rows>{DEVICES.map((d) => <Row key={d.id} icon={ICONS[d.id]} label={d.name} value={<Status tone={d.tone}>{d.state}</Status>} href={`#/devices/${d.id}`} />)}</Rows>
      </Section>
    </Page>
  )
}

export function Devices() {
  return (
    <Page title="Urządzenia" action={{ label: 'Dodaj urządzenie', icon: <Plus size={18} aria-hidden />, href: '#/devices/new' }}>
      <DataTable
        label="Urządzenia" rows={DEVICES} rowKey={(d) => d.id} rowHref={(d) => `#/devices/${d.id}`}
        rowIcon={(d) => ICONS[d.id]} empty={{ title: 'Nie ma jeszcze żadnego urządzenia' }}
        columns={[
          { header: 'Nazwa', cell: (d) => d.name },
          { header: 'Stan', cell: (d) => <Status tone={d.tone}>{d.state}</Status> },
          { header: 'Ostatnia kopia', cell: (d) => d.last },
          { header: 'Rozmiar', cell: (d) => d.size, numeric: true },
        ]}
      />
    </Page>
  )
}

export function Device({ id }: { id: string }) {
  const [on, setOn] = useState(true)
  const device = DEVICES.find((d) => d.id === id)
  const back = { href: '#/devices', label: 'Urządzenia' }
  if (!device) return <Page title="Nie ma takiego urządzenia" back={back}>{null}</Page>
  return (
    <Page title={device.name} back={back} action={{ label: 'Zrób kopię', icon: <RefreshCw size={18} aria-hidden />, onPress: () => {}, disabled: device.tone === 'busy' }}
      aside={
        <>
          <Section title="Połączenie"><Facts items={[['Adres', <Code key="a">{device.address}</Code>], ['Ostatni kontakt', device.tone === 'off' ? 'nigdy' : 'przed chwilą']]} /></Section>
          <Section title="Usuwanie">
            <ConfirmButton
              label="Usuń urządzenie" danger title={`Usunąć „${device.name}”?`} detail="Znikną też wszystkie jego kopie. Tego nie da się cofnąć."
              confirm="Usuń z kopiami" typeToConfirm={{ label: `Wpisz: ${device.name}`, text: device.name }}
              onConfirm={() => { location.hash = '#/devices' }}
            />
          </Section>
        </>
      }
    >
      <Section title="Kopia">
        <Rows>
          <Row label="Stan" value={<Status tone={device.tone}>{device.state}</Status>} />
          <Row label="Ostatnia" value={device.last} />
          <Row label="Rozmiar" value={device.size} />
          <Row label="Codziennie o 22:00" control={<Switch label="Codziennie o 22:00" checked={on} onChange={setOn} />} />
        </Rows>
      </Section>
    </Page>
  )
}

export function NewDevice() {
  const [name, setName] = useState('')
  const [address, setAddress] = useState('')
  const [keep, setKeep] = useState<'30' | '90' | '365'>('90')
  const [encrypt, setEncrypt] = useState(true)
  const [sent, setSent] = useState(false)
  return (
    <Page title="Nowe urządzenie" back={{ href: '#/devices', label: 'Urządzenia' }}>
      <Form submit="Dodaj urządzenie" cancelHref="#/devices" onSubmit={() => { setSent(true); if (name && address) location.hash = '#/devices' }}>
        <TextField label="Nazwa" value={name} onChange={setName} error={sent && !name ? 'Wpisz nazwę urządzenia.' : undefined} />
        <TextField label="Adres" hint="Adres IP lub nazwa w sieci" value={address} onChange={setAddress} error={sent && !address ? 'Wpisz adres urządzenia.' : undefined} />
        <SelectField label="Przechowuj kopie" value={keep} onChange={setKeep} options={[{ value: '30', label: '30 dni' }, { value: '90', label: '90 dni' }, { value: '365', label: 'Rok' }]} />
        <Checkbox label="Szyfruj kopie" note="Bez hasła nikt ich nie odczyta, Ty również." checked={encrypt} onChange={setEncrypt} />
      </Form>
    </Page>
  )
}

export function Settings({ theme, setTheme, brand, setBrand }: { theme: Theme; setTheme: (t: Theme) => void; brand: BrandName; setBrand: (b: BrandName) => void }) {
  const [mail, setMail] = useState(true)
  const [night, setNight] = useState(false)
  const [hour, setHour] = useState<'20' | '22' | '02'>('22')
  return (
    <Page title="Ustawienia">
      <Section title="Harmonogram">
        <Rows>
          <Row label="Godzina kopii" control={<Select label="Godzina kopii" value={hour} onChange={setHour} options={[{ value: '20', label: '20:00' }, { value: '22', label: '22:00' }, { value: '02', label: '02:00' }]} />} />
          <Row label="Tylko przy ładowaniu" control={<Switch label="Tylko przy ładowaniu" checked={night} onChange={setNight} />} />
        </Rows>
      </Section>
      <Section title="Powiadomienia">
        <Rows><Row label="E-mail o zaległej kopii" note="Po 3 dniach bez kopii" control={<Switch label="E-mail o zaległej kopii" checked={mail} onChange={setMail} />} /></Rows>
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
