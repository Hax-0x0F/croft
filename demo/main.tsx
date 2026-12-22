import { ChartColumn, Database, HardDrive, Layers, LayoutGrid, Settings as Cog, ShieldCheck, Unplug } from 'lucide-react'
import { StrictMode, useEffect, useState, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { defineBrand, Page, Shell, CroftProvider, type HelpItem, type Notice, type Work } from '../src'
import { CHANGES, COPIES, DEVICES, isLate, lastGood, YOU, type Copy, type Device } from './backups'
import { Catalog } from './catalog'
import { Copies, Files } from './copies'
import { Door, Shelf } from './door'
import { Faults, useFault } from './faults'
import { DeviceForm, DevicePage, Devices, Disk, NoDevice, Overview, Settings, type Data, type Settled } from './screens'
import { daysTo, go, NOW, upper, useHash, when } from './shared'
import { THEME } from './theme'

export const BRANDS = {
  marine: undefined,
  plum: defineBrand({ accent: '#7a2e6d', accentDark: '#e3a3d6' }),
  brick: defineBrand({ accent: '#9c3d1c', accentDark: '#f2a98c' }),
}
export type BrandName = keyof typeof BRANDS

const HELP: Record<string, HelpItem[]> = {
  '': [
    { title: 'Świeża kopia', text: 'Kopia zrobiona w ciągu ostatnich 3 dni. Starsza jest zaległa.' },
    { title: 'Gdy urządzenie jest wyłączone', text: 'Kopia zrobi się sama, gdy urządzenie wróci do sieci.' },
  ],
  copies: [
    { title: 'Zachowaj', text: 'Zachowana kopia nie znika, gdy kończy się miejsce. Usuniesz ją tylko ręcznie.' },
    { title: 'Przywróć', text: 'Pliki z kopii zastępują obecne pliki na urządzeniu.' },
    { title: 'Rozmiar', text: 'Tyle miejsca zajęły nowe i zmienione pliki. Reszta leży w starszych kopiach.' },
  ],
  files: [{ title: 'Przywróć', text: 'Zastępuje tylko wybrane pliki i foldery. Reszta na urządzeniu zostaje bez zmian.' }],
  disk: [{ title: 'Gdy zabraknie miejsca', text: 'Znikną najstarsze kopie, poza zachowanymi.' }],
  settings: [{ title: 'Tylko przy ładowaniu', text: 'Laptop na baterii poczeka z kopią, aż podłączysz zasilanie.' }],
}

/** Everything that waits for someone, from the whole panel. */
function noticesOf({ devices, copies }: Pick<Data, 'devices' | 'copies'>): Notice[] {
  const failed = copies.filter((c) => c.state === 'failed')
  return [
    ...devices.filter((d) => isLate(d, copies)).map((d) => { const good = lastGood(copies, d.id); return { id: `late-${d.id}`, tone: 'bad' as const, text: good ? `Brak świeżej kopii od ${-daysTo(good)} dni` : 'Nie ma jeszcze kopii', note: d.name, href: `#/devices/${d.id}` } }),
    ...(failed.length ? [{ id: 'failed', tone: 'warn' as const, text: `Nieudane kopie: ${failed.length}`, note: `Ostatnia ${when(failed[0].at)}`, href: `#/copies/${failed[0].id}` }] : []),
    ...devices.filter((d) => d.repeat === 'off').map((d) => ({ id: `off-${d.id}`, tone: 'warn' as const, text: 'Kopie są wyłączone', note: d.name, href: `#/devices/${d.id}` })),
    { id: 'disk', tone: 'off', text: 'Test dysku w niedzielę, 03:00', note: 'Dysk w szafie', href: '#/disk' },
  ]
}

const COPYING = 60_000
const KEY = 'croft-demo-copying'
/** When each copy began. Kept in the tab, so that a copy goes on through a reload. */
function useCopying() {
  const [begun, setBegun] = useState<Readonly<Record<string, number>>>(() => { try { return JSON.parse(sessionStorage.getItem(KEY) ?? '{}') } catch { return {} } })
  const [now, setNow] = useState(Date.now)
  const change = (next: Readonly<Record<string, number>>) => { setNow(Date.now()); setBegun(next); try { sessionStorage.setItem(KEY, JSON.stringify(next)) } catch { /* this visit only */ } }
  const working = Object.keys(begun).length > 0
  useEffect(() => {
    if (!working) return
    const timer = setInterval(() => setNow(Date.now()), 500)
    return () => clearInterval(timer)
  }, [working])
  const without = (id: string) => Object.fromEntries(Object.entries(begun).filter(([d]) => d !== id))
  return {
    shares: Object.fromEntries(Object.entries(begun).map(([d, at]) => [d, Math.min(100, ((now - at) / COPYING) * 100)])),
    start: (id: string) => change({ ...begun, [id]: Date.now() }), stop: (id: string) => change(without(id)),
  }
}
const left = (share: number) => (share > 80 ? 'Mniej niż 15 sekund' : 'Około minuty')

function App() {
  const hash = useHash()
  const [settings, setSettings] = useState<Settled>({ theme: THEME, brand: 'marine', power: false, keep: '90', mail: true, full: true })
  const [look, setLook] = useState<Pick<Settled, 'theme' | 'brand'>>(settings)
  const [devices, setDevices] = useState(DEVICES)
  const [copies, setCopies] = useState(COPIES)
  const [changes, setChanges] = useState(CHANGES)
  const [ended, setEnded] = useState<readonly Copy[]>([])
  const faults = useFault()
  const copying = useCopying()
  // The copy of the photo server takes hours, so it is always under way here.
  const [server, setServer] = useState(true)
  const running: Record<string, number> = { ...(server ? { server: 62 } : {}), ...copying.shares }
  const data = { devices, copies, running, changes, offline: !!faults.lost, unread: faults.failed('Nie udało się wczytać kopii') }
  const [, section = '', id, ...rest] = hash.split('/').map(decodeURIComponent)
  const nameOf = (d: string) => devices.find((x) => x.id === d)?.name ?? ''

  const ready = Object.keys(copying.shares).find((d) => copying.shares[d] >= 100)
  useEffect(() => {
    if (!ready) return
    copying.stop(ready)
    const made: Copy = { id: `K-${1 + Math.max(...copies.map((c) => Number(c.id.slice(2))))}`, device: ready, state: 'done', size: 6, at: NOW, kept: false }
    setCopies([made, ...copies])
    setEnded([made, ...ended])
  }, [ready]) // eslint-disable-line react-hooks/exhaustive-deps

  const work: Work[] = Object.entries(running).map(([d, share]) => ({ id: d, label: `Kopia: ${nameOf(d)}`, percent: share, note: d === 'server' ? 'Około 2 godzin' : left(share), href: `#/devices/${d}`, onStop: () => (d === 'server' ? setServer(false) : copying.stop(d)) }))
  const device = devices.find((d) => d.id === id)
  const add = (d: Device) => { const made = { ...d, id: `device${devices.length}` }; setDevices([...devices, made]); setChanges([{ device: made.id, at: NOW, who: YOU, text: 'Dodane urządzenie' }, ...changes]); go(`#/devices/${made.id}`) }
  const change = (d: Device, text: string) => { setDevices(devices.map((x) => (x.id === d.id ? d : x))); setChanges([{ device: d.id, at: NOW, who: YOU, text }, ...changes]) }
  const copy = copies.find((c) => c.id === id)
  const screens: Record<string, () => ReactNode> = {
    '': () => <Overview {...data} />,
    devices: () => (!id ? <Devices {...data} /> : id === 'new' ? <DeviceForm onSave={add} /> : !device ? <NoDevice />
      : <DevicePage key={id} {...data} device={device} onChange={change} onCopy={() => copying.start(id)} onRemove={() => { setDevices(devices.filter((d) => d !== device)); setCopies(copies.filter((c) => c.device !== id)); go('#/devices') }} />),
    copies: () => <Copies key={id} start={id} copies={copies} setCopies={setCopies} devices={devices} unread={data.unread} offline={data.offline} />,
    files: () => (copy ? <Files key={hash} copy={copy} path={rest} device={nameOf(copy.device)} older={copies.filter((c) => c.device === copy.device && c.state !== 'failed' && c.at < copy.at)} />
      : <Page title="Nie ma takiej kopii" back={{ href: '#/copies', label: 'Kopie' }}>{null}</Page>),
    disk: () => <Disk {...data} />,
    settings: () => <Settings saved={settings} onSave={setSettings} onLook={setLook} />,
    catalog: () => <Catalog />,
    faults: () => <Faults {...faults} />,
  }
  if (section === 'sign-in') return <CroftProvider lang="pl" theme={look.theme} brand={BRANDS[look.brand]}><Door name="Kopie" logo={<Database size={26} aria-hidden />} picture={<Shelf />} /></CroftProvider>
  const good = ended.map((c): Notice => ({ id: `made-${c.id}`, tone: 'off', text: `Kopia gotowa: ${nameOf(c.device)}`, note: upper(when(c.at)), href: `#/copies/${c.id}` }))
  const item = (href: string, label: string, Icon: typeof Database) => ({ href, label, icon: <Icon size={20} aria-hidden /> })
  return (
    <CroftProvider lang="pl" theme={look.theme} brand={BRANDS[look.brand]}>
      <Shell
        name="Kopie" notices={[...noticesOf(data), ...good]} work={work} lost={faults.lost} account={{ name: YOU, items: [{ label: 'Wyloguj się', href: '#/sign-in' }] }} help={HELP[section] ?? HELP['']} logo={<Database size={20} aria-hidden />} current={section === 'files' ? '#/copies' : section ? `#/${section}` : '#/'}
        nav={[item('#/', 'Stan', ShieldCheck), item('#/devices', 'Urządzenia', HardDrive), item('#/copies', 'Kopie', Layers), item('#/disk', 'Dysk', ChartColumn), item('#/settings', 'Ustawienia', Cog)]}
        more={[{ title: 'Makieta', items: [item('#/catalog', 'Komponenty', LayoutGrid), item('#/faults', 'Awarie', Unplug)] }]}
      >{(screens[section] ?? screens[''])()}</Shell>
    </CroftProvider>
  )
}

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
