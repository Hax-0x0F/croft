import { ChartColumn, Database, HardDrive, Layers, LayoutGrid, Settings as Cog, ShieldCheck, Unplug } from 'lucide-react'
import { StrictMode, useEffect, useState, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { AddressProvider, defineBrand, FailedPage, hashAddress, MissingPage, Shell, CroftProvider, type HelpItem, type Notice, type Work } from '../src'
import { CHANGES, COPIES, DEVICES, isLate, lastGood, YOU, type Copy, type Device } from './backups'
import { Catalog, CatalogFailed, CatalogList, CatalogMissing, CatalogStart, CatalogTogether, CatalogWide } from './catalog'
import { Copies, Files } from './copies'
import { Door, Shelf } from './door'
import { FestOrder, OrderForm, Orders } from './orders'
import { Faults, useFault } from './faults'
import { Formats } from './formats'
import { CatalogLong, PINNED } from './long'
import { CatalogParts } from './parts'
import { DeviceForm, DevicePage, Devices, Disk, NoDevice, Overview, Settings, type Data, type Settled } from './screens'
import { daysTo, f, go, now, NOW, SINCE_DAYS, upper, useHash } from './shared'
import { useDemoSession } from './session'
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
}

/** Everything that waits for someone, from the whole panel. */
function noticesOf({ devices, copies }: Pick<Data, 'devices' | 'copies'>, blank: boolean): Notice[] {
  const failed = copies.filter((c) => c.state === 'failed')
  return [
    ...devices.filter((d) => isLate(d, copies)).map((d) => { const good = lastGood(copies, d.id); return { id: `late-${d.id}`, tone: 'bad' as const, text: good ? `Brak świeżej kopii od ${f.count(-daysTo(good), SINCE_DAYS)}` : 'Nie ma jeszcze kopii', note: d.name, href: `#/devices/${d.id}` } }),
    ...(failed.length ? [{ id: 'failed', tone: 'warn' as const, text: `Nieudane kopie: ${f.number(failed.length)}`, note: `Ostatnia ${f.when(failed[0].at)}`, href: `#/copies/${failed[0].id}` }] : []),
    ...devices.filter((d) => d.repeat === 'off').map((d) => ({ id: `off-${d.id}`, tone: 'warn' as const, text: 'Kopie są wyłączone', note: d.name, href: `#/devices/${d.id}` })),
    ...(blank ? [] : [{ id: 'disk', tone: 'off' as const, text: 'Test dysku w niedzielę, 03:00', note: 'Dysk w szafie', href: '#/disk' }]),
  ]
}

const COPYING = 60_000
const KEY = 'croft-demo-copying'
/** When each copy began. Kept in the tab, so that a copy goes on through a reload. A new panel starts with none and
 *  keeps nothing. */
function useCopying(blank: boolean) {
  const [begun, setBegun] = useState<Readonly<Record<string, number>>>(() => { try { return JSON.parse((!blank && sessionStorage.getItem(KEY)) || '{}') } catch { return {} } })
  const [now, setNow] = useState(Date.now)
  const change = (next: Readonly<Record<string, number>>) => { setNow(Date.now()); setBegun(next); try { if (!blank) sessionStorage.setItem(KEY, JSON.stringify(next)) } catch { /* this visit only */ } }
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
const left = (share: number) => (share > 80 ? `Mniej niż ${f.duration(15)}` : 'Około minuty')

/** `#/first` is the same panel without any data, and it stays so until a reload at another address. */
function Root() {
  const hash = useHash()
  const [blank, setBlank] = useState(hash === '#/first')
  if (hash === '#/first' && !blank) setBlank(true)
  return <App key={String(blank)} blank={blank} />
}

function App({ blank }: { blank: boolean }) {
  const hash = useHash()
  const [settings, setSettings] = useState<Settled>({ theme: THEME, brand: 'marine', power: false, keep: 90, mail: true, full: true })
  const [look, setLook] = useState<Pick<Settled, 'theme' | 'brand'>>(settings)
  const [devices, setDevices] = useState(blank ? [] : DEVICES)
  const [copies, setCopies] = useState(blank ? [] : COPIES)
  const [changes, setChanges] = useState(blank ? [] : CHANGES)
  const [ended, setEnded] = useState<readonly Copy[]>([])
  const faults = useFault()
  const signed = useDemoSession(!!faults.lost)
  const copying = useCopying(blank)
  // The copy of the photo server takes hours, so it is always under way here.
  const [server, setServer] = useState(!blank)
  const running: Record<string, number> = { ...(server ? { server: 62 } : {}), ...copying.shares }
  const data = { devices, copies, running, changes, offline: !!faults.lost, unread: faults.failed('Nie udało się wczytać kopii') }
  // Without the view of a list, which `hashAddress` keeps after "?".
  const [route] = hash.split('?')
  const [, section = '', id, ...rest] = route.split('/').map(decodeURIComponent)
  const nameOf = (d: string) => devices.find((x) => x.id === d)?.name ?? ''

  const ready = Object.keys(copying.shares).find((d) => copying.shares[d] >= 100)
  useEffect(() => {
    if (!ready) return
    copying.stop(ready)
    const made: Copy = { id: `K-${1 + Math.max(0, ...copies.map((c) => Number(c.id.slice(2))))}`, device: ready, state: 'done', size: 6, at: NOW, kept: false }
    setCopies([made, ...copies])
    if (blank) setDevices(devices.map((d) => (d.id === ready ? { ...d, size: d.size + made.size } : d)))
    setEnded([made, ...ended])
  }, [ready]) // eslint-disable-line react-hooks/exhaustive-deps

  const work: Work[] = Object.entries(running).map(([d, share]) => ({ id: d, label: `Kopia: ${nameOf(d)}`, percent: share, note: d === 'server' ? `Około ${f.duration(2 * 3600)}` : left(share), href: `#/devices/${d}`, onStop: () => (d === 'server' ? setServer(false) : copying.stop(d)) }))
  const device = devices.find((d) => d.id === id)
  const add = (d: Device) => { const made = { ...d, id: `device${devices.length}` }; setDevices([...devices, made]); setChanges([{ device: made.id, at: NOW, who: YOU, text: 'Dodane urządzenie' }, ...changes]); go(copies.length ? `#/devices/${made.id}` : '#/') }
  const change = (d: Device, text: string) => { setDevices(devices.map((x) => (x.id === d.id ? d : x))); setChanges([{ device: d.id, at: NOW, who: YOU, text }, ...changes]) }
  const copy = copies.find((c) => c.id === id)
  const screens: Record<string, () => ReactNode> = {
    '': () => <Overview {...data} onCopy={copying.start} />,
    devices: () => (!id ? <Devices {...data} /> : id === 'new' ? <DeviceForm onSave={add} /> : !device ? <NoDevice />
      : <DevicePage key={id} {...data} device={device} onChange={change} onCopy={() => copying.start(id)} onRemove={() => { setDevices(devices.filter((d) => d !== device)); setCopies(copies.filter((c) => c.device !== id)); go('#/devices') }} />),
    copies: () => <Copies key={id} start={id} copies={copies} setCopies={setCopies} devices={devices} unread={data.unread} offline={data.offline} />,
    files: () => (data.unread ? <FailedPage {...data.unread} text="Nie udało się wczytać plików kopii" back={{ href: '#/copies', label: 'Kopie' }} />
      : copy ? <Files key={hash} copy={copy} path={rest} device={nameOf(copy.device)} older={copies.filter((c) => c.device === copy.device && c.state !== 'failed' && c.at < copy.at)} />
      : <MissingPage text="Nie ma takiej kopii" list={{ href: '#/copies', label: 'Pokaż kopie' }} />),
    disk: () => <Disk {...data} />,
    settings: () => <Settings saved={settings} onSave={setSettings} onLook={setLook} />,
    catalog: () => (id === 'parts' ? <CatalogParts key={rest[0]} kind={rest[0]} /> : id === 'orders' ? <Orders /> : id === 'order' ? <OrderForm /> : id === 'items' ? <FestOrder key={hash} count={rest[0]} /> : id === 'failed' ? <CatalogFailed /> : id === 'missing' ? <CatalogMissing /> : id === 'start' ? <CatalogStart /> : id === 'list' ? <CatalogList /> : id === 'wide' ? <CatalogWide /> : id === 'together' ? <CatalogTogether key={rest[0]} kind={rest[0]} /> : id === 'long' ? <CatalogLong key={rest[0]} at={rest[0]} /> : id === 'formats' ? <Formats /> : <Catalog />),
    faults: () => <Faults {...faults} />,
  }
  if (section === 'sign-in') return <CroftProvider lang="pl" now={now} theme={look.theme} brand={BRANDS[look.brand]}><Door key={id} step={id} onIn={signed.arrive} name="Kopie" logo={<Database size={26} aria-hidden />} picture={<Shelf />} /></CroftProvider>
  const good = ended.map((c): Notice => ({ id: `made-${c.id}`, tone: 'off', text: `Kopia gotowa: ${nameOf(c.device)}`, note: upper(f.when(c.at)), href: `#/copies/${c.id}` }))
  const item = (href: string, label: string, Icon: typeof Database) => ({ href, label, icon: <Icon size={20} aria-hidden /> })
  // Only on "Awarie", to see with the session that an open search does not pass to another person.
  const search = section === 'faults' ? devices.map((d) => ({ kind: 'Urządzenia', name: d.name, href: `#/devices/${d.id}` })) : undefined
  return (
    <CroftProvider lang="pl" now={signed.now} theme={look.theme} brand={BRANDS[look.brand]}>
      <Shell
        name="Kopie" search={search} notices={[...noticesOf(data, blank), ...good]} work={work} lost={faults.lost} session={signed.session} account={{ name: signed.user.name, items: [...signed.switches, { label: 'Wyloguj się', href: '#/sign-in' }] }} help={section === 'settings' ? undefined : HELP[section] ?? HELP['']} logo={<Database size={20} aria-hidden />} current={section === 'files' ? '#/copies' : section && section !== 'first' ? `#/${section}` : '#/'}
        nav={[item('#/', 'Stan', ShieldCheck), item('#/devices', 'Urządzenia', HardDrive), item('#/copies', 'Kopie', Layers), item('#/disk', 'Dysk', ChartColumn), item('#/settings', 'Ustawienia', Cog)]}
        more={[{ title: 'Makieta', items: [item('#/catalog', 'Komponenty', LayoutGrid), item('#/faults', 'Awarie', Unplug)] }, ...(section === 'catalog' && id === 'long' ? [{ title: 'Przypięte', items: PINNED }] : [])]}
      >{(screens[section] ?? screens[''])()}</Shell>
    </CroftProvider>
  )
}

createRoot(document.getElementById('root')!).render(<StrictMode><AddressProvider address={hashAddress}><Root /></AddressProvider></StrictMode>)
