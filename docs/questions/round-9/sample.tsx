// The live versions of round 9. One version of one question from the library. All data is made up.
import { Dialog } from '@base-ui/react/dialog'
import {
  Bot, Check, ChevronLeft, ClipboardList, Copy, Database, Eye, EyeOff, HardDrive, History, Layers, ListChecks, LoaderCircle, Lock, Package, RefreshCw,
  Settings as Cog, ShieldCheck, Trash2, Upload, UserRound, Users, X,
} from 'lucide-react'
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { createRoot } from 'react-dom/client'
import {
  Button, CheckboxField, CroftProvider, DataGrid, DataTable, EditPane, Facts, Form, Message, Meter, MissingPage, Page, Row, Rows, SearchField, Section,
  Select, SelectField, Shell, SignIn, Status, Switch, TextField, Toast, Workbench, Menu,
  type GridColumn,
} from '../../../src'
import { Glyph } from '../../../src/content'
import { useMedia } from '../../../src/screen'
import { Tipped } from '../../../src/tip'
import { DEVICES, gb } from '../../../demo/backups'
import { at, clock, HOURS, NOW, WEEK } from '../../../demo/shared'
import { ARCHIVE, PEOPLE, TASKS } from '../../../demo/tasks/data'

type Panel = 'a' | 'b'
type Props = { v: number; p: Panel }

// ---- shared helpers

/** Waits like a server does. */
function useLater() {
  const [busy, setBusy] = useState(false)
  return [busy, (then: () => void, ms = 900) => { setBusy(true); setTimeout(() => { setBusy(false); then() }, ms) }] as const
}
/** A short word about a press that has no screen in a sample. */
function useSaid() {
  const [said, say] = useState<string>()
  return [said && <Toast onClose={() => say(undefined)}>{said}</Toast>, say] as const
}
type Act = readonly [id: string, label: string]
/** Small buttons under the drawn screen. The page draws them; a sample opened alone draws them itself. */
function useActs(acts: readonly Act[], run: (id: string) => void) {
  const latest = useRef(run)
  useEffect(() => { latest.current = run })
  const key = JSON.stringify(acts)
  useEffect(() => { if (parent !== window) parent.postMessage({ acts: JSON.parse(key) }, location.origin) }, [key])
  useEffect(() => {
    const hear = (e: MessageEvent) => { if (e.origin === location.origin && typeof e.data?.act === 'string') latest.current(e.data.act) }
    addEventListener('message', hear)
    return () => removeEventListener('message', hear)
  }, [])
  return parent === window && acts.length > 0
    ? createPortal(<div className="acts">{acts.map(([id, label]) => <button type="button" key={id} onClick={() => run(id)}>{label}</button>)}</div>, document.body)
    : null
}
const primary = (label: string, onPress: () => void, busy?: boolean) => (
  <button type="button" className="croft-button" data-kind="primary" onClick={onPress} disabled={busy}>{busy && <LoaderCircle className="croft-turning" size={16} aria-hidden />}{label}</button>
)

// ---- a window of a panel
const NAV = {
  copies: { name: 'Kopie', logo: <Database size={20} aria-hidden />, items: [['Stan', ShieldCheck], ['Urządzenia', HardDrive], ['Kopie', Layers], ['Ustawienia', Cog]] },
  robot: { name: 'Odkurzacz', logo: <Bot size={20} aria-hidden />, items: [['Mapa', Bot], ['Plany', ListChecks], ['Historia', History], ['Ustawienia', Cog]] },
  tasks: { name: 'Zadania', logo: <ListChecks size={20} aria-hidden />, items: [['Moje', UserRound], ['Zadania', ListChecks], ['Osoby', Users], ['Ustawienia', Cog]] },
  orders: { name: 'Zamówienia', logo: <Package size={20} aria-hidden />, items: [['Stan', ShieldCheck], ['Zamówienia', ClipboardList], ['Magazyn', Package], ['Ustawienia', Cog]] },
} as const
type Kind = keyof typeof NAV
type WinProps = {
  kind: Kind; here: number; hidden?: number; who?: readonly [name: string, role: string]
  lost?: { since: string; onRetry: () => void; busy?: boolean }
  /** Takes a press on a link and says whether it did something with it. */
  onLink?: (href: string) => boolean
  children: ReactNode
}
function Win({ kind, here, hidden, who = ['Anna Lis', 'Administrator'], lost, onLink, children }: WinProps) {
  const s = NAV[kind]
  const [said, say] = useSaid()
  const items = s.items.map(([label, Icon], i) => ({ href: `#${i}`, label, icon: <Icon size={20} aria-hidden /> })).filter((_, i) => i !== hidden)
  return (
    // The links of a sample lead nowhere.
    <div onClickCapture={(e) => {
      const link = (e.target as Element).closest('a[href]')
      if (!link) return
      e.preventDefault()
      if (!onLink?.(link.getAttribute('href')!)) say(`To próbka: „${link.textContent || link.getAttribute('aria-label')}” nie ma tu ekranu.`)
    }}>
      <Shell name={s.name} logo={s.logo} current={`#${here}`} nav={items as unknown as [typeof items[number]]} notices={[]} lost={lost}
        account={{ name: who[0], role: who[1], items: [{ label: 'Wyloguj', onPress: () => say('To próbka: konta nie ma.') }] }}>
        {children}
      </Shell>
      {said}
    </div>
  )
}

// ---- 1. how old the data is
function Age({ v }: Props) {
  const [old, setOld] = useState(false)
  const [time, setTime] = useState('09:58')
  const [lost, setLost] = useState(false)
  const [busy, later] = useLater()
  const [corner, setCorner] = useState<Element>()
  useLayoutEffect(() => { if (v === 3) setCorner(document.querySelector('.croft-corner') ?? undefined) }, [v])
  const fresh = () => later(() => { setOld(false); setLost(false); setTime('10:00') }, 1100)
  const shown = old ? '07:40' : time
  const acts = useActs([
    old ? ['fresh', 'Pokaż świeże dane'] : ['old', 'Pokaż stare dane'],
    ...(v === 1 ? [['lost', lost ? 'Przywróć połączenie' : 'Pokaż brak połączenia'] as Act] : []),
  ], (id) => { if (id === 'lost') { setLost(!lost); setOld(!lost) } else { setOld(id === 'old'); if (id === 'fresh') setTime('09:58') } })
  const spin = <LoaderCircle className="croft-turning" size={14} aria-hidden />
  const line = () => {
    if (v === 2 && !old) return <p className="age">{busy ? <>{spin}Odświeżam</> : <><span>Stan z {shown}</span><button type="button" className="croft-link-button" onClick={fresh}>Odśwież</button></>}</p>
    if ((v === 2 || v === 4) && old) return (
      <p className="age" data-tone="warn"><Glyph tone="warn" /><span>Stan z {shown}. Od 2 godzin nie przyszły nowe dane.</span><Button label="Odśwież" busy={busy} onPress={fresh} /></p>
    )
    return null
  }
  // Old data looks better than it is: the office computer fell behind after 07:40.
  const numbers = [[old ? '4 z 4' : '3 z 4', 'z aktualną kopią'], [old ? '12' : '14', 'kopii w tym tygodniu']]
  const corn = corner && createPortal(
    <Tipped text={`Stan z ${shown}. Naciśnij, aby odświeżyć.`}>
      <button type="button" className="croft-icon age-corner" data-old={old || undefined} style={{ order: -1 }} aria-label={`Odśwież. Stan z ${shown}`} onClick={fresh}>
        {old && !busy && <span>z {shown}</span>}{busy ? <LoaderCircle className="croft-turning" size={20} aria-hidden /> : <RefreshCw size={20} aria-hidden />}
      </button>
    </Tipped>, corner,
  )
  /** A group that is measured on its own, once an hour. */
  const diskTime = old ? '06:00' : '09:00'
  const own = v === 2 || v === 3 || (v === 4 && old)
  return (
    <Win kind="copies" here={0} lost={lost ? { since: '07:40', onRetry: fresh, busy } : undefined}>
      <div className="croft-page">
        <header className="croft-head"><div className="croft-title"><h1>Stan</h1>{line()}</div></header>
        <div className="croft-highlights" data-count="2">{numbers.map(([value, label]) => <div key={label} className="croft-highlight"><div className="croft-figure"><strong>{value}</strong><span>{label}</span></div></div>)}</div>
        <Section title="Urządzenia">
          <Rows>
            {DEVICES.slice(0, 3).map((d) => <Row key={d.id} label={d.name} value={d.id === 'desktop' && !old ? <Status tone="warn">Zaległa</Status> : 'Aktualna'} />)}
          </Rows>
        </Section>
        <section className="croft-section" aria-labelledby="disk">
          <h2 id="disk" className="timed">Miejsce na dysku{own && <small>{v === 4 || old ? <><Glyph tone="warn" />z {diskTime}</> : <>z {diskTime}</>}</small>}</h2>
          <div><Meter label="Dysk kopii" value={1784} max={4000} text="1,8 TB z 4 TB" limits={{ warn: 80, bad: 95 }} /></div>
        </section>
      </div>
      {corn}{acts}
    </Win>
  )
}

// ---- 2. a short form
type Device = { name: string; address: string }
function Short({ v, p }: Props) {
  const [rows, setRows] = useState<readonly Device[]>(DEVICES.slice(0, 4))
  const [open, setOpen] = useState(true)
  const EMPTY = { name: '', address: '', repeat: 'daily', hour: '22', keep: '90', folder: '' }
  const [draft, setDraft] = useState(EMPTY)
  const [sent, setSent] = useState(false)
  const [said, say] = useSaid()
  // The column of the library says "Zapisz". A new thing would say "Dodaj", so the sample writes that.
  useEffect(() => { const b = document.querySelector('.croft-panel-foot [type=submit]'); if (b) b.textContent = 'Dodaj' }, [open])
  const set = (change: Partial<typeof EMPTY>) => setDraft({ ...draft, ...change })
  const changed = JSON.stringify(draft) !== JSON.stringify(EMPTY)
  const close = () => { setOpen(false); setDraft(EMPTY); setSent(false) }
  const save = () => {
    setSent(true)
    if (!draft.name.trim() || !draft.address.trim()) return
    setRows([...rows, { name: draft.name, address: draft.address }])
    close()
    say(`Dodano „${draft.name}”.`)
  }
  const fields = (
    <>
      <TextField label="Nazwa" value={draft.name} onChange={(name) => set({ name })} error={sent && !draft.name.trim() ? 'Wpisz nazwę.' : undefined} />
      <TextField label="Adres" value={draft.address} onChange={(address) => set({ address })} error={sent && !draft.address.trim() ? 'Wpisz adres, np. 192.0.2.50.' : undefined} />
      {p === 'b' && (
        <>
          <SelectField label="Jak często" value={draft.repeat} onChange={(repeat) => set({ repeat })} options={[{ value: 'daily', label: 'Codziennie' }, { value: 'work', label: 'W dni robocze' }, { value: 'weekly', label: 'W niedziele' }]} />
          <SelectField label="Godzina" value={draft.hour} onChange={(hour) => set({ hour })} options={HOURS} />
          <SelectField label="Trzymaj" value={draft.keep} onChange={(keep) => set({ keep })} options={[{ value: '30', label: '30 dni' }, { value: '90', label: '90 dni' }, { value: '365', label: 'Rok' }]} />
          <TextField label="Folder" value={draft.folder} onChange={(folder) => set({ folder })} />
        </>
      )}
    </>
  )
  const list = (
    <Page title="Urządzenia" action={{ label: 'Dodaj urządzenie', onPress: () => setOpen(true) }}>
      <DataTable label="Urządzenia" rows={rows} rowKey={(d) => d.name} empty={{ title: 'Nie ma urządzeń' }}
        columns={[{ header: 'Nazwa', cell: (d) => d.name }, { header: 'Adres', cell: (d) => d.address, code: true }]} />
    </Page>
  )
  return (
    <Win kind="copies" here={1} onLink={(href) => { if (href === '#list') { close(); return true } return false }}>
      {v === 1 && open ? (
        <Page title="Nowe urządzenie" back={{ href: '#list', label: 'Urządzenia' }}>
          <Form submit="Dodaj urządzenie" cancelHref="#list" changed={changed} onSubmit={save}>{fields}</Form>
        </Page>
      ) : list}
      {v === 2 && open && <EditPane title="Nowe urządzenie" changed={changed} onSave={save} onClose={close}>{fields}</EditPane>}
      <Dialog.Root open={v === 3 && open} onOpenChange={(next) => { if (!next) close() }}>
        <Dialog.Portal>
          <Dialog.Backdrop className="croft-backdrop" />
          <Dialog.Popup className="croft-dialog tall" initialFocus={false}>
            <Dialog.Title>Nowe urządzenie</Dialog.Title>
            <form noValidate className="stack" onSubmit={(e) => { e.preventDefault(); save() }}>
              {fields}
              <div className="croft-actions"><Dialog.Close className="croft-button">Anuluj</Dialog.Close><button type="submit" className="croft-button" data-kind="primary">Dodaj</button></div>
            </form>
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>
      {said}
    </Win>
  )
}

// ---- 3. rows of fields that repeat
type Item = { id: number; name: string; qty: string; price: string }
const ITEMS: readonly Item[] = [
  { id: 1, name: 'Namiot 3 × 6 m', qty: '2', price: '450' }, { id: 2, name: 'Stół składany', qty: '8', price: '35' }, { id: 3, name: 'Ławka', qty: '', price: '20' },
]
const wrong = (x: Item) => ({
  name: x.name.trim() ? undefined : 'Wpisz, co zamawiasz.',
  qty: Number(x.qty) > 0 ? undefined : 'Wpisz ilość.',
  price: x.price === '' || Number(x.price) >= 0 ? undefined : 'Cena nie może być ujemna.',
})
function RepeatRows({ v }: Props) {
  const [rows, setRows] = useState<readonly Item[]>(ITEMS)
  const [sent, setSent] = useState(false)
  const [gone, setGone] = useState<{ row: Item; at: number }>()
  const [open, setOpen] = useState<number>()
  const [next, setNext] = useState(4)
  const [said, say] = useSaid()
  const root = useRef<HTMLDivElement>(null)
  const set = (id: number, change: Partial<Item>) => setRows(rows.map((r) => (r.id === id ? { ...r, ...change } : r)))
  const add = () => {
    setRows([...rows, { id: next, name: '', qty: '1', price: '' }]); setOpen(next); setNext(next + 1)
    setTimeout(() => root.current?.querySelector<HTMLInputElement>(`[data-row="${next}"] input`)?.focus(), 50)
  }
  const remove = (row: Item) => { setGone({ row, at: rows.indexOf(row) }); setRows(rows.filter((r) => r !== row)) }
  const undo = () => { if (gone) setRows(rows.toSpliced(gone.at, 0, gone.row)); setGone(undefined) }
  const save = () => {
    setSent(true)
    const first = rows.find((r) => Object.values(wrong(r)).some(Boolean))
    if (first) setOpen(first.id)
    else say('Zapisano zamówienie.')
  }
  const error = (r: Item, key: 'name' | 'qty' | 'price') => (sent ? wrong(r)[key] : undefined)
  const trash = (r: Item) => (
    <Tipped text="Usuń pozycję"><button type="button" className="croft-icon" aria-label={`Usuń: ${r.name || 'pusta pozycja'}`} onClick={() => remove(r)}><Trash2 size={16} aria-hidden /></button></Tipped>
  )
  const fieldsOf = (r: Item) => (
    <>
      <TextField label="Rzecz" value={r.name} onChange={(name) => set(r.id, { name })} error={error(r, 'name')} />
      <TextField label="Ilość" type="number" value={r.qty} onChange={(qty) => set(r.id, { qty })} error={error(r, 'qty')} />
      <TextField label="Cena, zł" type="number" value={r.price} onChange={(price) => set(r.id, { price })} error={error(r, 'price')} />
    </>
  )
  const body = () => {
    if (v === 1) return (
      <div className="rowsof">
        {rows.map((r) => <div key={r.id} data-row={r.id} className="rowof">{fieldsOf(r)}{trash(r)}</div>)}
      </div>
    )
    if (v === 2) return (
      <table className="edits">
        <thead><tr><th scope="col">Rzecz</th><th scope="col">Ilość</th><th scope="col">Cena, zł</th><th scope="col"><span className="croft-only">Usuń</span></th></tr></thead>
        <tbody>
          {rows.map((r) => {
            const why = sent ? Object.values(wrong(r)).find(Boolean) : undefined
            const cell = (key: 'name' | 'qty' | 'price', label: string) => (
              <td data-bad={error(r, key) ? '' : undefined}><input aria-label={`${label}, ${r.name || 'nowa pozycja'}`} aria-invalid={!!error(r, key)} inputMode={key === 'name' ? undefined : 'numeric'} value={r[key]} onChange={(e) => set(r.id, { [key]: e.target.value })} /></td>
            )
            return [
              <tr key={r.id} data-row={r.id}>{cell('name', 'Rzecz')}{cell('qty', 'Ilość')}{cell('price', 'Cena')}<td>{trash(r)}</td></tr>,
              why && <tr key={`${r.id}-why`} className="why-row"><td colSpan={4}><span className="croft-error" role="alert">{why}</span></td></tr>,
            ]
          })}
        </tbody>
      </table>
    )
    return (
      <ul className="opens">
        {rows.map((r) => {
          const is = open === r.id
          const bad = sent && Object.values(wrong(r)).some(Boolean)
          return (
            <li key={r.id} data-row={r.id}>
              <button type="button" aria-expanded={is} onClick={() => setOpen(is ? undefined : r.id)}>
                <span>{r.name || 'Nowa pozycja'}</span>
                {bad ? <span className="croft-status" data-tone="bad">Brak ilości</span> : <span className="muted">{r.qty || '–'} × {r.price || '–'} zł</span>}
              </button>
              {is && <div className="openfields">{fieldsOf(r)}<div><Button label="Usuń pozycję" danger onPress={() => remove(r)} /></div></div>}
            </li>
          )
        })}
      </ul>
    )
  }
  return (
    <Win kind="orders" here={1}>
      <div ref={root}>
        <Page title="Zamówienie na festyn" back={{ href: '#list', label: 'Zamówienia' }}>
          <Form submit="Zapisz zamówienie" cancelHref="#list" changed={false} onSubmit={save}>
            {body()}
            <div><Button label="Dodaj pozycję" onPress={add} /></div>
          </Form>
        </Page>
      </div>
      {gone && <Toast action={{ label: 'Cofnij', onPress: undo }} onClose={() => setGone(undefined)}>{`Usunięto „${gone.row.name || 'pustą pozycję'}”.`}</Toast>}
      {said}
    </Win>
  )
}

// ---- 4. a time that repeats
type Plan = { how: 'daily' | 'work' | 'sunday' | 'chosen' | 'hours'; days: readonly string[]; hour: string; every: string }
const HOW = [
  { value: 'daily', label: 'Codziennie' }, { value: 'work', label: 'W dni robocze' }, { value: 'sunday', label: 'W niedziele' }, { value: 'chosen', label: 'W wybrane dni' }, { value: 'hours', label: 'Co kilka godzin' },
] as const
const EVERY = [{ value: '2', label: '2 godziny' }, { value: '4', label: '4 godziny' }, { value: '6', label: '6 godzin' }, { value: '12', label: '12 godzin' }]
const DAYS = { daily: ['0', '1', '2', '3', '4', '5', '6'], work: ['1', '2', '3', '4', '5'], sunday: ['0'] }
const DAY_NAMES = ['niedziela', 'poniedziałek', 'wtorek', 'środa', 'czwartek', 'piątek', 'sobota']
/** The next run after now, on the clock of the place where it runs. `ahead` is how much later our clock is. */
function nextRun(p: Plan, ahead: number) {
  const now = new Date(NOW.getTime() - ahead * 3_600_000)
  if (p.how === 'hours') {
    const every = Number(p.every)
    return at(0, Math.floor(now.getHours() / every) * every + every)
  }
  const days = p.how === 'chosen' ? p.days : DAYS[p.how]
  return Array.from({ length: 8 }, (_, i) => at(i, Number(p.hour))).find((d) => d > now && days.includes(String(d.getDay())))
}
function nextText(p: Plan, ahead: number) {
  const d = nextRun(p, ahead)
  if (!d) return 'Nie wybrano dnia, więc kopia się nie uruchomi.'
  const day = d.getDate() === NOW.getDate() ? 'dziś' : d.getDate() === NOW.getDate() + 1 ? 'jutro' : DAY_NAMES[d.getDay()]
  const ours = new Date(d.getTime() + ahead * 3_600_000)
  return `Następna kopia: ${day}, ${clock(d)}${ahead ? ` czasu londyńskiego, u Ciebie ${clock(ours)}` : ''}.`
}
function Repeats({ v, p }: Props) {
  const ahead = p === 'b' ? 1 : 0
  const [plan, setPlan] = useState<Plan>({ how: 'work', days: ['1', '4'], hour: '22', every: '6' })
  const [other, setOther] = useState(false)
  const [said, say] = useSaid()
  const set = (change: Partial<Plan>) => setPlan({ ...plan, ...change })
  const days = plan.how === 'chosen' && <CheckboxField label="Dni" values={plan.days} onChange={(d) => set({ days: d })} options={WEEK} />
  const fields = (
    <>
      <SelectField label="Powtarzaj" value={plan.how} onChange={(how) => set({ how })} options={HOW} />
      {days}
      {plan.how === 'hours'
        ? <SelectField label="Co ile" value={plan.every} onChange={(every) => set({ every })} options={EVERY} />
        : <SelectField label="Godzina" value={plan.hour} onChange={(hour) => set({ hour })} options={HOURS} />}
    </>
  )
  const PRESETS: readonly (readonly [string, Partial<Plan>])[] = [
    ['W dni robocze o 22:00', { how: 'work', hour: '22' }], ['Codziennie o 22:00', { how: 'daily', hour: '22' }], ['W niedziele o 22:00', { how: 'sunday', hour: '22' }], ['Co 6 godzin', { how: 'hours', every: '6' }],
  ]
  const chosen = other ? -1 : PRESETS.findIndex(([, c]) => Object.entries(c).every(([k, x]) => plan[k as keyof Plan] === x))
  const radio = (label: string, checked: boolean, pick: () => void) => (
    <label key={label} className="radio"><input type="radio" name="preset" checked={checked} onChange={pick} />{label}</label>
  )
  const form = () => {
    if (v === 1) return fields
    if (v === 2) return (
      <>
        <div className="sentence">
          <span>Rób kopię</span>
          <Select label="Jak często" value={plan.how} onChange={(how) => set({ how })} options={HOW.map((h) => ({ value: h.value, label: h.label.toLowerCase() }))} />
          {plan.how === 'hours'
            ? <><span>co</span><Select label="Co ile" value={plan.every} onChange={(every) => set({ every })} options={EVERY} /></>
            : <><span>o</span><Select label="Godzina" value={plan.hour} onChange={(hour) => set({ hour })} options={HOURS} /></>}
        </div>
        {days}
      </>
    )
    return (
      <>
        <fieldset className="radios">
          <legend className="croft-label">Rób kopię</legend>
          {PRESETS.map(([label, c], i) => radio(label, chosen === i, () => { setOther(false); set(c) }))}
          {radio('Inaczej…', chosen === -1, () => setOther(true))}
        </fieldset>
        {chosen === -1 && fields}
      </>
    )
  }
  return (
    <main className="croft-main part">
      <Page title={p === 'b' ? 'Serwer w Londynie' : 'Laptop Ani'} back={{ href: '#list', label: 'Urządzenia' }}>
        <div onClickCapture={(e) => { if ((e.target as Element).closest('a')) e.preventDefault() }}>
          <Form submit="Zapisz plan" cancelHref="#list" changed={false} onSubmit={() => say('Zapisano plan.')}>
            {form()}
            <p className="next" role="status">{nextText(plan, ahead)}</p>
          </Form>
        </div>
      </Page>
      {said}
    </main>
  )
}

// ---- 5. a file, and the export of a list
type Added = { name: string; size: string; percent: number }
const KINDS = ['pdf', 'jpg', 'jpeg', 'png']
const MB = 10
const why = (name: string, bytes: number) => {
  if (!KINDS.includes(name.split('.').pop()!.toLowerCase())) return `„${name}” nie został dodany: tylko PDF, JPG i PNG.`
  if (bytes > MB * 1_000_000) return `„${name}” nie został dodany: ma ${(bytes / 1_000_000).toFixed(1).replace('.', ',')} MB, a limit to ${MB} MB.`
}
function Files({ v }: Props) {
  const [files, setFiles] = useState<readonly Added[]>([{ name: 'Oferta namiotów.pdf', size: '1,2 MB', percent: 100 }])
  const [refused, setRefused] = useState<string>()
  const [dragging, setDragging] = useState(false)
  const [query, setQuery] = useState('')
  const [said, say] = useSaid()
  const input = useRef<HTMLInputElement>(null)
  const add = (name: string, bytes: number) => {
    const no = why(name, bytes)
    setRefused(no)
    if (no) return
    const size = `${(bytes / 1_000_000).toFixed(1).replace('.', ',')} MB`
    setFiles((f) => [...f.filter((x) => x.name !== name), { name, size, percent: 5 }])
  }
  useEffect(() => {
    if (!files.some((f) => f.percent < 100)) return
    const t = setTimeout(() => setFiles(files.map((f) => ({ ...f, percent: Math.min(100, f.percent + 11) }))), 300)
    return () => clearTimeout(t)
  }, [files])
  const acts = useActs([['good', 'Dodaj dobry plik'], ['bad', 'Dodaj zły plik'], ['big', 'Dodaj za duży plik']], (id) => {
    if (id === 'good') add('Plan sali.png', 2_400_000)
    else if (id === 'bad') add('Lista gości.xlsx', 90_000)
    else add('Zdjęcia sali.pdf', 34_000_000)
  })
  const rows = TASKS.filter((t) => t.project === 'Festyn').slice(0, 4).map((t) => ({ name: t.title, who: t.who }))
  const found = rows.filter((r) => r.name.toLowerCase().includes(query.toLowerCase()))
  const download = (n: number) => say(`To próbka: pobrano zadania.csv, ${n} ${n === 1 ? 'pozycja' : n < 5 ? 'pozycje' : 'pozycji'}.`)
  const limits = `PDF, JPG albo PNG, do ${MB} MB.`
  const drop = {
    onDragOver: (e: React.DragEvent) => { e.preventDefault(); setDragging(true) },
    onDragLeave: (e: React.DragEvent) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setDragging(false) },
    onDrop: (e: React.DragEvent) => { e.preventDefault(); setDragging(false); for (const f of e.dataTransfer.files) add(f.name, f.size) },
  }
  const pick = () => input.current!.click()
  return (
    <main className="croft-main part">
      <Page title="Zamówić namioty">
        <div className="drop-group" data-drag={dragging || undefined} {...drop}>
          <Section title="Załączniki">
            {files.length > 0 && (
              <ul className="files">
                {files.map((f) => (
                  <li key={f.name}>
                    {f.percent < 100 ? <Meter label={f.name} value={f.percent} max={100} text={`${f.percent} %`} limits={false} /> : <><span>{f.name}</span><span className="muted small">{f.size}</span></>}
                    <Tipped text={f.percent < 100 ? 'Przerwij' : 'Usuń plik'}><button type="button" className="croft-icon" aria-label={`Usuń: ${f.name}`} onClick={() => setFiles(files.filter((x) => x !== f))}><X size={16} aria-hidden /></button></Tipped>
                  </li>
                ))}
              </ul>
            )}
            {refused && <p className="croft-status" role="alert" data-tone="bad" data-form="sentence"><Glyph tone="bad" />{refused}</p>}
            <input ref={input} type="file" multiple hidden accept=".pdf,.jpg,.jpeg,.png" onChange={(e) => { for (const f of e.target.files!) add(f.name, f.size); e.target.value = '' }} />
            {v === 1 ? (
              <div className="pickfile"><Button label="Wybierz plik" icon={<Upload size={16} aria-hidden />} onPress={pick} /><span className="muted small">{dragging ? 'Upuść tutaj.' : limits}</span></div>
            ) : (
              <button type="button" className="dropzone" onClick={pick}><Upload size={24} aria-hidden /><span>Upuść plik tutaj albo <u>wybierz</u></span><small>{limits}</small></button>
            )}
          </Section>
        </div>
        <Section title="Zadania festynu">
          <div className="exportbar">
            <SearchField label="Szukaj zadania" value={query} onChange={setQuery} />
            {v === 1 ? (
              <Button label={found.length === rows.length ? `Pobierz wszystkie (${rows.length})` : `Pobierz ${found.length} z ${rows.length}`} disabled={found.length === 0 && 'Nic nie pasuje do szukania.'} onPress={() => download(found.length)} />
            ) : (
              <Menu label="Pobierz" items={[{ label: `Pokazane (${found.length})`, onPress: () => download(found.length) }, { label: `Wszystkie (${rows.length})`, onPress: () => download(rows.length) }]} />
            )}
          </div>
          <DataTable label="Zadania" rows={found} rowKey={(r) => r.name} empty={{ title: 'Nic nie pasuje' }}
            columns={[{ header: 'Zadanie', cell: (r) => r.name }, { header: 'Osoba', cell: (r) => r.who }]} />
        </Section>
      </Page>
      {acts}{said}
    </main>
  )
}

// ---- 6. a text that does not fit
type Cut = 'end' | 'middle' | 'wrap'
const canvas = document.createElement('canvas').getContext('2d')!
function fitted(text: string, width: number, font: string, cut: Cut) {
  canvas.font = font
  if (cut === 'wrap' || width <= 0 || canvas.measureText(text).width <= width) return text
  const make = (keep: number) => {
    if (cut === 'end') return `${text.slice(0, keep).trimEnd()}…`
    const tail = Math.ceil(keep * 0.4)
    return `${text.slice(0, keep - tail).trimEnd()}…${text.slice(text.length - tail).trimStart()}`
  }
  let low = 4, high = text.length
  while (low < high) { const mid = Math.ceil((low + high) / 2); if (canvas.measureText(make(mid)).width <= width) low = mid; else high = mid - 1 }
  return make(low)
}
/** A name that is cut to the room it has. The whole name is in a tip, also on focus and on a tap. */
function Fit({ text, cut, children }: { text: string; cut: Cut; children: (shown: ReactNode, full: boolean) => ReactNode }) {
  const box = useRef<HTMLSpanElement>(null)
  const [shown, setShown] = useState(text)
  useLayoutEffect(() => {
    // The room of the text itself, beside an icon and inside the padding.
    const el = box.current!.querySelector('[data-fit]') ?? box.current!
    const measure = () => { const s = getComputedStyle(el); setShown(fitted(text, el.clientWidth - 1, `${s.fontWeight} ${s.fontSize} ${s.fontFamily}`, cut)) }
    const watch = new ResizeObserver(measure)
    watch.observe(el)
    return () => watch.disconnect()
  }, [text, cut])
  return <span ref={box} className="fit" data-cut={cut}>{children(shown, shown === text)}</span>
}
const BASE_NAME = 'Kopia przed aktualizacją systemu na komputerze w biurze rachunkowym na drugim piętrze, pełna, z bazą danych'
const LONG = [
  { id: 'a', name: `${BASE_NAME}, 1 grudnia`, size: '212 GB', when: '01.12' },
  { id: 'b', name: `${BASE_NAME}, 15 grudnia`, size: '218 GB', when: '15.12' },
  { id: 'c', name: `${BASE_NAME}, 15 grudnia, po poprawkach`, size: '219 GB', when: 'wczoraj' },
  { id: 'd', name: 'Zdjęcia z wyjazdu w góry, sierpień', size: '14 GB', when: '18.12' },
]
function Overflow({ v }: Props) {
  const cut: Cut = v === 1 ? 'end' : v === 2 ? 'middle' : 'wrap'
  const [open, setOpen] = useState<string>()
  const phone = useMedia('(width < 720px)')
  const [said, say] = useSaid()
  const entry = LONG.find((x) => x.id === open)
  const anchor = (label: string, Icon: typeof Cog, shown: ReactNode, current?: boolean, press?: () => void) => (
    <a href="#x" aria-current={current ? 'page' : undefined} aria-label={label} onClick={(e) => { e.preventDefault(); if (press) press(); else say(`To próbka: „${label}” nie ma tu ekranu.`) }}>
      <Icon size={20} aria-hidden /><span data-fit>{shown}</span>
    </a>
  )
  const pinned = (x: (typeof LONG)[number]) => (
    <Fit key={x.id} text={x.name} cut={cut}>{(shown, full) => <Tipped text={!full && x.name} side="left">{anchor(x.name, HardDrive, shown, false, () => setOpen(x.id))}</Tipped>}</Fit>
  )
  return (
    <div className="croft-shell">
      <aside className="croft-side">
        <div className="croft-brand"><Database size={20} aria-hidden /><span>Kopie</span></div>
        <nav className="croft-nav own-nav" aria-label="Kopie">
          {anchor('Stan', ShieldCheck, 'Stan', false, () => setOpen(undefined))}
          {anchor('Kopie', Layers, 'Kopie', true, () => setOpen(undefined))}
          {anchor('Ustawienia', Cog, 'Ustawienia')}
          <div className="croft-nav-group pinned"><p>Przypięte</p>{LONG.slice(1, 3).map(pinned)}</div>
        </nav>
      </aside>
      <main className="croft-main">
        {entry ? (
          <div className="croft-page">
            <button type="button" className="croft-back" onClick={() => setOpen(undefined)}><ChevronLeft size={18} aria-hidden />Kopie</button>
            <header className="croft-head"><div className="croft-title"><h1>{entry.name}</h1></div></header>
            <Section title="Kopia"><Facts items={[['Rozmiar', entry.size], ['Kiedy', entry.when], ['Urządzenie', 'Komputer w biurze']]} /></Section>
          </div>
        ) : (
          <div className="croft-page">
            <header className="croft-head"><div className="croft-title"><h1>Kopie</h1></div></header>
            <div className="longbox">
              <table className="croft-grid long" data-cut={cut}>
                {!phone && <thead><tr><th scope="col">Nazwa</th><th scope="col" data-end>Rozmiar</th><th scope="col">Kiedy</th></tr></thead>}
                <tbody>
                  {LONG.map((x) => (
                    <tr key={x.id} onClick={() => setOpen(x.id)}>
                      <td className="named">
                        <Fit text={x.name} cut={cut}>{(shown, full) => (
                          <Tipped text={!full && x.name}><button type="button" aria-label={x.name} onClick={() => setOpen(x.id)}>{shown}</button></Tipped>
                        )}</Fit>
                        {phone && <small>{x.size} · {x.when}</small>}
                      </td>
                      {!phone && <><td data-end>{x.size}</td><td>{x.when}</td></>}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>
      {said}
    </div>
  )
}

// ---- 7. two people change the same field
function Clash({ v, p }: Props) {
  const who = p === 'a' ? 'Jan Kos' : 'Łukasz Lis'
  const label = p === 'a' ? 'Osoba' : 'Ostrzegaj, gdy brak kopii od'
  const DAYS_OPTIONS = [{ value: '1', label: '1 dzień' }, { value: '3', label: '3 dni' }, { value: '7', label: '7 dni' }]
  const options = p === 'a' ? PEOPLE.map((x) => ({ value: x, label: x })) : DAYS_OPTIONS
  const name = (x: string) => options.find((o) => o.value === x)!.label
  const theirs = p === 'a' ? PEOPLE[2] : '1'
  const start = p === 'a' ? PEOPLE[0] : '3'
  const [saved, setSaved] = useState(start)
  const [mine, setMine] = useState<string | undefined>(p === 'a' ? PEOPLE[3] : '7')
  const [term, setTerm] = useState('jutro')
  const [mail, setMail] = useState(true)
  const [clash, setClash] = useState(false)
  const [seen, setSeen] = useState(false)
  const [open, setOpen] = useState(true)
  const [said, say] = useSaid()
  const value = mine ?? saved
  const done = (x: string) => { setSaved(x); setMine(undefined); setClash(false); setOpen(false); say(`Zapisano: ${name(x)}.`) }
  // The first press finds that somebody else saved another value since the fields opened.
  const save = () => {
    if (mine === undefined) return done(saved)
    if (!seen) { setSaved(theirs); setSeen(true); setClash(true); return }
    // Version 3 keeps mine, so a second press writes it. The others wait for a choice.
    if (clash && v !== 3) return
    done(mine)
  }
  const acts = useActs([['again', 'Od początku']], () => location.reload())
  const sentence = `${who}, 09:52: „${name(theirs)}”.`
  const atField = clash && v !== 2 && (v === 1 ? (
    <div className="clash" role="alert">
      <p className="croft-status" data-tone="warn" data-form="sentence"><Glyph tone="warn" />{sentence}</p>
      <div className="croft-actions">
        <Button label={`Zostaw „${name(mine!)}”`} onPress={() => setClash(false)} />
        <Button label={`Weź „${name(theirs)}”`} onPress={() => { setMine(undefined); setClash(false) }} />
      </div>
    </div>
  ) : (
    <div className="clash" role="alert">
      <p className="croft-status" data-tone="warn" data-form="sentence"><Glyph tone="warn" />{sentence} „Zapisz” wpisze Twoje.</p>
      <button type="button" className="croft-link-button" onClick={() => { setMine(undefined); setClash(false) }}>Weź „{name(theirs)}”</button>
    </div>
  ))
  const field = <SelectField label={label} value={value} onChange={(x) => { setMine(x === saved ? undefined : x); setClash(false) }} options={options} />
  return (
    <Win kind={p === 'a' ? 'tasks' : 'copies'} here={p === 'a' ? 1 : 3}>
      {p === 'a' ? (
        <>
          <Page title="Zadania">
            <DataTable label="Zadania" rows={TASKS.slice(0, 4)} rowKey={(t) => t.id} empty={{ title: 'Nie ma zadań' }}
              columns={[{ header: 'Zadanie', cell: (t) => t.title }, { header: 'Osoba', cell: (t) => (t.id === 'Z-48' ? saved : t.who) }]} />
            {!open && <div><Button label="Zmień zadanie" onPress={() => setOpen(true)} /></div>}
          </Page>
          {open && (
            <EditPane title="Zamówić namioty na festyn" changed={mine !== undefined} onSave={save} onClose={() => { setOpen(false); setMine(undefined); setClash(false) }}>
              {field}
              {atField}
              <SelectField label="Termin" value={term} onChange={setTerm} options={[{ value: 'jutro', label: 'Jutro' }, { value: 'piątek', label: 'W piątek' }]} />
            </EditPane>
          )}
        </>
      ) : (
        <Page title="Ustawienia" save={{
          changes: mine === undefined ? 0 : 1, onSave: save, onDiscard: () => { setMine(undefined); setClash(false) },
          error: clash && v === 3 ? `${sentence} „Zapisz” wpisze Twoje.` : undefined,
        }}>
          <Section title="Powiadomienia">
            <Rows>
              <Row label="E-mail po nieudanej kopii" control={<Switch label="E-mail po nieudanej kopii" checked={mail} onChange={setMail} />} />
              <Row label={label} control={<Select label={label} value={value} onChange={(x) => { setMine(x === saved ? undefined : x); setClash(false) }} options={options} />} />
            </Rows>
            {v === 1 && atField}
          </Section>
        </Page>
      )}
      <Dialog.Root open={clash && v === 2} onOpenChange={(next) => { if (!next) setClash(false) }}>
        <Dialog.Portal>
          <Dialog.Backdrop className="croft-backdrop" />
          <Dialog.Popup className="croft-dialog" initialFocus={false}>
            <Dialog.Title>Ktoś zmienił to w międzyczasie</Dialog.Title>
            <Facts items={[['Pole', label], ['Twoje', name(value)], [`${who}, 09:52`, name(theirs)]]} />
            <div className="croft-actions">
              <Dialog.Close className="croft-button">Anuluj</Dialog.Close>
              <Button label="Weź tę drugą" onPress={() => { setMine(undefined); setClash(false) }} />
              {primary('Zapisz moją', () => done(mine!))}
            </div>
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>
      {acts}{said}
    </Win>
  )
}

// ---- 8. the end of a session
function Session({ v }: Props) {
  const [state, setState] = useState<'on' | 'warn' | 'out'>('on')
  const [left, setLeft] = useState(120)
  const [name, setName] = useState('Salon po kolacji')
  const [hour, setHour] = useState('19')
  const [pass, setPass] = useState('')
  const [bad, setBad] = useState(false)
  const [busy, later] = useLater()
  const [said, say] = useSaid()
  const [slot, setSlot] = useState<Element>()
  useEffect(() => { if (state !== 'warn') return; const t = setInterval(() => setLeft((n) => Math.max(0, n - 1)), 1000); return () => clearInterval(t) }, [state])
  useEffect(() => { if (state === 'warn' && left === 0) setState('out') }, [state, left])
  useLayoutEffect(() => {
    if (state !== 'out' || v !== 2) return setSlot(undefined)
    const h = document.querySelector('.croft-gate h1')
    if (!h) return
    const p = document.createElement('div')
    h.after(p)
    setSlot(p)
    return () => p.remove()
  }, [state, v])
  const acts = useActs([['warn', 'Pokaż ostrzeżenie'], ['out', 'Zakończ sesję']], (id) => { setState(id as 'warn' | 'out'); setLeft(120); setPass(''); setBad(false) })
  const stay = () => { setState('on'); say('Sesja przedłużona.') }
  const enter = () => later(() => { if (!pass) return setBad(true); setState('on'); setPass(''); say('Zalogowano. Formularz jest, jak był.') })
  const time = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`
  if (state === 'out' && v === 2) return (
    <>
      <SignIn name="Odkurzacz" logo={<Bot size={24} aria-hidden />} busy={busy} onSubmit={() => later(() => { setState('on'); say('Zalogowano. Formularz jest, jak był.') })} onPasskey={() => { setState('on'); say('Zalogowano. Formularz jest, jak był.') }} />
      {slot && createPortal(<p className="muted promise">Sesja się skończyła. Formularz „Nowy plan” czeka na Ciebie, nic nie zginęło.</p>, slot)}
      {acts}
    </>
  )
  return (
    <Win kind="robot" here={1}>
      <Page title="Nowy plan" back={{ href: '#list', label: 'Plany' }}>
        <Form submit="Dodaj plan" cancelHref="#list" changed={false} onSubmit={() => say('Dodano plan.')}>
          <TextField label="Nazwa" value={name} onChange={setName} />
          <SelectField label="Godzina" value={hour} onChange={setHour} options={HOURS} />
        </Form>
      </Page>
      {state === 'warn' && v !== 3 && (
        <div className="croft-toast" role="alert"><Glyph tone="warn" /><p>Sesja skończy się za {time}.</p><Button label="Zostań zalogowany" onPress={stay} /></div>
      )}
      <Dialog.Root open={state === 'warn' && v === 3} onOpenChange={(next) => { if (!next) stay() }}>
        <Dialog.Portal>
          <Dialog.Backdrop className="croft-backdrop" />
          <Dialog.Popup className="croft-dialog" initialFocus={false}>
            <Dialog.Title>Sesja kończy się za {time}</Dialog.Title>
            <Dialog.Description>Po tym czasie trzeba zalogować się od nowa.</Dialog.Description>
            <div className="croft-actions">{primary('Zostań zalogowany', stay)}</div>
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>
      <Dialog.Root open={state === 'out'}>
        <Dialog.Portal>
          <Dialog.Backdrop className="croft-backdrop" />
          <Dialog.Popup className="croft-dialog" initialFocus={false}>
            <Dialog.Title>Sesja się skończyła</Dialog.Title>
            <Dialog.Description>Zaloguj się, żeby pracować dalej. Formularz zostaje.</Dialog.Description>
            <form noValidate className="stack" onSubmit={(e) => { e.preventDefault(); enter() }}>
              <TextField label="Hasło konta anna@example.com" type="password" autoComplete="current-password" value={pass} onChange={(x) => { setPass(x); setBad(false) }} error={bad ? 'Wpisz hasło.' : undefined} />
              <div className="croft-actions">
                <Button label="Użyj klucza dostępu" onPress={() => { setState('on'); say('Zalogowano. Formularz jest, jak był.') }} />
                <button type="submit" className="croft-button" data-kind="primary" disabled={busy}>Zaloguj się</button>
              </div>
            </form>
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>
      {acts}{said}
    </Win>
  )
}

// ---- 9. some of the selected rows failed
type Job = { id: string; title: string; who: string; due: string; project: string }
const JOBS: readonly Job[] = ARCHIVE.slice(0, 120).map((t, i) => ({ id: t.id, title: t.title, who: t.who, due: i % 3 ? 'dziś' : 'wczoraj', project: t.project }))
const IN_FILTER = JOBS.filter((j) => j.project === 'Festyn')
const BROKEN: Record<string, string> = { [IN_FILTER[1].id]: 'Brak uprawnień', [IN_FILTER[3].id]: 'Zamknięte', [IN_FILTER[5].id]: 'Brak uprawnień' }
function Bulk({ v }: Props) {
  const [project, setProject] = useState('Festyn')
  const [rows, setRows] = useState(JOBS)
  const [checked, setChecked] = useState<ReadonlySet<string>>(new Set(IN_FILTER.map((j) => j.id)))
  const [failed, setFailed] = useState<Record<string, string>>({})
  const [result, setResult] = useState<{ all: number; bad: number }>()
  const [dialog, setDialog] = useState(false)
  const [busy, later] = useLater()
  const [said, say] = useSaid()
  const shown = project ? rows.filter((r) => r.project === project) : rows
  const hidden = rows.length - shown.length
  const move = () => later(() => {
    const bad = [...checked].filter((id) => BROKEN[id])
    setRows(rows.map((r) => (checked.has(r.id) && !BROKEN[r.id] ? { ...r, due: 'jutro' } : r)))
    setChecked(new Set(bad))
    setFailed(Object.fromEntries(bad.map((id) => [id, BROKEN[id]])))
    if (bad.length) { setResult({ all: checked.size, bad: bad.length }); if (v === 3) setDialog(true) }
    else say(`Przesunięto: ${checked.size}.`)
  })
  const clear = () => { setChecked(new Set()); setResult(undefined); setFailed({}) }
  const acts = useActs([['again', 'Od początku']], () => location.reload())
  const columns: GridColumn<Job>[] = [
    { header: 'Zadanie', cell: (r) => r.title, fill: true },
    ...(v === 2 && result ? [{ header: 'Błąd', cell: (r: Job) => (failed[r.id] ? { tone: 'bad' as const, text: failed[r.id] } : '') }] : []),
    { header: 'Osoba', cell: (r) => r.who }, { header: 'Termin', cell: (r) => r.due },
  ]
  const filtered = project && !result && checked.size > 0
  const note = result
    ? <span className="bar-note">{v === 2 ? `Nie przesunięto ${result.bad} z ${result.all}.` : `Przesunięto ${result.all - result.bad} z ${result.all}. ${result.bad} nie.`}</span>
    : filtered && v === 1 ? <span className="bar-note muted">Wszystkie pasujące do filtra.</span>
    : filtered && v === 2 && hidden > 0 && checked.size === shown.length ? <button type="button" className="croft-link-button" onClick={() => setChecked(new Set(rows.map((r) => r.id)))}>Zaznacz też {hidden} spoza filtra</button>
    : filtered && v === 3 ? <span className="bar-note muted">Filtr ukrywa {hidden}. Te nie są zaznaczone.</span> : null
  return (
    <Win kind="tasks" here={1}>
      <Workbench title="Zadania" count={String(shown.length)}
        tools={<Select label="Projekt" value={project} onChange={(x) => { setProject(x); setChecked(new Set()); setResult(undefined); setFailed({}) }}
          options={[{ value: '', label: 'Projekt: wszystkie' }, ...['Biuro', 'Festyn', 'Strona'].map((x) => ({ value: x, label: `Projekt: ${x}` }))]} />}
        selection={{
          count: checked.size, onClear: clear,
          actions: (
            <>
              {note}
              <Button label={result ? (v === 3 ? 'Pokaż powody' : 'Spróbuj jeszcze raz') : 'Przesuń na jutro'} busy={busy} onPress={result && v === 3 ? () => setDialog(true) : move} />
            </>
          ),
        }}>
        <DataGrid label="Zadania" columns={columns} rows={shown} rowKey={(r) => r.id} checked={checked} onCheck={(k) => { setChecked(k); setResult(undefined); setFailed({}) }} onSelect={(r) => say(`To próbka: otwiera się ${r.id}.`)} empty="Nic nie pasuje" />
      </Workbench>
      <Dialog.Root open={dialog} onOpenChange={setDialog}>
        <Dialog.Portal>
          <Dialog.Backdrop className="croft-backdrop" />
          <Dialog.Popup className="croft-dialog" initialFocus={false}>
            <Dialog.Title>Nie przesunięto {result?.bad} z {result?.all}</Dialog.Title>
            <Facts items={Object.entries(failed).map(([id, text]) => [rows.find((r) => r.id === id)!.title, text] as const)} />
            <div className="croft-actions"><Dialog.Close className="croft-button">Zamknij</Dialog.Close>{primary('Spróbuj jeszcze raz', () => { setDialog(false); move() })}</div>
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>
      {acts}{said}
    </Win>
  )
}

// ---- 10. copy and secrets
function Copies({ v }: Props) {
  const [copied, setCopied] = useState<string>()
  const [shown, setShown] = useState(false)
  const [token, setToken] = useState<'none' | 'new'>('none')
  const [said, say] = useSaid()
  useEffect(() => { if (!copied) return; const t = setTimeout(() => setCopied(undefined), 2500); return () => clearTimeout(t) }, [copied])
  const copy = (what: string, value: string) => {
    navigator.clipboard?.writeText(value).catch(() => {})
    setCopied(what)
    if (v === 3) say(`Skopiowano: ${what.toLowerCase()}.`)
  }
  const icon = (what: string, value: string) => (
    <span className="copybox">
      <button type="button" className="croft-icon" aria-label={`Kopiuj: ${what}`} title={`Kopiuj: ${what.toLowerCase()}`} onClick={() => copy(what, value)}>
        {copied === what && v !== 3 ? <Check size={16} aria-hidden /> : <Copy size={16} aria-hidden />}
      </button>
      {v === 2 && copied === what && <span className="croft-tip said">Skopiowano</span>}
    </span>
  )
  const value = (what: string, text: string, real = text) => (v === 3
    ? <span className="val"><Tipped text={`Kopiuj: ${what.toLowerCase()}`}><button type="button" className="valbtn" onClick={() => copy(what, real)}>{text}</button></Tipped></span>
    : <span className="val" data-hover={v === 2 || undefined}><span className="croft-code">{text}</span>{icon(what, real)}</span>)
  const secret = 'age1-przyklad-9f2c41aa7c1e'
  return (
    <main className="croft-main part">
      <span className="croft-only" role="status">{copied ? `Skopiowano: ${copied.toLowerCase()}` : ''}</span>
      <Page title="Serwer zdjęć">
        <Section title="Połączenie">
          <Facts items={[['Adres', value('Adres', '192.0.2.31')], ['Identyfikator', value('Identyfikator', 'srv-7f31')], ['Folder', value('Folder', '/kopie/zdjecia')]]} />
        </Section>
        <Section title="Klucz szyfrowania">
          <div className="secret">
            {value('Klucz', shown ? secret : '••••••••••••7c1e', secret)}
            <Button label={shown ? 'Ukryj' : 'Pokaż'} icon={shown ? <EyeOff size={16} aria-hidden /> : <Eye size={16} aria-hidden />} onPress={() => setShown(!shown)} />
          </div>
        </Section>
        <Section title="Klucz dostępu dla programu">
          {token === 'none' ? (
            <div><Button label="Utwórz klucz" onPress={() => setToken('new')} /></div>
          ) : (
            <>
              <p className="croft-status" data-tone="warn" data-form="sentence"><Glyph tone="warn" />Widzisz go tylko teraz. Po schowaniu nie da się go odczytać.</p>
              <div className="secret">{value('Klucz dostępu', 'kp-przyklad-5Qx8mN2vLd7R')}</div>
              <div><Button label="Schowaj klucz" onPress={() => { setToken('none'); say('Klucz schowany. Zostaje tylko jego nazwa.') }} /></div>
            </>
          )}
        </Section>
      </Page>
      {said}
    </main>
  )
}

// ---- 11. a test that worked
function Worked({ v }: Props) {
  const [good, setGood] = useState(true)
  const [result, setResult] = useState<{ ok: boolean; at: string } | undefined>({ ok: true, at: '09:58' })
  const [toast, setToast] = useState(v === 3)
  const [busy, later] = useLater()
  const test = () => { setResult(undefined); setToast(false); later(() => { setResult({ ok: good, at: '10:00' }); if (v === 3 && good) setToast(true) }, 1100) }
  const acts = useActs([['flip', good ? 'Następny test się nie uda' : 'Następny test się uda']], () => setGood(!good))
  return (
    <main className="croft-main part">
      <Page title="Ustawienia">
        <Section title="Serwer kopii">
          <Facts items={[['Adres', '192.0.2.31'], ['Folder', '/kopie']]} />
          {result && !result.ok && <Message tone="bad">Serwer nie odpowiada pod tym adresem. Sprawdź adres.</Message>}
          {result?.ok && v === 1 && <div className="croft-notice ok" role="status"><Glyph tone="ok" /><p>Połączenie działa.</p></div>}
          {result?.ok && v === 2 && <p className="muted" role="status">Połączenie działa. Sprawdzone o {result.at}.</p>}
          <div><Button label="Sprawdź połączenie" busy={busy} onPress={test} /></div>
        </Section>
        <Section title="Powiadomienia">
          <Rows><Row label="E-mail po nieudanej kopii" value="Włączone" /></Rows>
        </Section>
      </Page>
      {toast && <Toast onClose={() => setToast(false)}>Połączenie działa.</Toast>}
      {acts}
    </main>
  )
}

// ---- 12. no access to a page
function NoAccess({ v }: Props) {
  const [here, setHere] = useState(3)
  const [gone, setGone] = useState(v !== 2)
  const [said, say] = useSaid()
  const acts = useActs(v === 2 ? [gone ? ['home', 'Wróć na start'] : ['address', 'Wejdź pod adres ustawień']] : [], (id) => setGone(id === 'address'))
  const open = (href: string) => { if (href === '#0') { setHere(0); setGone(false); return true } if (href === '#3') { setHere(3); setGone(true); return true } return false }
  const why = 'Zmienia to administrator: Anna Lis.'
  const home = (
    <Page state={{ tone: 'ok', title: 'Wszystko aktualne' }}>
      <Section title="Urządzenia"><Rows>{DEVICES.slice(0, 3).map((d) => <Row key={d.id} label={d.name} value={gb(d.size)} />)}</Rows></Section>
    </Page>
  )
  const settings = () => {
    if (v === 1) return (
      <div className="croft-page">
        <div className="croft-lone">
          <Lock size={56} aria-hidden strokeWidth={1.5} />
          <div><h1>Ustawienia zmienia administrator</h1></div>
          <p className="muted">Poproś: Anna Lis.</p>
          <a className="croft-button" href="#0">Wróć do stanu</a>
        </div>
      </div>
    )
    if (v === 2) return <MissingPage text="Nie ma takiej strony" list={{ href: '#0', label: 'Wróć do stanu' }} />
    return (
      <Page title="Ustawienia">
        <p className="muted readonly">Tylko do odczytu. {why}</p>
        <Section title="Plan">
          <Rows>
            <Row label="Godzina kopii" value="22:00" />
            <Row label="Trzymaj kopie" value="Rok" />
            <Row label="E-mail o zaległej kopii" control={<Switch label="E-mail o zaległej kopii" checked onChange={() => say('')} disabled={why} />} />
          </Rows>
        </Section>
        <Section title="Dysk"><div><Button label="Zmień folder" disabled={why} onPress={() => {}} /></div></Section>
      </Page>
    )
  }
  return (
    <Win kind="copies" here={here} hidden={v === 2 ? 3 : undefined} who={['Jan Kos', 'Podgląd']} onLink={open}>
      {here === 0 || (v === 2 && !gone) ? home : settings()}
      {acts}{said}
    </Win>
  )
}

const ALL: Record<string, (props: Props) => ReactNode> = {
  age: Age, short: Short, rows: RepeatRows, repeat: Repeats, file: Files, text: Overflow, clash: Clash, session: Session, bulk: Bulk, copy: Copies, ok: Worked, access: NoAccess,
}
function App() {
  const [hash, setHash] = useState(location.hash)
  useEffect(() => { const f = () => { if (location.hash.includes('/')) setHash(location.hash) }; addEventListener('hashchange', f); return () => removeEventListener('hashchange', f) }, [])
  const [id, v, p, theme] = hash.slice(1).split('/')
  const Version = ALL[id]
  if (!Version) return <p>Nie ma takiej próbki.</p>
  return <CroftProvider lang="pl" theme={theme === 'dark' ? 'dark' : 'light'}><Version key={hash.split('/').slice(0, 3).join('/')} v={Number(v)} p={p === 'b' ? 'b' : 'a'} /></CroftProvider>
}
createRoot(document.getElementById('root')!).render(<App />)
