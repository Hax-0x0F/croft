import { Cloud, Laptop, Network, Printer, Router, Server, ShieldHalf, Wifi } from 'lucide-react'
import { useState } from 'react'
import { Code, Facts, MapCanvas, MapLink, MapNode, MapScreen, Row, Rows, SearchField, Section, Status, type Point, type Tone } from '../../src'
import { DEVICE_FORMS, f, show } from './data'

type Device = { id: string; name: string; kind: string; icon: typeof Router; at: Point; up?: string; port?: string; address: string; tone: Tone; state: string }
export const DEVICES: Device[] = [
  { id: 'net', name: 'Internet', kind: 'Łącze', icon: Cloud, at: [560, 50], address: '198.51.100.21', tone: 'ok', state: 'Działa' },
  { id: 'fw', name: 'fw-brzeg', kind: 'Zapora', icon: ShieldHalf, at: [560, 170], up: 'net', port: 'WAN1', address: '192.0.2.1', tone: 'ok', state: 'Działa' },
  { id: 'core', name: 'sw-rdzen', kind: 'Przełącznik', icon: Network, at: [560, 300], up: 'fw', port: 'LAN1', address: '192.0.2.2', tone: 'ok', state: 'Działa' },
  { id: 'p1', name: 'sw-parter', kind: 'Przełącznik', icon: Network, at: [190, 430], up: 'core', port: '1', address: '192.0.2.11', tone: 'ok', state: 'Działa' },
  { id: 'p2', name: 'sw-pietro', kind: 'Przełącznik', icon: Network, at: [560, 430], up: 'core', port: '2', address: '192.0.2.12', tone: 'warn', state: 'Port 7 gubi pakiety' },
  { id: 'srv', name: 'sw-serwerownia', kind: 'Przełącznik', icon: Network, at: [930, 430], up: 'core', port: '3', address: '192.0.2.13', tone: 'ok', state: 'Działa' },
  { id: 'ap1', name: 'ap-hol', kind: 'Punkt Wi-Fi', icon: Wifi, at: [60, 580], up: 'p1', port: '3', address: '192.0.2.41', tone: 'ok', state: 'Działa' },
  { id: 'rec', name: 'kom-recepcja', kind: 'Stacja robocza', icon: Laptop, at: [190, 690], up: 'p1', port: '5', address: '192.0.2.61', tone: 'ok', state: 'Działa' },
  { id: 'prn', name: 'druk-parter', kind: 'Drukarka', icon: Printer, at: [320, 580], up: 'p1', port: '9', address: '192.0.2.71', tone: 'off', state: 'Wyłączona' },
  { id: 'ap2', name: 'ap-pietro', kind: 'Punkt Wi-Fi', icon: Wifi, at: [495, 580], up: 'p2', port: '3', address: '192.0.2.42', tone: 'ok', state: 'Działa' },
  { id: 'ksi', name: 'kom-ksiegowosc', kind: 'Stacja robocza', icon: Laptop, at: [625, 690], up: 'p2', port: '7', address: '192.0.2.62', tone: 'warn', state: 'Słabe połączenie' },
  { id: 'dc', name: 'srv-dc01', kind: 'Serwer', icon: Server, at: [800, 580], up: 'srv', port: '1', address: '192.0.2.21', tone: 'ok', state: 'Działa' },
  { id: 'files', name: 'srv-pliki', kind: 'Serwer', icon: Server, at: [930, 690], up: 'srv', port: '2', address: '192.0.2.22', tone: 'bad', state: `Nie odpowiada od ${f.duration(12 * 60)}` },
  { id: 'bb', name: 'bb-jesionka-1', kind: 'Blackbox', icon: Router, at: [1060, 580], up: 'srv', port: '8', address: '192.0.2.30', tone: 'ok', state: 'Działa' },
]
const find = (id?: string) => DEVICES.find((d) => d.id === id)

/** The open device is in the address, so that the search of the panel can lead to it. */
export function NetworkMap({ openId }: { openId?: string }) {
  const [query, setQuery] = useState('')
  const [shown, setShown] = useState(openId)
  // A device found from the panel takes the place of what the field of the map had found.
  if (shown !== openId) { setShown(openId); setQuery('') }
  const setOpenId = (id?: string) => show(id ? `#/map/${id}` : '#/map')
  const open = find(openId)
  const parent = find(open?.up)
  const children = DEVICES.filter((d) => open && d.up === open.id)
  const problems = DEVICES.filter((d) => d.tone === 'bad' || d.tone === 'warn')
  const needle = query.trim().toLowerCase()
  const found = needle ? DEVICES.filter((d) => `${d.name} ${d.address}`.toLowerCase().includes(needle)) : []
  const list = (devices: Device[]) => devices.map((d) => <Row key={d.id} icon={<d.icon />} label={d.name} note={d.state} onPress={() => { setOpenId(d.id); setQuery('') }} />)
  return (
    <MapScreen
      title="Klinika Jesionka"
      tools={<SearchField label="Nazwa lub adres IP" value={query} onChange={setQuery} />}
      side={needle ? {
        title: `Znaleziono: ${f.number(found.length)}`, children: <Section title="Urządzenia">{found.length ? <Rows>{list(found)}</Rows> : <p>Nic nie pasuje. Sprawdź pisownię albo wpisz część adresu.</p>}</Section>,
      } : open ? {
        title: open.name, status: <Status tone={open.tone}>{open.state}</Status>, back: { label: 'Cała sieć', onPress: () => setOpenId(undefined) },
        action: { label: 'Pokaż alerty', href: '#/alerts/jesionka' },
        children: (
          <>
            <Section title="Urządzenie"><Facts items={[['Rodzaj', open.kind], ['Adres', <Code key="a">{open.address}</Code>], ...(parent ? [['Podłączone do', `${parent.name}, port ${open.port}`] as const] : [])]} /></Section>
            {children.length > 0 && <Section title={`Podłączone tutaj: ${f.number(children.length)}`}><Rows>{children.map((d) => <Row key={d.id} label={`${d.port}. ${d.name}`} value={<Status tone={d.tone}>{d.tone === 'ok' ? 'Działa' : d.tone === 'off' ? 'Wyłączone' : 'Problem'}</Status>} />)}</Rows></Section>}
          </>
        ),
      } : {
        title: `${f.count(problems.length, DEVICE_FORMS)} z problemem`, status: <Status tone="off">{`Wszystkich: ${f.number(DEVICES.length)}`}</Status>,
        children: <Section title="Do sprawdzenia"><Rows>{list(problems)}</Rows></Section>,
      }}
    >
      <MapCanvas label="Mapa sieci" width={1120} height={740}>
        {DEVICES.map((d) => { const up = find(d.up); return up && <MapLink key={d.id} from={up.at} to={d.at} tone={d.tone} /> })}
        {DEVICES.map((d) => <MapNode key={d.id} at={d.at} label={d.name} icon={<d.icon size={20} aria-hidden />} tone={d.tone} state={d.state} selected={d.id === openId || found.includes(d)} onSelect={() => { setQuery(''); setOpenId(d.id) }} />)}
      </MapCanvas>
    </MapScreen>
  )
}
