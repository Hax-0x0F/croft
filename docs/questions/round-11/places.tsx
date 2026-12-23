// Question 3: one panel serves several homes or shops. Where a person sees which one it is, and changes it.
import { Dialog } from '@base-ui/react/dialog'
import { Menu } from '@base-ui/react/menu'
import { Check, ChevronsUpDown, House, Layers, Store, X } from 'lucide-react'
import { useLayoutEffect, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { DataGrid, DataTable, Page, Row, Rows, Section, Status, Workbench, type Cell, type CellState } from '../../../src'
import { useMedia, usePhone } from '../../../src/screen'
import { navOf, problems, useActs, useSaid, Win, type Kind, type Props } from './shared'

type Place = { id: string; name: string }
type Thing = { place: string; name: string; state: CellState; when: string }
type Kit = { kind: Kind; all: string; one: string; icon: typeof House; places: readonly Place[]; list: string; thing: string; things: readonly Thing[]; events: readonly (readonly [place: string, what: string, when: string])[]; well: string; /** The worst thing of a place, as the sentence of Start. */ worst: Readonly<Record<string, string>> }
const t = (place: string, name: string, when: string, state?: CellState): Thing => ({ place, name, when, state: state ?? { tone: 'ok', text: 'Działa' } })
const o = (place: string, name: string, when: string, state?: CellState): Thing => ({ place, name, when, state: state ?? { tone: 'ok', text: 'Gotowe' } })
const LONG = 'Mieszkanie po babci w Nowym Targu'
const KITS: Record<'a' | 'b', Kit> = {
  a: {
    kind: 'home', all: 'Wszystkie domy', one: 'Dom', icon: House, list: 'Urządzenia', thing: 'Urządzenie', well: 'Wszystko działa', worst: { j: 'Czujnik zalania nie odpowiada', r: 'W piecu spada ciśnienie' },
    places: [{ id: 'm', name: 'Mieszkanie' }, { id: 'j', name: 'Domek nad jeziorem' }, { id: 'r', name: 'Dom rodziców' }],
    things: [
      t('j', 'Czujnik zalania', '06:12', { tone: 'bad', text: 'Nie odpowiada' }), t('j', 'Czujnik dymu', '09:40', { tone: 'warn', text: 'Słaba bateria' }), t('j', 'Pompa wody', '09:41'), t('j', 'Termostat', '09:40'), t('j', 'Kamera przy bramie', '09:41'),
      t('m', 'Lampa w salonie', '09:41'), t('m', 'Roleta w sypialni', '09:38'), t('m', 'Termostat', '09:40'), t('m', 'Zmywarka', '09:41'),
      t('r', 'Piec', '09:39', { tone: 'warn', text: 'Niskie ciśnienie' }), t('r', 'Dzwonek', '09:41'), t('r', 'Lampa na ganku', '09:41'),
    ],
    events: [['j', 'Czujnik zalania przestał odpowiadać', '06:12'], ['r', 'Ciśnienie w piecu spadło poniżej 1 bara', '05:50'], ['m', 'Zmywarka skończyła program', '05:31'], ['j', 'Czujnik dymu: zostało 9 % baterii', '02:14'], ['j', 'Brama otwarta i zamknięta', 'wczoraj'], ['m', 'Roleta w sypialni zasunięta', 'wczoraj'], ['r', 'Ktoś zadzwonił do drzwi', 'wczoraj']],
  },
  b: {
    kind: 'shops', all: 'Wszystkie sklepy', one: 'Sklep', icon: Store, list: 'Zamówienia', thing: 'Zamówienie', well: 'Wszystko gotowe', worst: { j: 'Tort na 20 osób jest spóźniony', r: 'Kanapki są spóźnione' },
    places: [{ id: 'm', name: 'Rynek 4' }, { id: 'j', name: 'Galeria Północ' }, { id: 'r', name: 'Dworcowa 12' }, { id: 'x', name: 'Osiedle Zachód' }, { id: 'y', name: 'Targowa 7' }],
    things: [
      o('j', 'Tort na 20 osób', '11:00', { tone: 'bad', text: 'Spóźnione' }), o('j', 'Bułki, 80 sztuk', '10:30', { tone: 'warn', text: 'W piecu' }), o('j', 'Chleb żytni, 12 sztuk', '10:00'), o('j', 'Drożdżówki, 30 sztuk', '09:30'),
      o('m', 'Chleb pszenny, 40 sztuk', '10:00'), o('m', 'Rogale, 24 sztuki', '09:30'), o('r', 'Kanapki, 15 sztuk', '11:30', { tone: 'bad', text: 'Spóźnione' }), o('r', 'Bagietki, 20 sztuk', '10:15'), o('x', 'Chałka, 6 sztuk', '10:00'), o('y', 'Pączki, 60 sztuk', '09:00'),
    ],
    events: [['j', 'Tort na 20 osób nie wyjechał o czasie', '11:02'], ['r', 'Zabrakło sera do kanapek', '10:41'], ['m', 'Dostawa mąki przyjęta', '07:20'], ['y', 'Pączki wydane', '09:04'], ['x', 'Piec wyczyszczony', 'wczoraj']],
  },
}
const wrong = (x: Thing) => x.state.tone === 'bad' || x.state.tone === 'warn'
const count = (kit: Kit, place?: string): CellState | undefined => {
  const all = kit.things.filter((x) => wrong(x) && (!place || x.place === place))
  return all.length ? { tone: all.some((x) => x.state.tone === 'bad') ? 'bad' : 'warn', text: problems(all.length) } : undefined
}

type SwitchProps = { kit: Kit; places: readonly Place[]; value: string; onChange: (id: string) => void }
/** The switch: a button that says the place, and the list of places. `look` is where it stands. */
function Switch({ kit, places, value, onChange, look }: SwitchProps & { look: 'side' | 'icon' | 'bar' | 'over' }) {
  const phone = usePhone()
  const [open, setOpen] = useState(false)
  const Icon = value === 'all' ? Layers : kit.icon
  const name = value === 'all' ? kit.all : places.find((x) => x.id === value)!.name
  const options = [{ id: 'all', name: kit.all }, ...places]
  const face = <><span className="p-icon" aria-hidden="true"><Icon size={look === 'over' ? 16 : 18} /></span>{look !== 'icon' && <span className="p-name">{name}</span>}{look !== 'bar' && look !== 'icon' && <ChevronsUpDown size={16} aria-hidden />}</>
  const label = `${kit.one}: ${name}. Zmień`
  const line = (x: Place) => {
    const state = count(kit, x.id === 'all' ? undefined : x.id)
    const Mark = x.id === 'all' ? Layers : kit.icon
    return <><Mark size={18} aria-hidden /><span className="p-name">{x.name}</span>{state && x.id !== 'all' && <Status tone={state.tone}>{state.text}</Status>}<span className="p-check">{x.id === value && <Check size={16} aria-hidden />}</span></>
  }
  if (phone) return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger className="p-switch" data-look={look} aria-label={label}>{face}</Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Backdrop className="croft-backdrop" />
        <Dialog.Popup className="croft-sheet croft-places p-sheet">
          <header><Dialog.Title>{kit.one}</Dialog.Title><Dialog.Close className="croft-icon" aria-label="Zamknij"><X size={18} aria-hidden /></Dialog.Close></header>
          <div><div className="p-list">{options.map((x) => <button key={x.id} type="button" aria-pressed={x.id === value} onClick={() => { onChange(x.id); setOpen(false) }}>{line(x)}</button>)}</div></div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  )
  return (
    <Menu.Root>
      <Menu.Trigger className="p-switch" data-look={look} aria-label={label}>{face}</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner side={look === 'icon' ? 'right' : 'bottom'} align="start" sideOffset={6}>
          <Menu.Popup className="croft-popup p-popup">
            <Menu.RadioGroup value={value} onValueChange={(x) => onChange(x as string)}>
              {options.map((x) => <Menu.RadioItem key={x.id} value={x.id} closeOnClick className="croft-item">{line(x)}</Menu.RadioItem>)}
            </Menu.RadioGroup>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  )
}
/** The library has no place for the switch in its menu, so the sample makes one. */
function InMenu({ phone, children }: { phone: boolean; children: ReactNode }) {
  const [host, setHost] = useState<HTMLElement>()
  useLayoutEffect(() => {
    const el = document.createElement('div')
    el.className = 'p-host'
    if (phone) document.querySelector('.croft-nav')!.prepend(el)
    else document.querySelector('.croft-brand')!.after(el)
    setHost(el)
    return () => el.remove()
  }, [phone])
  return host && createPortal(children, host)
}

export function Places({ v, p }: Props) {
  const kit = KITS[p === 'b' ? 'b' : 'a']
  const phone = usePhone()
  const narrow = useMedia('(width < 1100px)')
  const [place, setPlace] = useState('j')
  const [screen, setScreen] = useState(1)
  const [long, setLong] = useState(false)
  // Running work puts a fourth button into the corner, and on a phone it takes the room of the switch.
  const [busy, setBusy] = useState(false)
  const [said, say] = useSaid()
  const places = long ? kit.places.map((x) => (x.id === 'j' ? { ...x, name: LONG } : x)) : kit.places
  const nameOf = (id: string) => places.find((x) => x.id === id)!.name
  const all = place === 'all'
  const acts = useActs([['j', kit.kind === 'home' ? 'Jeden dom' : 'Jeden sklep'], ['all', kit.all], ['long', 'Długa nazwa'], ['work', busy ? 'Koniec pracy' : 'Trwa praca']], (id) => { if (id === 'work') { setBusy(!busy); return } setLong(id === 'long'); setPlace(id === 'all' ? 'all' : 'j') })
  const mine = kit.things.filter((x) => all || x.place === place)
  const events = kit.events.filter((x) => all || x[0] === place)
  const bad = mine.filter(wrong)
  const menu = v === 1
  const nav = navOf(kit.kind)
  // The switch takes one of the five places of the bar, so the fourth screen goes to "Więcej".
  const tucked = menu && phone
  const items = tucked ? [{ label: nav[3].label, icon: nav[3].icon, href: nav[3].href }] : undefined
  const change = (id: string) => { setPlace(id); say(undefined) }
  const choose = <Switch kit={kit} places={places} value={place} onChange={change} look={!menu ? 'over' : phone ? 'bar' : narrow ? 'icon' : 'side'} />

  const placeColumn = { header: kit.one, cell: (x: Thing): Cell => nameOf(x.place) }
  const state = { header: 'Stan', cell: (x: Thing): Cell => x.state }
  const when = { header: kit.kind === 'home' ? 'Ostatnio' : 'Odbiór', cell: (x: Thing): Cell => x.when, numeric: true }
  const first = bad.toSorted((a, b) => Number(b.state.tone === 'bad') - Number(a.state.tone === 'bad'))[0]
  const worst = first ? kit.worst[first.place] : ''
  return (
    <Win kind={kit.kind} here={screen} nav={tucked ? nav.slice(0, 3) : nav} items={items}
      go={(href) => { const i = Number(href.slice(1)); if (!(i < 3)) return false; setScreen(i); return true }}
      work={busy ? [{ id: 'w', label: kit.kind === 'home' ? 'Aktualizacja pompy wody' : 'Raport z tygodnia', percent: 40, note: 'Jeszcze 3 min', onStop: () => setBusy(false) }] : undefined}
      search={kit.things.map((x, i) => ({ id: String(i), kind: kit.list, name: x.name, note: nameOf(x.place), href: '#1' }))}
      notices={bad.map((x, i) => ({ id: String(i), tone: x.state.tone as 'bad' | 'warn', text: `${x.name}: ${x.state.text.toLowerCase()}`, note: all ? nameOf(x.place) : undefined, href: '#1' }))}
      help={[{ title: kit.one, text: 'Menu i ekrany są te same w każdym miejscu, zmieniają się tylko dane.' }]}>
      {menu && <InMenu phone={phone}>{choose}</InMenu>}
      <div className={menu ? undefined : 'p-over'} data-bench={screen === 2 || undefined}>
        {!menu && <div className="p-line">{choose}</div>}
        {screen === 0 && (
          <Page state={first ? { tone: first.state.tone, title: all ? `${nameOf(first.place)}: ${worst[0].toLowerCase()}${worst.slice(1)}` : worst } : { tone: 'ok', title: kit.well }}>
            {all ? (
              <Section title={kit.kind === 'home' ? 'Domy' : 'Sklepy'}><Rows>{places.map((x) => { const c = count(kit, x.id); return <Row key={x.id} label={x.name} onPress={() => change(x.id)} value={<Status tone={c?.tone ?? 'ok'}>{c?.text ?? kit.well}</Status>} /> })}</Rows></Section>
            ) : (
              <Section title={kit.list}><Rows>{mine.map((x) => <Row key={x.name} label={x.name} value={<Status tone={x.state.tone}>{x.state.text}</Status>} />)}</Rows></Section>
            )}
          </Page>
        )}
        {screen === 1 && (
          <Page title={kit.list} action={{ label: 'Dodaj', onPress: () => say('To próbka: nie ma tu formularza.') }}>
            <DataTable label={kit.list} rows={mine} rowKey={(x) => x.place + x.name} empty={{ title: 'Nic tu nie ma.' }}
              columns={all ? [{ header: kit.thing, cell: (x) => x.name }, placeColumn, state, when] : [{ header: kit.thing, cell: (x) => x.name }, state, when]} />
          </Page>
        )}
        {screen === 2 && (
          <Workbench title="Zdarzenia" count={String(events.length)}>
            <DataGrid label="Zdarzenia" rows={events} rowKey={(x) => x[1]} empty="Nic się nie wydarzyło." onSelect={(x) => say(`To próbka: „${x[1]}” nie ma tu szczegółów.`)}
              columns={[{ header: 'Zdarzenie', cell: (x) => x[1], fill: true }, ...(all ? [{ header: kit.one, cell: (x: (typeof events)[number]) => nameOf(x[0]) }] : []), { header: 'Kiedy', cell: (x) => x[2], phone: 'end' as const }]} />
          </Workbench>
        )}
      </div>
      {said}{acts}
    </Win>
  )
}
