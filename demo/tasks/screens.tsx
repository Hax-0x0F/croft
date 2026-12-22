import { CircleCheck, Plus } from 'lucide-react'
import { useState } from 'react'
import { Form, Page, Row, Rows, Section, SelectField, Status, TextField, type Highlights } from '../../src'
import { at, day, daysTo, plural, weekday } from '../shared'
import { byDue, dueText, DUES, isLate, isOpen, ME, PEOPLE, PROJECTS, STATES, type State, type Task } from './data'

export const due = (t: Task) => (isLate(t) ? <Status tone="warn">{dueText(t)}</Status> : dueText(t))

/** The next thing to do, not the worst state: this panel watches nothing. */
export function Mine({ tasks }: { tasks: readonly Task[] }) {
  const mine = tasks.filter((t) => t.who === ME && isOpen(t)).toSorted(byDue)
  const late = mine.filter(isLate)
  const today = mine.filter((t) => t.due && daysTo(t.due) === 0)
  const later = mine.filter((t) => !late.includes(t) && !today.includes(t))
  const waiting = tasks.filter((t) => t.who !== ME && t.state === 'waiting').toSorted(byDue)
  const ended = tasks.filter((t) => t.who === ME && t.ended)
  const week = Array.from({ length: 7 }, (_, i) => i - 6).map((n) => ({ label: weekday(at(n)), value: ended.filter((t) => daysTo(t.ended!) === n).length }))
  const n = late.length + today.length
  const title = n ? `${n} ${plural(n, 'zadanie', 'zadania', 'zadań')} na dziś` : 'Na dziś wszystko zrobione'
  const numbers: Highlights = [
    { label: 'zrobione w 7 dni', value: String(week.reduce((s, p) => s + p.value, 0)), chart: { kind: 'trend', caption: 'Ostatnie 7 dni', points: week } },
    { label: 'moje otwarte', value: String(mine.length), href: '#/tasks' },
  ]
  const list = (items: readonly Task[]) => <Rows>{items.map((t) => <Row key={t.id} label={t.title} note={t.project} value={due(t)} href={`#/tasks/${t.id}`} />)}</Rows>
  const first = [...late, ...today, ...later][0]
  return (
    <Page
      state={{ tone: false, title }} action={first && { label: n ? 'Otwórz pierwsze' : 'Otwórz następne', href: `#/tasks/${first.id}` }} highlights={numbers}
      aside={waiting.length > 0 && (
        <Section title="Czeka u innych">
          <Rows>{waiting.map((t) => <Row key={t.id} label={t.title} note={t.who} value={due(t)} href={`#/tasks/${t.id}`} />)}</Rows>
        </Section>
      )}
    >
      {late.length > 0 && <Section title="Po terminie">{list(late)}</Section>}
      {today.length > 0 && <Section title="Dziś">{list(today)}</Section>}
      {later.length > 0 && <Section title="Później">{list(later)}</Section>}
      {mine.length === 0 && <Section title="Moje"><Rows><Row icon={<CircleCheck />} label="Nie masz otwartych zadań" /></Rows></Section>}
    </Page>
  )
}

const EMPTY: Task = { id: '', title: '', project: PROJECTS[0], who: ME, due: at(0), state: 'todo', text: '', comments: [] }
const names = (all: readonly string[]) => all.map((x) => ({ value: x, label: x }))
export function TaskForm({ task, onSave }: { task?: Task; onSave: (t: Task) => void }) {
  const [draft, setDraft] = useState(task ?? EMPTY)
  const [sent, setSent] = useState(false)
  const set = (change: Partial<Task>) => setDraft((d) => ({ ...d, ...change }))
  const back = task ? { href: `#/tasks/${task.id}`, label: task.title } : { href: '#/tasks', label: 'Zadania' }
  const now = draft.due ? String(daysTo(draft.due)) : 'none'
  const dues = [...(task?.due && !DUES.some((d) => d.value === String(daysTo(task.due!))) ? [{ value: String(daysTo(task.due)), label: day(task.due) }] : []), ...DUES, { value: 'none', label: 'Bez terminu' }]
  return (
    <Page title={task ? 'Zmień zadanie' : 'Nowe zadanie'} back={back}>
      <Form submit={task ? 'Zapisz' : 'Dodaj zadanie'} cancelHref={back.href} onSubmit={() => { setSent(true); if (draft.title.trim()) onSave({ ...draft, title: draft.title.trim() }) }}>
        <TextField label="Nazwa" value={draft.title} onChange={(title) => set({ title })} error={sent && !draft.title.trim() ? 'Wpisz, co jest do zrobienia.' : undefined} />
        <TextField label="Opis" long value={draft.text} onChange={(text) => set({ text })} />
        <SelectField label="Osoba" value={draft.who} onChange={(who) => set({ who })} options={names(PEOPLE)} />
        <SelectField label="Termin" value={now} onChange={(v) => set({ due: v === 'none' ? undefined : at(Number(v)) })} options={dues} />
        <SelectField label="Projekt" value={draft.project} onChange={(project) => set({ project })} options={names(PROJECTS)} />
        {task && <SelectField label="Stan" value={draft.state} onChange={(state) => set({ state })} options={(Object.keys(STATES) as State[]).map((value) => ({ value, label: STATES[value] }))} />}
      </Form>
    </Page>
  )
}
export const ADD = { label: 'Dodaj zadanie', icon: <Plus size={18} aria-hidden />, href: '#/tasks/new' }
