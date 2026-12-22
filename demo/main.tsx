import { Database, HardDrive, LayoutGrid, Settings as Cog, ShieldCheck } from 'lucide-react'
import { StrictMode, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { defineBrand, Shell, CroftProvider, type HelpItem, type Notice, type Theme } from '../src'
import { THEME } from './theme'
import { Catalog, CatalogQueue } from './catalog'
import { Device, Devices, NewDevice, Overview, Settings } from './screens'

export const BRANDS = {
  marine: undefined,
  plum: defineBrand({ accent: '#7a2e6d', accentDark: '#e3a3d6' }),
  brick: defineBrand({ accent: '#9c3d1c', accentDark: '#f2a98c' }),
}
export type BrandName = keyof typeof BRANDS

const NOTICES: Notice[] = [
  { id: 'late', tone: 'bad', text: 'Brak świeżej kopii od 9 dni', note: 'Komputer w biurze', href: '#/devices/desktop' },
  { id: 'failed', tone: 'warn', text: 'Nieudane kopie: 4', note: 'Ostatnia 28.11', href: '#/catalog/queue' },
  { id: 'off', tone: 'warn', text: 'Kopie są wyłączone', note: 'Tablet', href: '#/devices/tablet' },
  { id: 'disk', tone: 'off', text: 'Test dysku w niedzielę, 03:00', note: 'Dysk z kopiami' },
]
const HELP: Record<string, HelpItem[]> = {
  '': [
    { title: 'Świeża kopia', text: 'Kopia zrobiona w ciągu ostatnich 3 dni. Starsza jest zaległa.' },
    { title: 'Gdy urządzenie jest wyłączone', text: 'Kopia zrobi się sama, gdy urządzenie wróci do sieci.' },
  ],
  settings: [{ title: 'Tylko przy ładowaniu', text: 'Laptop na baterii poczeka z kopią, aż podłączysz zasilanie.' }],
  catalog: [
    { title: 'Zachowaj', text: 'Zachowana kopia nie znika, gdy kończy się miejsce. Usuniesz ją tylko ręcznie.' },
    { title: 'Przywróć', text: 'Pliki z kopii zastępują obecne pliki na urządzeniu.' },
  ],
}

function useHash() {
  const [hash, setHash] = useState(location.hash || '#/')
  useEffect(() => {
    const update = () => { setHash(location.hash || '#/'); scrollTo(0, 0) }
    addEventListener('hashchange', update)
    return () => removeEventListener('hashchange', update)
  }, [])
  return hash
}

function App() {
  const hash = useHash()
  const [theme, setTheme] = useState<Theme>(THEME)
  const [brand, setBrand] = useState<BrandName>('marine')
  const [, section = '', id] = hash.split('/')
  const screen = section === 'devices'
    ? id === 'new' ? <NewDevice /> : id ? <Device id={id} /> : <Devices />
    : section === 'settings' ? <Settings theme={theme} setTheme={setTheme} brand={brand} setBrand={setBrand} />
    : section === 'catalog' ? id === 'queue' ? <CatalogQueue /> : <Catalog /> : <Overview />
  return (
    <CroftProvider lang="pl" theme={theme} brand={BRANDS[brand]}>
      <Shell
        name="Kopie" notices={NOTICES} help={HELP[section] ?? HELP['']} logo={<Database size={20} aria-hidden />} current={section ? `#/${section}` : '#/'}
        nav={[
          { href: '#/', label: 'Stan', icon: <ShieldCheck size={20} aria-hidden /> },
          { href: '#/devices', label: 'Urządzenia', icon: <HardDrive size={20} aria-hidden /> },
          { href: '#/settings', label: 'Ustawienia', icon: <Cog size={20} aria-hidden /> },
          { href: '#/catalog', label: 'Komponenty', icon: <LayoutGrid size={20} aria-hidden /> },
        ]}
      >{screen}</Shell>
    </CroftProvider>
  )
}

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
