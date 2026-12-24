// Question 4: a comment that is corrected or removed. Drawn by hand with the classes of Comments, which only adds one.
import { Menu } from '@base-ui/react/menu'
import { Ellipsis, MessageSquare, Package, Pencil, Trash2, Truck } from 'lucide-react'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Button, Facts, Page, Pane, Row, Rows, Section, Status, Timeline, Tip, Toast, Workbench, DataGrid, type GridColumn } from '../../../src'
import { HERE, TASKS, type Task } from './data'
import { useActs, useSaid, Win, type Props } from './shared'

type Said = { id: string; who: string; when: string; text: string; fixed?: string; gone?: boolean }
const said = (id: string, who: string, when: string, text: string, more?: Partial<Said>): Said => ({ id, who, when, text, ...more })
/** What stays after a removal is what version 3 shows, so there one was removed before. */
const old = (v: number, one: Said) => (v === 3 ? [one] : [])
const TASK = (v: number) => [
  said('1', 'Jan Kos', '20.12', 'Wypożyczalnia z zeszłego roku nie ma już dużych namiotów.'),
  said('2', HERE, 'wczoraj, 16:02', 'Dzwonię do drugiej. Odpowiedź mają dać dziś.', { fixed: 'Poprawiony wczoraj o 16:10.' }),
  ...old(v, said('3', HERE, 'wczoraj, 17:20', '', { gone: true })),
  said('4', 'Kasia Sowa', 'dziś, 9:15', 'Mogę odebrać namioty w sobotę rano.'),
  said('5', HERE, 'dziś, 14:05', 'Zamówione: dwa duże i jeden mały, odbiór od 8:00.'),
]
export const ORDER = (v: number) => [
  said('1', 'Marek Wrona', 'wczoraj, 11:30', 'Klientka prosi o jeden bilecik na całe zamówienie, nie na każdy kubek.'),
  said('2', HERE, 'wczoraj, 12:05', 'Bilecik jest gotowy, leży przy kasie.', { fixed: 'Poprawiony wczoraj o 12:20.' }),
  ...old(v, said('3', HERE, 'wczoraj, 15:40', '', { gone: true })),
  said('4', HERE, 'dziś, 10:45', 'Jeden kubek miał rysę. Wymieniony na nowy.'),
]

export function Remarks({ v, p }: Props) { return p === 'a' ? <OnTask v={v} /> : <OnOrder v={v} /> }

const COLUMNS: readonly GridColumn<Task>[] = [
  { header: 'Zadanie', cell: (x) => x.name, fill: true }, { header: 'Dla kogo', cell: (x) => x.who, yields: true }, { header: 'Termin', cell: (x) => x.due, phone: 'end' }, { header: 'Stan', cell: (x) => x.state },
]
function OnTask({ v }: { v: number }) {
  const [open, setOpen] = useState<string | undefined>('Z-48')
  const [said, say] = useSaid()
  const thread = useThread(TASK(v), v)
  const task = TASKS.find((x) => x.id === open)
  return (
    <Win kind="tasks" here={1}>
      <Workbench title="Zadania" count={String(TASKS.length)} detail={task && (
        <Pane title={task.name} status={<Status tone={task.state.tone}>{task.state.text}</Status>} onClose={() => setOpen(undefined)} actions={[{ label: 'Zakończ', onPress: () => say('To próbka: zadanie zostaje na liście.') }, { label: 'Przełóż na jutro', onPress: () => say('To próbka: termin się nie zmienia.') }]}>
          <Section title="Opis"><p>{task.text}</p></Section>
          <Section title="Komentarze"><Thread {...thread} v={v} /></Section>
        </Pane>
      )}>
        <DataGrid label="Zadania" columns={COLUMNS} rows={TASKS} rowKey={(x) => x.id} selected={open} onSelect={(x) => setOpen(x.id)} empty="Brak zadań" />
      </Workbench>
      {said}{thread.after}
    </Win>
  )
}
function OnOrder({ v }: { v: number }) {
  const thread = useThread(ORDER(v), v)
  return (
    <Win kind="orders" here={1}>
      <Page title="Zamówienie 1042" back={{ href: '#1', label: 'Zamówienia' }} action={{ label: 'Spakowane', href: '#spakowane' }} aside={<>
        <Section title="Odbiór" icon={<Truck />}><Facts items={[['Kurier', 'dziś, 16:00'], ['Klient', 'Ewa Zima'], ['Paczek', 1]]} /></Section>
        <Section title="Historia"><Timeline items={[{ text: 'Wydrukowano etykietę', when: 'dziś, 9:10', who: HERE, tone: 'ok' }, { text: 'Zapłacone', when: 'wczoraj, 10:02', tone: 'ok' }]} /></Section>
      </>}>
        <Section title="Co spakować" icon={<Package />}><Rows><Row label="Kubek „Morze”" value="6 szt." /><Row label="Papier na prezent" value="1 szt." /></Rows></Section>
        <Section title="Komentarze" icon={<MessageSquare />}><Thread {...thread} v={v} /></Section>
      </Page>
      {thread.after}
    </Win>
  )
}

export function useThread(start: readonly Said[], v: number, me = HERE) {
  const [items, setItems] = useState(start)
  const [fixing, fix] = useState<string>()
  const [undo, setUndo] = useState<readonly Said[]>()
  const mine = items.filter((x) => x.who === me && !x.gone)
  const change = (id: string, to: Partial<Said>) => setItems(items.map((x) => (x.id === id ? { ...x, ...to } : x)))
  const remove = (id: string) => {
    fix(undefined)
    // Version 3 keeps a trace in place, with the way back on it.
    if (v === 3) return change(id, { gone: true })
    setUndo(items)
    setItems(items.filter((x) => x.id !== id))
  }
  const last = mine.at(-1)
  const acts = useActs(last ? [['fix', 'Popraw ostatni'], ['remove', 'Usuń ostatni']] : [], (id) => { if (last) (id === 'fix' ? fix : remove)(last.id) })
  return {
    me, items, fixing, fix, change, remove, add: (text: string) => setItems([...items, said(`n${items.length}`, me, 'dziś, 14:20', text)]),
    after: <>{undo && <Toast onClose={() => setUndo(undefined)} action={{ label: 'Cofnij', onPress: () => { setItems(undo); setUndo(undefined); document.querySelector<HTMLElement>('.c-list')?.focus({ preventScroll: true }) } }}>Usunięto komentarz.</Toast>}{acts}</>,
  }
}

export function Thread({ v, me, items, fixing, fix, change, remove, add }: Omit<ReturnType<typeof useThread>, 'after'> & { v: number }) {
  const [draft, setDraft] = useState('')
  const list = useRef<HTMLUListElement>(null)
  // The pressed button leaves with its comment. The focus stays on the thread.
  const keep = () => setTimeout(() => { if (document.activeElement === document.body) list.current?.focus({ preventScroll: true }) }, 50)
  const close = (id: string) => { fix(undefined); setTimeout(() => list.current?.querySelector<HTMLElement>(`[data-id="${id}"] .c-first`)?.focus(), 0) }
  return (
    <div className="croft-comments">
      <ul role="list" ref={list} tabIndex={-1} className="c-list">
        {items.map((x) => {
          const mine = x.who === me && !x.gone && fixing !== x.id
          return (
            <li key={x.id} data-id={x.id}>
              <div className="c-head">
                <span><strong>{x.who}</strong> <small>{x.when}</small>{x.fixed && !x.gone && <small className="c-fixed"><Tip text={x.fixed}>poprawiony</Tip></small>}</span>
                {mine && v === 2 && <Dots onFix={() => fix(x.id)} onRemove={() => { remove(x.id); keep() }} />}
              </div>
              {x.gone ? <p className="c-gone">Komentarz usunięty{x.text && <> <button type="button" className="croft-link-button" onClick={() => { change(x.id, { gone: false }); keep() }}>Cofnij</button></>}</p>
                : fixing === x.id ? <Fix text={x.text} onSave={(text) => { if (text !== x.text) change(x.id, { text, fixed: 'Poprawiony dziś o 14:20.' }); close(x.id) }} onCancel={() => close(x.id)} />
                : <p>{x.text}</p>}
              {mine && v !== 2 && <div className="c-acts"><button type="button" className="croft-link-button c-first" onClick={() => fix(x.id)}>Popraw</button><button type="button" className="croft-link-button" onClick={() => { remove(x.id); keep() }}>Usuń</button></div>}
            </li>
          )
        })}
      </ul>
      <Box label="Napisz komentarz" value={draft} onChange={setDraft} />
      <Button label="Dodaj komentarz" onPress={() => { if (draft.trim()) { add(draft.trim()); setDraft('') } else document.querySelector<HTMLElement>('.croft-comments > textarea')?.focus() }} />
    </div>
  )
}

function Dots({ onFix, onRemove }: { onFix: () => void; onRemove: () => void }) {
  const [going, setGoing] = useState(false)
  return (
    <Menu.Root onOpenChange={(open) => { if (open) setGoing(false) }}>
      <Menu.Trigger className="croft-icon c-dots c-first" aria-label="Popraw albo usuń komentarz"><Ellipsis size={18} aria-hidden /></Menu.Trigger>
      <Menu.Portal><Menu.Positioner align="end" sideOffset={4}><Menu.Popup className="croft-popup" finalFocus={!going}>
        <Menu.Item className="croft-item" onClick={() => { setGoing(true); onFix() }}><span className="croft-item-name"><Pencil size={16} aria-hidden />Popraw</span></Menu.Item>
        <Menu.Item className="croft-item" onClick={onRemove}><span className="croft-item-name"><Trash2 size={16} aria-hidden />Usuń</span></Menu.Item>
      </Menu.Popup></Menu.Positioner></Menu.Portal>
    </Menu.Root>
  )
}

/** The comment turns into its field where it stands. */
function Fix({ text, onSave, onCancel }: { text: string; onSave: (text: string) => void; onCancel: () => void }) {
  const [now, setNow] = useState(text)
  const [tried, setTried] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => { const t = setTimeout(() => { const el = box.current?.querySelector('textarea'); el?.focus(); el?.setSelectionRange(text.length, text.length) }, 30); return () => clearTimeout(t) }, [text])
  const save = () => { if (now.trim()) onSave(now.trim()); else { setTried(true); box.current?.querySelector('textarea')?.focus() } }
  return (
    <div className="c-fix" ref={box} onKeyDown={(e) => { if (e.key === 'Escape') { e.stopPropagation(); onCancel() } if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); save() } }}>
      <Box label="Popraw komentarz" value={now} onChange={(x) => { setNow(x); setTried(false) }} bad={tried} />
      {tried && <p className="croft-error" role="alert">Komentarz nie może być pusty. Możesz go usunąć.</p>}
      <div className="croft-actions"><Button label="Zapisz" onPress={save} /><Button label="Anuluj" onPress={onCancel} /></div>
    </div>
  )
}
function Box({ label, value, onChange, bad }: { label: string; value: string; onChange: (text: string) => void; bad?: boolean }) {
  const field = useRef<HTMLTextAreaElement>(null)
  useLayoutEffect(() => {
    const el = field.current!
    if (CSS.supports('field-sizing', 'content')) return
    el.style.height = 'auto'
    el.style.height = `${el.scrollHeight + el.offsetHeight - el.clientHeight}px`
  }, [value])
  return <textarea ref={field} className="croft-input" rows={1} aria-label={label} placeholder={label} aria-invalid={bad || undefined} value={value} onChange={(e) => onChange(e.target.value)} />
}
