import { BellRing, Building2, CircleCheck, Droplets, Flame, GraduationCap, HeartPulse, Landmark, Library, Map as MapIcon, Package, ShieldAlert, Tags, VolumeX, Waypoints } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import {
  Code, ConfirmButton, DataGrid, DataTable, Facts, Form, Meter, Message, Page, Pane, Row, Rows, Section, Select, SelectField, Status,
  TextField, useSorted, Workbench, type CellState, type GridColumn, type Notice,
} from '../../src'
import { at, DAYS } from '../shared'
import { BLACKBOXES, CLIENTS, clientName, DEVICE_FORMS, f, PACK, SEVERITY, show, type Alert, type Blackbox, type Client, type Incident } from './data'

const GROUP_ICON: Record<string, ReactNode> = { 'Wodociągi': <Droplets />, 'Ochrona zdrowia': <HeartPulse />, 'Szkoły': <GraduationCap />, 'Urzędy': <Landmark />, 'Kultura': <Library /> }
const isOpen = (a: Alert) => a.state !== 'closed'
const clientState = (c: Client): CellState => c.problem ?? { tone: 'ok', text: 'W porządku' }
const clientStatus = (c: Client) => <Status tone={clientState(c).tone}>{clientState(c).text}</Status>

/** Alerts of the last 24 hours by the hour they were raised, oldest first; the mock-up's clock stands at 09:54. */
const byHour = (alerts: Alert[]) => Array.from({ length: 24 }, (_, i) => {
  const hour = (10 + i) % 24
  return { label: f.clock(at(0, hour)), value: alerts.filter((a) => a.raised.getHours() === hour).length }
})

export function Start({ alerts, incidents }: { alerts: Alert[]; incidents: Incident[] }) {
  const fresh = alerts.filter((a) => a.state === 'new')
  const critical = fresh.filter((a) => a.severity === 'critical').length
  const unowned = incidents.filter((i) => i.owner === 'Nikt').length
  const troubled = CLIENTS.filter((c) => c.problem)
  const drift = BLACKBOXES.filter((b) => b.pack !== PACK).length
  const hosts = CLIENTS.reduce((n, c) => n + c.hosts, 0)
  const working = hosts - CLIENTS.reduce((n, c) => n + c.offline, 0)
  const linked = BLACKBOXES.filter((b) => b.link.tone === 'ok').length
  return (
    <Page state={{ tone: 'bad', title: `Wodociągi Olszyna są bez nadzoru od ${f.duration(14 * 60)}` }} action={{ label: 'Pokaż zakład', href: '#/clients/olszyna' }}
      highlights={[
        { label: f.plural(fresh.length, { pl: { one: 'nowy alert', few: 'nowe alerty', many: 'nowych alertów', other: 'nowego alertu' } }), value: f.number(fresh.length), href: '#/alerts', chart: { kind: 'trend', caption: 'Zgłoszone w ostatniej dobie', points: byHour(alerts) } },
        { label: 'hostów działa', value: `${f.number(working)} z ${f.number(hosts)}`, chart: { kind: 'share', part: working, whole: hosts } },
        { label: 'blackboxów połączonych', value: `${f.number(linked)} z ${f.number(BLACKBOXES.length)}`, tone: linked < BLACKBOXES.length ? 'bad' : undefined, chart: { kind: 'share', part: linked, whole: BLACKBOXES.length } },
      ]}
      aside={
        <Section title="Flota">
          <Rows>
            <Row icon={<Building2 />} label="Zakłady w porządku" value={CLIENTS.length - troubled.length} href="#/clients" />
            <Row icon={<Package />} label="Starszy pakiet reguł" value={drift} href="#/packs" />
          </Rows>
        </Section>
      }
    >
      <Section title="Do zrobienia">
        <Rows>
          <Row icon={<ShieldAlert />} label="Nowe alerty krytyczne" value={<Status tone={critical ? 'bad' : 'ok'}>{f.number(critical)}</Status>} href="#/alerts" />
          <Row icon={<BellRing />} label="Pozostałe nowe alerty" value={fresh.length - critical} href="#/alerts" />
          <Row icon={<Flame />} label="Incydenty bez prowadzącego" value={<Status tone={unowned ? 'warn' : 'ok'}>{f.number(unowned)}</Status>} href="#/incidents" />
        </Rows>
      </Section>
      <Section title="Zakłady z problemem"><Rows>{troubled.map((c) => <Row key={c.id} icon={GROUP_ICON[c.group]} label={c.name} value={clientStatus(c)} href={`#/clients/${c.id}`} />)}</Rows></Section>
    </Page>
  )
}

// The rows of incidents and of older alerts open nothing, so their lists write the whole time themselves.
export function Incidents({ incidents }: { incidents: Incident[] }) {
  return (
    <Page title="Incydenty">
      <DataTable
        label="Incydenty" rows={incidents} rowKey={(i) => i.id} empty={{ title: 'Nie ma otwartych incydentów', icon: <CircleCheck size={36} strokeWidth={1.5} /> }}
        columns={[
          { header: 'Incydent', cell: (i) => `${i.id} ${i.title}` }, { header: 'Zakład', cell: (i) => clientName(i.client) },
          { header: 'Stan', cell: (i) => ({ tone: i.tone, text: i.state }) }, { header: 'Prowadzi', cell: (i) => i.owner }, { header: 'Ostatnia zmiana', cell: (i) => f.stamp(i.changed) },
        ]}
      />
    </Page>
  )
}

/** The first visit pretends to wait for the server. */
let fetched = false
export function Clients({ alerts }: { alerts: Alert[] }) {
  const [loaded, setLoaded] = useState(fetched)
  useEffect(() => {
    const timer = setTimeout(() => { fetched = true; setLoaded(true) }, 900)
    return () => clearTimeout(timer)
  }, [])
  return (
    <Page title="Zakłady">
      <DataTable
        label="Zakłady" rows={loaded ? CLIENTS : undefined} rowKey={(c) => c.id} rowHref={(c) => `#/clients/${c.id}`} rowIcon={(c) => GROUP_ICON[c.group]} empty={{ title: 'Nie ma jeszcze żadnego zakładu' }}
        columns={[
          { header: 'Zakład', cell: (c) => c.name }, { header: 'Stan', cell: clientState }, { header: 'Grupa', cell: (c) => c.group },
          { header: 'Otwarte alerty', cell: (c) => alerts.filter((a) => a.client === c.id && isOpen(a)).length, numeric: true },
          { header: 'Hosty offline', cell: (c) => `${f.number(c.offline)} z ${f.number(c.hosts)}`, numeric: true },
        ]}
      />
    </Page>
  )
}

const DISK_FULL = 90
/** Everything that waits for someone, from the whole panel. */
export const NOTICES: Notice[] = [
  ...CLIENTS.flatMap((c) => (c.problem ? [{ id: c.id, tone: c.problem.tone, text: c.problem.text, note: c.name, href: `#/clients/${c.id}` }] : [])),
  ...BLACKBOXES.filter((b) => b.disk >= DISK_FULL).map((b) => ({ id: `disk-${b.id}`, tone: 'bad' as const, text: `Dysk zajęty w ${f.percent(b.disk)}`, note: `${clientName(b.client)}, pełny za około ${f.count(3, DAYS)}`, href: `#/clients/${b.client}` })),
  { id: 'cert', tone: 'warn', text: `Certyfikat syslog wygasa za ${f.count(12, DAYS)}`, note: 'Klinika Jesionka', href: '#/clients/jesionka' },
  { id: 'plan', tone: 'off', text: `Serwis ${f.when(at(1, 20))}–${f.clock(at(1, 22))}`, note: 'Klinika Jesionka' },
]

export function ClientPage({ id, alerts }: { id: string; alerts: Alert[] }) {
  const client = CLIENTS.find((c) => c.id === id)
  const back = { href: '#/clients', label: 'Zakłady' }
  if (!client) return <Page title="Nie ma takiego zakładu" back={back}>{null}</Page>
  const open = alerts.filter((a) => a.client === id && isOpen(a))
  const box = BLACKBOXES.find((b) => b.client === id)!
  return (
    <Page title={client.name} back={back} status={box.disk >= DISK_FULL ? { tone: 'bad', text: `Dysk zapełni się za około ${f.count(3, DAYS)}` } : client.problem} action={{ label: 'Pokaż alerty', href: `#/alerts/${id}` }}
      highlights={[
        { label: 'otwarte alerty', value: f.number(open.length), href: `#/alerts/${id}`, chart: { kind: 'trend', caption: 'Zgłoszone w ostatniej dobie', points: byHour(alerts.filter((a) => a.client === id)) } },
        { label: 'hosty działają', value: `${f.number(client.hosts - client.offline)} z ${f.number(client.hosts)}`, chart: { kind: 'share', part: client.hosts - client.offline, whole: client.hosts } },
        { label: 'dysku zajęte', value: f.percent(box.disk), tone: box.disk >= DISK_FULL ? 'bad' : undefined, chart: { kind: 'share', part: box.disk, whole: 100 } },
      ]}
      aside={
        <>
          <Section title="Blackbox">
            <Facts items={[['Nazwa', <Code key="n">{box.id}</Code>], ['Połączenie', <Status key="l" tone={box.link.tone}>{box.link.label}</Status>], ['Ostatni kontakt', box.contact], ['Pakiet reguł', <Code key="p">{box.pack}</Code>]]} />
          </Section>
          <Section title="Sieć"><Rows><Row icon={<MapIcon />} label="Mapa sieci" value={f.count(14, DEVICE_FORMS)} href="#/map" /></Rows></Section>
        </>
      }
    >
      <Section title="Konfiguracja">
        <Rows>
          <Row icon={<BellRing />} label="Powiadomienia" value={`${f.count(2, { pl: { one: 'zmiana', few: 'zmiany', many: 'zmian', other: 'zmiany' } })} względem domyślnych`} href={`#/clients/${id}`} />
          <Row icon={<VolumeX />} label="Wyciszenia reguł" value={f.count(5, { pl: { one: 'aktywne', few: 'aktywne', many: 'aktywnych', other: 'aktywnego' } })} href={`#/clients/${id}`} />
          <Row icon={<Waypoints />} label="Źródła syslog" value={f.count(3, { pl: { one: 'adres', few: 'adresy', many: 'adresów', other: 'adresu' } })} href={`#/clients/${id}`} />
          <Row icon={<Tags />} label="Grupa i kod zakładu" value={`${client.group}, ${client.code}`} href={`#/clients/${id}`} />
        </Rows>
      </Section>
    </Page>
  )
}

const revision = (b: Blackbox) => (b.applied === b.desired ? String(b.applied) : `${b.applied}, czeka ${b.desired}`)
const link = (b: Blackbox): CellState => ({ tone: b.link.tone, text: b.link.label })
const BOX_COLUMNS: readonly GridColumn<Blackbox>[] = [
  { header: 'Blackbox', cell: (b) => b.id, code: true, sort: (b) => b.id }, { header: 'Zakład', cell: (b) => clientName(b.client), fill: true, sort: (b) => clientName(b.client) },
  { header: 'Połączenie', cell: link, sort: (b) => b.link.label }, { header: 'Zdrowie', cell: (b) => ({ tone: b.health.tone, text: b.health.label }), sort: (b) => b.health.label },
  { header: 'Rewizja', cell: revision, code: true, yields: true, sort: (b) => b.applied }, { header: 'Pakiet', cell: (b) => b.pack, code: true, yields: true, sort: (b) => b.pack },
  { header: 'Ostatni kontakt', cell: (b) => b.contact, yields: true },
]
/** The open blackbox is in the address, so that the search of the panel can lead to it. */
export function Blackboxes({ openId }: { openId?: string }) {
  const setOpenId = (id?: string) => show(id ? `#/blackboxes/${id}` : '#/blackboxes')
  const [query, setQuery] = useState('')
  const [focus, setFocus] = useState<{ key: string }>()
  const sorted = useSorted(BLACKBOXES.filter((b) => `${b.id} ${clientName(b.client)} ${b.address}`.toLowerCase().includes(query.trim().toLowerCase())), BOX_COLUMNS, { by: 'Połączenie' })
  const { rows } = sorted
  // Also when the field of the list hides it.
  const open = BLACKBOXES.find((b) => b.id === openId)
  return (
    <Workbench
      title="Blackboxy" count={f.number(rows.length)} search={{ label: 'Szukaj blackboxa', value: query, onChange: setQuery }}
      detail={open && (
        <Pane title={open.id} status={<Status tone={open.link.tone}>{open.link.label}</Status>} onClose={() => { setFocus({ key: open.id }); setOpenId(undefined) }}
          actions={[{ label: 'Zmień konfigurację', href: '#/blackboxes' }, { label: 'Pokaż zakład', href: `#/clients/${open.client}` }]}>
          <Section title="Połączenie"><Facts items={[['Ostatni kontakt', open.contact], ['Adres w tunelu', <Code key="t">{open.address}</Code>], ['Adres z internetu', <Code key="e">{open.endpoint}</Code>]]} /></Section>
          <Section title="Konfiguracja"><Facts items={[['Rewizja', <Code key="r">{revision(open)}</Code>], ['Pakiet reguł', <Code key="p">{open.pack}</Code>], ['Wersja agenta', <Code key="v">{open.agent}</Code>]]} /></Section>
          <Section title="Dysk"><Meter label="Zajęte" value={open.disk} max={100} text={f.percent(open.disk)} limits={{ warn: 80, bad: 95 }} /></Section>
        </Pane>
      )}
    >
      <DataGrid
        label="Blackboxy" {...sorted} columns={BOX_COLUMNS} rowKey={(b) => b.id} selected={open?.id} onSelect={(b) => setOpenId(b.id)} focus={focus} empty="Żaden blackbox nie pasuje."
      />
    </Workbench>
  )
}

export function Packs() {
  const [versions, setVersions] = useState<Record<string, string>>({})
  const [checked, setChecked] = useState<ReadonlySet<string>>(new Set())
  const version = (b: Blackbox) => versions[b.id] ?? b.pack
  const picked = BLACKBOXES.filter((b) => checked.has(b.id) && version(b) !== PACK)
  const columns: readonly GridColumn<Blackbox>[] = [
    { header: 'Blackbox', cell: (b) => b.id, code: true, sort: (b) => b.id }, { header: 'Zakład', cell: (b) => clientName(b.client), fill: true, sort: (b) => clientName(b.client) },
    { header: 'Pakiet', cell: (b) => ({ tone: version(b) === PACK ? 'ok' : 'warn', text: version(b) }), sort: version }, { header: 'Połączenie', cell: link, sort: (b) => b.link.label },
  ]
  const sorted = useSorted(BLACKBOXES, columns, { by: 'Pakiet' })
  return (
    <Workbench
      title="Pakiety reguł" count={`najnowszy ${PACK}`}
      notice={<Message tone="off">Zaznacz blackboxy ze starszym pakietem</Message>}
      selection={{ count: checked.size, onClear: () => setChecked(new Set()), actions: picked.length > 0 && (
        <ConfirmButton label={`Wdróż ${PACK} (${f.number(picked.length)})`} danger={false} title={`Wdrożyć pakiet ${PACK}?`} detail={`Zmieni reguły na blackboxach: ${picked.map((b) => b.id).join(', ')}. Wrócić można, wdrażając poprzedni pakiet.`} confirm="Wdróż"
            onConfirm={() => { setVersions({ ...versions, ...Object.fromEntries(picked.map((b) => [b.id, PACK])) }); setChecked(new Set()) }} />
      ) }}
    >
      <DataGrid
        label="Blackboxy" {...sorted} columns={columns} rowKey={(b) => b.id} onSelect={(b) => { const next = new Set(checked); if (!next.delete(b.id)) next.add(b.id); setChecked(next) }} checked={checked} onCheck={setChecked} empty="Nie ma blackboxów."
      />
    </Workbench>
  )
}

export function Search({ alerts }: { alerts: Alert[] }) {
  const [text, setText] = useState('')
  const [client, setClient] = useState('all')
  const [days, setDays] = useState<'7' | '30' | '90'>('90')
  const [found, setFound] = useState<Alert[]>()
  return (
    <Page title="Starsze dane">
      <Form submit="Szukaj" cancelLabel="Wróć do alertów" cancelHref="#/alerts" changed={false} onSubmit={() => setFound(alerts.filter((a) => (client === 'all' || a.client === client) && `${a.title} ${a.host} ${a.address} ${a.rule}`.toLowerCase().includes(text.trim().toLowerCase())))}>
        <TextField label="Czego szukasz" hint="Host, adres IP, numer reguły albo słowo z tytułu" value={text} onChange={setText} />
        <SelectField label="Zakład" value={client} onChange={setClient} options={[{ value: 'all', label: 'Wszystkie zakłady' }, ...CLIENTS.map((c) => ({ value: c.id, label: c.name }))]} />
        <SelectField label="Okres" value={days} onChange={setDays} options={(['7', '30', '90'] as const).map((value) => ({ value, label: f.count(Number(value), DAYS) }))} />
      </Form>
      {found && (
        <Section title={`Wyniki: ${f.number(found.length)}`}>
          <Message tone="warn">Wodociągi Olszyna nie odpowiedziały. Wyniki są niepełne.</Message>
          <DataTable label="Wyniki" rows={found.slice(0, 20)} rowKey={(a) => a.id} empty={{ title: 'Nic nie znaleziono', text: 'Sprawdź pisownię albo wydłuż okres.' }}
            columns={[{ header: 'Alert', cell: (a) => a.title }, { header: 'Ważność', cell: (a) => SEVERITY[a.severity].label }, { header: 'Zakład', cell: (a) => clientName(a.client) }, { header: 'Host', cell: (a) => a.host }, { header: 'Czas', cell: (a) => f.stamp(a.raised) }]} />
        </Section>
      )}
    </Page>
  )
}

export function NotDrawn({ title, text }: { title: string; text: string }) {
  return <Page title={title}><Message tone="off">{text}</Message></Page>
}

export function Look({ theme, setTheme }: { theme: 'system' | 'light' | 'dark'; setTheme: (t: 'system' | 'light' | 'dark') => void }) {
  return (
    <Page title="Wygląd">
      <Section title="Ekran"><Rows><Row label="Motyw" control={<Select label="Motyw" value={theme} onChange={setTheme} options={[{ value: 'system', label: 'Jak w systemie' }, { value: 'light', label: 'Jasny' }, { value: 'dark', label: 'Ciemny' }]} />} /></Rows></Section>
    </Page>
  )
}
