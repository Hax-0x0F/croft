import { ChartColumn, Database, HardDrive, Layers, LayoutGrid, Settings as Cog, ShieldCheck } from 'lucide-react'
import { StrictMode, useEffect, useState, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { defineBrand, Page, Shell, CroftProvider, type HelpItem, type Notice, type Theme } from '../src'
import { COPIES, DEVICES, isLate, lastGood, type Device } from './backups'
import { Catalog } from './catalog'
import { Copies, Files } from './copies'
import { DeviceForm, DevicePage, Devices, Disk, NoDevice, Overview, Settings, type Data } from './screens'
import { daysTo, go, NOW, useHash, when } from './shared'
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
function noticesOf({ devices, copies }: Data): Notice[] {
  const failed = copies.filter((c) => c.state === 'failed')
  return [
    ...devices.filter((d) => isLate(d, copies)).map((d) => { const good = lastGood(copies, d.id); return { id: `late-${d.id}`, tone: 'bad' as const, text: good ? `Brak świeżej kopii od ${-daysTo(good)} dni` : 'Nie ma jeszcze kopii', note: d.name, href: `#/devices/${d.id}` } }),
    ...(failed.length ? [{ id: 'failed', tone: 'warn' as const, text: `Nieudane kopie: ${failed.length}`, note: `Ostatnia ${when(failed[0].at)}`, href: `#/copies/${failed[0].id}` }] : []),
    ...devices.filter((d) => d.repeat === 'off').map((d) => ({ id: `off-${d.id}`, tone: 'warn' as const, text: 'Kopie są wyłączone', note: d.name, href: `#/devices/${d.id}` })),
    { id: 'disk', tone: 'off', text: 'Test dysku w niedzielę, 03:00', note: 'Dysk w szafie', href: '#/disk' },
  ]
}

function App() {
  const hash = useHash()
  const [theme, setTheme] = useState<Theme>(THEME)
  const [brand, setBrand] = useState<BrandName>('marine')
  const [devices, setDevices] = useState(DEVICES)
  const [copies, setCopies] = useState(COPIES)
  // The copy of the photo server takes hours, so it is always under way here.
  const [running, setRunning] = useState<Record<string, number>>({ server: 62 })
  const data = { devices, copies, running }
  const [, section = '', id, ...rest] = hash.split('/').map(decodeURIComponent)

  const working = Object.keys(running).some((d) => d !== 'server')
  useEffect(() => {
    if (!working) return
    const timer = setInterval(() => setRunning((r) => Object.fromEntries(Object.entries(r).map(([d, n]) => [d, d === 'server' ? n : Math.min(100, n + 5)]))), 300)
    return () => clearInterval(timer)
  }, [working])
  const ready = Object.keys(running).find((d) => running[d] >= 100)
  if (ready) {
    const { [ready]: _, ...left } = running
    setRunning(left)
    setCopies([{ id: `K-${1 + Math.max(...copies.map((c) => Number(c.id.slice(2))))}`, device: ready, state: 'done', size: 6, at: NOW, kept: false }, ...copies])
  }

  const device = devices.find((d) => d.id === id)
  const save = (d: Device) => {
    const saved = d.id ? d : { ...d, id: `device${devices.length}` }
    setDevices(d.id ? devices.map((x) => (x.id === d.id ? d : x)) : [...devices, saved])
    go(`#/devices/${saved.id}`)
  }
  const copy = copies.find((c) => c.id === id)
  const screens: Record<string, () => ReactNode> = {
    '': () => <Overview {...data} />,
    devices: () => (!id ? <Devices {...data} /> : id === 'new' ? <DeviceForm onSave={save} /> : !device ? <NoDevice />
      : rest[0] === 'edit' ? <DeviceForm key={id} device={device} onSave={save} />
      : <DevicePage key={id} {...data} device={device} onCopy={() => setRunning({ ...running, [id]: 0 })} onRemove={() => { setDevices(devices.filter((d) => d !== device)); setCopies(copies.filter((c) => c.device !== id)); go('#/devices') }} />),
    copies: () => <Copies key={id} start={id} copies={copies} setCopies={setCopies} devices={devices} />,
    files: () => (copy ? <Files key={hash} copy={copy} path={rest} device={devices.find((d) => d.id === copy.device)?.name ?? ''} older={copies.filter((c) => c.device === copy.device && c.state !== 'failed' && c.at < copy.at)} />
      : <Page title="Nie ma takiej kopii" back={{ href: '#/copies', label: 'Kopie' }}>{null}</Page>),
    disk: () => <Disk {...data} />,
    settings: () => <Settings theme={theme} setTheme={setTheme} brand={brand} setBrand={setBrand} />,
    catalog: () => <Catalog />,
  }
  const item = (href: string, label: string, Icon: typeof Database) => ({ href, label, icon: <Icon size={20} aria-hidden /> })
  return (
    <CroftProvider lang="pl" theme={theme} brand={BRANDS[brand]}>
      <Shell
        name="Kopie" notices={noticesOf(data)} help={HELP[section] ?? HELP['']} logo={<Database size={20} aria-hidden />} current={section === 'files' ? '#/copies' : section ? `#/${section}` : '#/'}
        nav={[item('#/', 'Stan', ShieldCheck), item('#/devices', 'Urządzenia', HardDrive), item('#/copies', 'Kopie', Layers), item('#/disk', 'Dysk', ChartColumn), item('#/settings', 'Ustawienia', Cog)]}
        more={[{ title: 'Makieta', items: [item('#/catalog', 'Komponenty', LayoutGrid)] }]}
      >{(screens[section] ?? screens[''])()}</Shell>
    </CroftProvider>
  )
}

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
