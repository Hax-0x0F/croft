// Question 3: where a person learns the keys. The keys work in every version, and so does the list in the help column.
import { Menu } from '@base-ui/react/menu'
import { Tooltip } from '@base-ui/react/tooltip'
import { Check, ChevronDown, CirclePause, Hand, MessageSquare, Package, PackageX, Sunrise, X } from 'lucide-react'
import { Fragment, useEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Comments, DataGrid, Facts, Row, Rows, Section, Status, Switch, Toast, useSorted, Workbench, type Comment, type GridColumn } from '../../../src'
import { SidePanel } from '../../../src/side'
import { HERE, JOBS, ORDERS, type Job } from './data'
import { useActs, useSlot, Win, type Props } from './shared'

export const Key = ({ children }: { children: string }) => <kbd className="k-key">{children}</kbd>
type Deed = { key: string; label: string; icon: ReactNode; done: string } & ({ leaves: true; change?: never } | { leaves?: never; change: Partial<Job> })
const KITS = {
  a: {
    kind: 'tasks', here: 1, title: 'Zadania', one: 'zadanie', find: 'Szukaj zadania', jobs: JOBS, first: 'Z-48',
    help: { title: 'Kolejność', text: 'Najpierw to, co jest po terminie, potem według dnia i godziny.' },
    deeds: [
      { key: 'Z', label: 'Zakończ', icon: <Check size={16} aria-hidden />, done: 'Zakończono', leaves: true },
      { key: 'P', label: 'Przełóż', icon: <Sunrise size={16} aria-hidden />, done: 'Przełożono na jutro', change: { due: 'jutro, 12:00', days: 1, state: { tone: 'off', text: 'Do zrobienia' } } },
      { key: 'W', label: 'Weź na siebie', icon: <Hand size={16} aria-hidden />, done: 'Teraz Twoje', change: { who: HERE } },
    ],
    columns: [
      { header: 'Zadanie', cell: (x) => x.name, fill: true, sort: (x) => x.name }, { header: 'Dla kogo', cell: (x) => x.who, sort: (x) => x.who },
      { header: 'Termin', cell: (x) => x.due, phone: 'end', sort: (x) => x.days }, { header: 'Stan', cell: (x) => x.state, sort: (x) => x.state.text },
    ],
  },
  b: {
    kind: 'orders', here: 1, title: 'Do spakowania', one: 'zamówienie', find: 'Szukaj zamówienia', jobs: ORDERS, first: '1041',
    help: { title: 'Odbiór', text: 'Godzina, o której kurier zabiera paczki.' },
    deeds: [
      { key: 'S', label: 'Spakowane', icon: <Package size={16} aria-hidden />, done: 'Spakowano', leaves: true },
      { key: 'B', label: 'Brakuje', icon: <PackageX size={16} aria-hidden />, done: 'Zapisano brak', change: { state: { tone: 'warn', text: 'Brakuje' } } },
      { key: 'W', label: 'Wstrzymaj', icon: <CirclePause size={16} aria-hidden />, done: 'Wstrzymano', change: { state: { tone: 'warn', text: 'Wstrzymane' } } },
    ],
    columns: [
      { header: 'Zamówienie', cell: (x) => x.name, fill: true, sort: (x) => x.name }, { header: 'Klient', cell: (x) => x.who, sort: (x) => x.who },
      { header: 'Rzeczy', cell: (x) => x.things, numeric: true, yields: true, sort: (x) => x.things }, { header: 'Odbiór', cell: (x) => x.due, phone: 'end', sort: (x) => x.days }, { header: 'Stan', cell: (x) => x.state, sort: (x) => x.state.text },
    ],
  },
} as const satisfies Record<'a' | 'b', { deeds: readonly Deed[]; columns: readonly GridColumn<Job>[]; [x: string]: unknown }>

const typing = (el: EventTarget | null) => el instanceof HTMLElement && !!el.closest('input:not([type=checkbox], [type=radio]), textarea, select')

export function Keys({ v, p }: Props) {
  const kit = KITS[p]
  const deeds: readonly Deed[] = kit.deeds
  const [jobs, setJobs] = useState<readonly Job[]>(kit.jobs)
  const [open, setOpen] = useState<string | undefined>(kit.first)
  const [focus, setFocus] = useState<{ key: string }>()
  const [text, setText] = useState('')
  const [draft, setDraft] = useState('')
  const [notes, setNotes] = useState<Readonly<Record<string, readonly Comment[]>>>({})
  const [undo, setUndo] = useState<{ text: string; jobs: readonly Job[]; open: string }>()
  const [on, setOn] = useState(true)
  // The tip that is open at the start leaves for good with the first entry.
  const [fresh, setFresh] = useState(true)
  if (fresh && open !== kit.first) setFresh(false)
  const by = kit.columns.find((c) => 'phone' in c)!.header
  const list = useSorted(jobs.filter((x) => `${x.name} ${x.who}`.toLowerCase().includes(text.trim().toLowerCase())), kit.columns, { by })
  const job = jobs.find((x) => x.id === open)
  const show = (id: string | undefined) => { setOpen(id); if (id) setFocus({ key: id }) }

  const run = (deed: Deed) => {
    if (!job) return
    const at = list.rows.findIndex((x) => x.id === job.id)
    const next = list.rows[at + 1] ?? list.rows[at - 1]
    setUndo({ text: `${deed.done}: ${job.name}.`, jobs, open: job.id })
    setJobs(deed.leaves ? jobs.filter((x) => x !== job) : jobs.map((x) => (x === job ? { ...x, ...deed.change } : x)))
    // What was done leaves, and the next one opens. What was only changed stays open.
    if (deed.leaves) show(next?.id)
    setDraft('')
  }
  const back = () => { if (!undo) return; setJobs(undo.jobs); show(undo.open); setUndo(undefined) }
  const write = () => document.querySelector<HTMLElement>('.croft-comments textarea')?.focus()
  const help = () => document.querySelector<HTMLElement>('.croft-corner button[aria-label="Pomoc"]')?.click()
  const step = (by: number) => { const at = list.rows.findIndex((x) => x.id === open); const next = list.rows[at < 0 ? 0 : at + by]; if (next) show(next.id) }

  const press = (e: KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented) return
    if (typing(e.target)) {
      // The way out of a field, so that the keys work again.
      if (e.key === 'Escape' && !(e.target as HTMLInputElement).value) { (e.target as HTMLElement).blur(); if (open) setFocus({ key: open }) }
      return
    }
    if (document.querySelector('[role=menu], [role=dialog], [role=alertdialog]')) return
    if (e.key === 'Escape') { if (open && !document.querySelector('.croft-help')) { const was = open; setOpen(undefined); setFocus({ key: was }) } return }
    if (!on || e.repeat) return
    const key = e.key.toUpperCase()
    const what = key === 'J' ? () => step(1) : key === 'K' ? () => step(-1) : key === '/' ? () => document.querySelector<HTMLElement>('.croft-bench-tools input')?.focus()
      : key === '?' ? help : key === 'C' ? back : key === 'N' ? write : (() => { const deed = deeds.find((d) => d.key === key); return deed && (() => run(deed)) })()
    if (!what) return
    e.preventDefault()
    what()
  }
  const latest = useRef(press)
  useEffect(() => { latest.current = press })
  useEffect(() => { const f = (e: KeyboardEvent) => latest.current(e); addEventListener('keydown', f); return () => removeEventListener('keydown', f) }, [])
  // The first version differs only in what is not beside the actions, so it opens with the list. The focus stays with the page.
  useEffect(() => {
    if (v !== 1) return
    const real = HTMLElement.prototype.focus
    HTMLElement.prototype.focus = () => {}
    help()
    const t = setTimeout(() => { HTMLElement.prototype.focus = real }, 150)
    return () => { clearTimeout(t); HTMLElement.prototype.focus = real }
  }, [v])
  const helping = !!useSlot('.croft-help')
  const acts = useActs([['help', helping ? 'Schowaj listę klawiszy' : 'Pokaż listę klawiszy']], help)
  const shown = on ? v : 1
  return (
    <Win kind={kit.kind} here={kit.here} help={[kit.help]}>
      <Workbench title={kit.title} count={String(list.rows.length)} search={{ label: kit.find, value: text, onChange: setText }}
        detail={job && (
          <SidePanel title={job.name} status={<Status tone={job.state.tone}>{job.state.text}</Status>} back={{ label: 'Wróć do listy', onPress: () => setOpen(undefined) }}
            end={<button type="button" className="croft-icon" aria-label="Zamknij" onClick={() => setOpen(undefined)}><X size={18} aria-hidden /></button>}
            foot={<Foot key={job.id} v={shown} fresh={fresh} deeds={deeds} onRun={run} onWrite={write} />}>
            <Section title={p === 'a' ? 'Opis' : 'Co spakować'}><p>{job.text}</p></Section>
            <Section title="Dane"><Facts items={p === 'a' ? [['Dla kogo', job.who], ['Termin', job.due]] : [['Klient', job.who], ['Odbiór', job.due], ['Rzeczy', job.things]]} /></Section>
            <Section title="Komentarze"><Comments items={notes[job.id] ?? []} draft={draft} onDraft={setDraft} onAdd={(t) => setNotes({ ...notes, [job.id]: [...(notes[job.id] ?? []), { who: HERE, when: 'dziś, 14:05', text: t }] })} /></Section>
          </SidePanel>
        )}>
        <DataGrid label={kit.title} columns={kit.columns} {...list} rowKey={(x) => x.id} selected={job?.id} focus={focus} onSelect={(x) => setOpen(x.id)} empty={{ title: 'Wszystko zrobione', done: true }} />
      </Workbench>
      {undo && <Toast onClose={() => setUndo(undefined)} action={{ label: 'Cofnij', onPress: back }}>{undo.text}</Toast>}
      {undo && shown === 3 && <UndoKey />}
      <KeyList deeds={deeds} one={kit.one} on={on} onSwitch={setOn} />
      {acts}
    </Win>
  )
}

/** The button of a message has no room for a key in the library, so the sample puts it there. */
function UndoKey() { const slot = useSlot('.croft-toast .croft-button'); return slot && createPortal(<Key>C</Key>, slot) }

function Foot({ v, fresh, deeds, onRun, onWrite }: { v: number; fresh: boolean; deeds: readonly Deed[]; onRun: (deed: Deed) => void; onWrite: () => void }) {
  const [first, second, ...rest] = deeds
  const item = (key: string, icon: ReactNode, label: string, run: () => void) => <Menu.Item key={key} className="croft-item" onClick={run}><span className="croft-item-name">{icon}{label}</span>{v > 1 && <Key>{key}</Key>}</Menu.Item>
  const field = useRef(false)
  return (
    <footer className="croft-panel-foot">
      {[first, second].map((d, i) => <Pressed key={d.key} v={v} hint={d.key} label={d.label} shown={fresh && i === 0} onPress={() => onRun(d)} />)}
      <Menu.Root onOpenChange={(next) => { if (next) field.current = false }}>
        <Menu.Trigger className="croft-button">Więcej<ChevronDown size={16} aria-hidden /></Menu.Trigger>
        <Menu.Portal><Menu.Positioner align="end" sideOffset={4}><Menu.Popup className="croft-popup k-menu" finalFocus={() => (field.current ? document.querySelector<HTMLElement>('.croft-comments textarea') : true)}>
          {rest.map((d) => item(d.key, d.icon, d.label, () => onRun(d)))}
          {item('N', <MessageSquare size={16} aria-hidden />, 'Napisz komentarz', () => { field.current = true; onWrite() })}
        </Menu.Popup></Menu.Positioner></Menu.Portal>
      </Menu.Root>
    </footer>
  )
}
/** An action with its key: nowhere, in a tip, or on the button. The tip of the first one is open at the start. */
function Pressed({ v, hint, label, shown, onPress }: { v: number; hint: string; label: string; shown: boolean; onPress: () => void }) {
  const button = <button type="button" className="croft-button" aria-keyshortcuts={hint} onClick={onPress}>{label}{v === 3 && <Key>{hint}</Key>}</button>
  if (v !== 2) return button
  return (
    <Tooltip.Root defaultOpen={shown}>
      <Tooltip.Trigger render={button} delay={250} />
      <Tooltip.Portal><Tooltip.Positioner sideOffset={8}><Tooltip.Popup className="croft-tip k-tip">Klawisz <Key>{hint}</Key></Tooltip.Popup></Tooltip.Positioner></Tooltip.Portal>
    </Tooltip.Root>
  )
}

/** The whole list, under the explanations of the screen. */
export function KeyList({ deeds, one, on, onSwitch }: { deeds: readonly { key: string; label: string }[]; one: string; on: boolean; onSwitch: (on: boolean) => void }) {
  const slot = useSlot('.croft-panel-body:has(> .croft-help)')
  if (!slot) return null
  const line = (label: string, keys: readonly string[], letter = true) => <div key={label} data-off={(letter && !on) || undefined}><dt>{label}</dt><dd>{keys.map((k, i) => <Fragment key={k}>{i > 0 && ' '}<Key>{k}</Key></Fragment>)}</dd></div>
  return createPortal(
    <section className="k-list" aria-label="Klawisze">
      <h3>Klawisze na liście</h3>
      <dl>{line('Następne i poprzednie', ['J', 'K'])}{line('Otwórz', ['Enter'], false)}{line('Zamknij szczegóły', ['Esc'], false)}{line('Szukaj na liście', ['/'])}{line('Ta pomoc', ['?'])}</dl>
      <h3>Otwarte {one}</h3>
      <dl>{deeds.map((d) => line(d.label, [d.key]))}{line('Napisz komentarz', ['N'])}{line('Cofnij ostatnie', ['C'])}</dl>
      <Rows><Row label="Skróty jednym klawiszem" note="Nie działają, gdy piszesz w polu." control={<Switch label="Skróty jednym klawiszem" checked={on} onChange={onSwitch} />} /></Rows>
    </section>, slot)
}
