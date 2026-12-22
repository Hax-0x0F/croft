import { Database, HardDrive, LayoutGrid, Settings as Cog, ShieldCheck } from 'lucide-react'
import { StrictMode, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { defineBrand, Shell, CroftProvider, type Theme } from '../src'
import { THEME } from './theme'
import { Catalog, CatalogQueue } from './catalog'
import { Device, Devices, NewDevice, Overview, Settings } from './screens'

export const BRANDS = {
  marine: undefined,
  plum: defineBrand({ accent: '#7a2e6d', accentDark: '#e3a3d6' }),
  brick: defineBrand({ accent: '#9c3d1c', accentDark: '#f2a98c' }),
}
export type BrandName = keyof typeof BRANDS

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
    <CroftProvider theme={theme} brand={BRANDS[brand]}>
      <Shell
        name="Kopie" logo={<Database size={20} aria-hidden />} current={section ? `#/${section}` : '#/'}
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
