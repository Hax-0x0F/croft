import { CircleCheck, Plus } from 'lucide-react'
import { useState } from 'react'
import { Button, DateField, EditPane, Form, Page, Row, Rows, Section, SelectField, Status, TextField, useEdit, type Cell, type Highlights } from '../../src'
import { at, changesIn, daysTo, NOW, plural, weekday } from '../shared'
import { byDue, dueText, DUES, isLate, isOpen, ME, PEOPLE, PROJECTS, STATES, type State, type Task } from './data'

export const dueCell = (t: Task): Cell => (isLate(t) ? { tone: 'warn', text: dueText(t) } : dueText(t))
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
  // Five of each list at most, and the way to the rest.
  const list = (items: readonly Task[], note: (t: Task) => string = (t) => t.project) => (
    <>
      <Rows>{items.slice(0, 5).map((t) => <Row key={t.id} label={t.title} note={note(t)} value={due(t)} href={`#/tasks?wpis=${t.id}`} />)}</Rows>
      {items.length > 5 && <Button label={`Pokaż wszystkie (${items.length})`} href="#/tasks" />}
    </>
  )
  const first = [...late, ...today, ...later][0]
  return (
    <Page
      state={{ tone: false, title }} action={first && { label: n ? 'Otwórz pierwsze' : 'Otwórz następne', href: `#/tasks?wpis=${first.id}` }} highlights={numbers}
      aside={waiting.length > 0 && (
        <Section title="Czeka u innych">{list(waiting, (t) => t.who)}</Section>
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
function Fields({ draft, set, sent, state }: { draft: Task; set: (change: Partial<Task>) => void; sent: boolean; state?: boolean }) {
  return (
    <>
      <TextField label="Nazwa" value={draft.title} onChange={(title) => set({ title })} error={sent && !draft.title.trim() ? 'Wpisz, co jest do zrobienia.' : undefined} />
      <TextField label="Opis" optional long value={draft.text} onChange={(text) => set({ text })} />
      <SelectField label="Osoba" value={draft.who} onChange={(who) => set({ who })} options={names(PEOPLE)} />
      <DateField label="Termin" optional value={draft.due} onChange={(due) => set({ due })} today={NOW} ready={DUES} empty="Bez terminu" />
      <SelectField label="Projekt" value={draft.project} onChange={(project) => set({ project })} options={names(PROJECTS)} />
      {state && <SelectField label="Stan" value={draft.state} onChange={(next) => set({ state: next })} options={(Object.keys(STATES) as State[]).map((value) => ({ value, label: STATES[value] }))} />}
    </>
  )
}
function useDraft(start: Task, save: (t: Task) => void) {
  const [draft, setDraft] = useState(start)
  const [sent, setSent] = useState(false)
  return {
    changed: changesIn(draft, start) > 0,
    fields: { draft, sent, set: (change: Partial<Task>) => setDraft((d) => ({ ...d, ...change })) },
    submit: () => { setSent(true); if (draft.title.trim()) save({ ...draft, title: draft.title.trim() }) },
  }
}
export function NewTask({ onSave }: { onSave: (t: Task) => void }) {
  const { changed, fields, submit } = useDraft(EMPTY, onSave)
  return (
    <Page title="Nowe zadanie" back={{ href: '#/tasks', label: 'Zadania' }}>
      <Form submit="Dodaj zadanie" cancelHref="#/tasks" changed={changed} onSubmit={submit}><Fields {...fields} /></Form>
    </Page>
  )
}
/** In the right column, so that the list stays in view. "Zapisz" sends only the fields that the person changed. */
export function EditTask({ task, onSave, onClose }: { task: Task; onSave: (changes: Partial<Task>) => void; onClose: () => void }) {
  const edit = useEdit(task)
  const [sent, setSent] = useState(false)
  const save = (changes: Partial<Task>) => {
    setSent(true)
    if (edit.draft.title.trim()) onSave(changes.title === undefined ? changes : { ...changes, title: changes.title.trim() })
  }
  return <EditPane title="Zmień zadanie" edit={edit} onSave={save} onClose={onClose}><Fields draft={edit.draft} set={edit.set} sent={sent} state /></EditPane>
}
export const ADD = { label: 'Dodaj zadanie', icon: <Plus size={18} aria-hidden />, href: '#/tasks/new' }
