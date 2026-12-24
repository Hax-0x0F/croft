import { Building2, CircleHelp, Flame, History, House, Map, Package, Server, ShieldAlert, ShieldCheck, Tags } from 'lucide-react'
import { StrictMode, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { defineBrand, Shell, CroftProvider, type Theme } from '../../src'
import { THEME } from '../theme'
import { Alerts } from './alerts'
import { NetworkMap } from './network'
import { ALERTS, INCIDENTS, now, type Alert } from './data'
import { HELP } from './help'
import { ENTRIES } from './search'
import { Blackboxes, ClientPage, Clients, Incidents, Look, NotDrawn, NOTICES, Packs, Search, Start } from './pages'

const BRAND = defineBrand({ accent: '#0e7c86', accentDark: '#2cc5d2' })

function App() {
  const [hash, setHash] = useState(location.hash || '#/')
  const [theme, setTheme] = useState<Theme>(THEME)
  const [alerts, setAlerts] = useState(ALERTS)
  const [incidents, setIncidents] = useState(INCIDENTS)
  useEffect(() => {
    const update = () => { setHash(location.hash || '#/'); scrollTo(0, 0) }
    addEventListener('hashchange', update)
    return () => removeEventListener('hashchange', update)
  }, [])
  const [, section = '', id] = hash.split('/')
  const openIncident = (a: Alert) => {
    const incident = `INC-${205 + incidents.length - INCIDENTS.length}`
    setIncidents([{ id: incident, title: a.title, client: a.client, state: 'Ocena', tone: 'warn', owner: 'Ty', changed: now() }, ...incidents])
    setAlerts(alerts.map((x) => (x.id === a.id ? { ...x, incident } : x)))
    return incident
  }
  const screens: Record<string, () => React.ReactNode> = {
    '': () => <Start alerts={alerts} incidents={incidents} />,
    alerts: () => <Alerts key={id} client={id} alerts={alerts} setAlerts={setAlerts} onIncident={openIncident} />,
    incidents: () => <Incidents incidents={incidents} />,
    clients: () => (id ? <ClientPage id={id} alerts={alerts} /> : <Clients alerts={alerts} />),
    search: () => <Search alerts={alerts} />,
    blackboxes: () => <Blackboxes openId={id} />,
    packs: () => <Packs />,
    map: () => <NetworkMap openId={id} />,
    unknown: () => <NotDrawn title="Nierozpoznane zdarzenia" text="Tego ekranu nie ma w makiecie." />,
    groups: () => <NotDrawn title="Grupy zakładów" text="Tego ekranu nie ma w makiecie." />,
    look: () => <Look theme={theme} setTheme={setTheme} />,
  }
  const item = (href: string, label: string, Icon: typeof House) => ({ href, label, icon: <Icon size={20} aria-hidden /> })
  return (
    <CroftProvider lang="pl" now={now} theme={theme} brand={BRAND}>
      <Shell
        name="SOC" search={ENTRIES} notices={NOTICES} help={HELP[section] ?? HELP['']}
        account={{ name: 'M. Wrona', role: 'Operator', items: [{ label: 'Wygląd', onPress: () => { location.hash = '#/look' } }] }}
        logo={<ShieldCheck size={22} aria-hidden />} current={section ? `#/${section}` : '#/'}
        nav={[item('#/', 'Start', House), item('#/alerts', 'Alerty', ShieldAlert), item('#/incidents', 'Incydenty', Flame), item('#/clients', 'Zakłady', Building2), item('#/search', 'Starsze dane', History)]}
        more={[
          { title: 'Flota', items: [item('#/blackboxes', 'Blackboxy', Server), item('#/packs', 'Pakiety reguł', Package), item('#/unknown', 'Nierozpoznane', CircleHelp), item('#/map', 'Mapa sieci', Map)] },
          { title: 'Ustawienia', items: [item('#/groups', 'Grupy', Tags)] },
        ]}
      >{(screens[section] ?? screens[''])()}</Shell>
    </CroftProvider>
  )
}

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
