import { Check, Pencil } from 'lucide-react'
import { useEffect, useState } from 'react'
import {
  Button, Comments, DataGrid, Facts, Pane, Section, Segmented, Toast, useFilter, useSorted, Workbench, type GridColumn,
} from '../../src'
import { NOW, when } from '../shared'
import { INCOMING, isOpen, ME, PEOPLE, PROJECTS, STATES, type State, type Task } from './data'
import { ADD, due, EditTask } from './screens'

const COLUMNS: readonly GridColumn<Task>[] = [
  { header: 'Zadanie', cell: (t) => t.title, fill: true, sort: (t) => t.title }, { header: 'Projekt', cell: (t) => t.project, yields: true, sort: (t) => t.project },
  { header: 'Osoba', cell: (t) => t.who, sort: (t) => t.who }, { header: 'Stan', cell: (t) => STATES[t.state], phone: 'hide', yields: true, sort: (t) => STATES[t.state] },
  { header: 'Termin', cell: due, phone: 'end', sort: (t) => t.due?.getTime() ?? Number.MAX_SAFE_INTEGER },
]
const OPEN: readonly State[] = ['todo', 'doing', 'waiting']
const names = (all: readonly string[]) => all.map((x) => ({ value: x, label: x }))

export function TaskList({ tasks, setTasks, start }: { tasks: readonly Task[]; setTasks: (next: readonly Task[]) => void; start?: string }) {
  const [shown, setShown] = useState<'open' | 'done'>(tasks.some((t) => t.id === start && !isOpen(t)) ? 'done' : 'open')
  const [query, setQuery] = useState('')
  const [checked, setChecked] = useState<ReadonlySet<string>>(new Set())
  const [openId, setOpenId] = useState(start)
  const [editing, setEditing] = useState(false)
  const [focus, setFocus] = useState<{ key: string }>()
  const [said, setSaid] = useState<{ text: string; before: readonly Task[] }>()
  const [drafts, setDrafts] = useState<Readonly<Record<string, string>>>({})
  const [arrived, setArrived] = useState(0)
  const who = useFilter({ label: 'Osoba', all: 'Wszyscy', options: names(PEOPLE) })
  const project = useFilter({ label: 'Projekt', all: 'Każdy projekt', options: names(PROJECTS) })
  const state = useFilter({ label: 'Stan', all: 'Każdy stan', options: OPEN.map((value) => ({ value, label: STATES[value] })) })
  // Tasks from others wait behind a button: the list never moves under the reader's hand.
  const known = INCOMING.filter((t) => tasks.some((x) => x.id === t.id)).length
  useEffect(() => {
    const timer = setInterval(() => setArrived((n) => Math.min(INCOMING.length, n + 1)), 15_000)
    return () => clearInterval(timer)
  }, [])
  const fresh = INCOMING.slice(known, Math.max(known, arrived))

  const needle = query.trim().toLowerCase()
  const sorted = useSorted(tasks.filter((t) => isOpen(t) === (shown === 'open') && (shown === 'done' || state.has(t.state)) && who.has(t.who) && project.has(t.project)
    && (!needle || `${t.title} ${t.text}`.toLowerCase().includes(needle))), COLUMNS, { by: 'Termin' })
  const { rows } = sorted
  // While fields are open, their task stays, also when a filter or a search takes its row out of the list.
  const open = (editing ? tasks : rows).find((t) => t.id === openId)
  const picked = new Set(rows.filter((t) => checked.has(t.id)).map((t) => t.id))
  const change = (ids: ReadonlySet<string>, text: string, next: Partial<Task> | undefined) => {
    setSaid({ text, before: tasks })
    setTasks(next ? tasks.map((t) => (ids.has(t.id) ? { ...t, ...next } : t)) : tasks.filter((t) => !ids.has(t.id)))
  }
  /** The open task leaves the list, so the next one opens in its place. */
  const leave = (t: Task, text: string, next?: Partial<Task>) => {
    const at = rows.indexOf(t)
    const other = rows[at + 1] ?? rows[at - 1]
    change(new Set([t.id]), text, next)
    setOpenId(other?.id)
    if (other) setFocus({ key: other.id })
  }
  const many = (text: string, next: Partial<Task>) => { change(picked, `${text}: ${picked.size}`, next); setChecked(new Set()) }
  // Tasks that have come since stay: one of them can be open, with fields that are not saved.
  const undo = (before: readonly Task[]) => { setTasks([...before, ...tasks.filter((t) => !before.some((b) => b.id === t.id))]); setSaid(undefined) }
  const comment = (t: Task, text: string) => setTasks(tasks.map((x) => (x.id === t.id ? { ...x, comments: [...x.comments, { who: ME, at: NOW, text }] } : x)))
  return (
    <>
      <Workbench
        title="Zadania" count={String(rows.length)} filters={shown === 'open' ? [who, project, state] : [who, project]}
        add={ADD} search={{ label: 'Szukaj zadań', value: query, onChange: setQuery }} fresh={{ count: fresh.length, onShow: () => setTasks([...tasks, ...fresh]) }}
        tools={<Segmented label="Które" value={shown} onChange={setShown} options={[{ value: 'open', label: 'Otwarte' }, { value: 'done', label: 'Zrobione' }]} />}
        selection={{ count: picked.size, onClear: () => setChecked(new Set()), actions: (
          <>
            {shown === 'open' ? <Button label="Zakończ" onPress={() => many('Zrobione zadania', { state: 'done', ended: NOW })} /> : <Button label="Otwórz ponownie" onPress={() => many('Otwarte ponownie', { state: 'todo', ended: undefined })} />}
            <Button label="Przypisz do mnie" onPress={() => many('Przypisane do Ciebie', { who: ME })} />
          </>
        ) }}
        detail={open && (
          <Pane
            title={open.title} onClose={() => { setFocus({ key: open.id }); setOpenId(undefined) }}
            actions={[
              isOpen(open) ? { label: 'Zakończ', icon: <Check size={18} aria-hidden />, onPress: () => leave(open, 'Zadanie zrobione', { state: 'done', ended: NOW }) } : { label: 'Otwórz ponownie', onPress: () => leave(open, 'Zadanie otwarte ponownie', { state: 'todo', ended: undefined }) },
              { label: 'Zmień', icon: <Pencil size={18} aria-hidden />, onPress: () => setEditing(true) },
              { label: 'Usuń', danger: true, onPress: () => leave(open, 'Zadanie usunięte') },
            ]}
          >
            <Section title="Zadanie">
              {open.text && <p>{open.text}</p>}
              <Facts items={[['Osoba', open.who], ['Termin', due(open)], ['Stan', STATES[open.state]], ['Projekt', open.project]]} />
            </Section>
            <Section title="Komentarze">
              <Comments
                items={open.comments.map((c) => ({ who: c.who, when: when(c.at), text: c.text }))} onAdd={(text) => comment(open, text)}
                draft={drafts[open.id] ?? ''} onDraft={(text) => setDrafts({ ...drafts, [open.id]: text })}
              />
            </Section>
          </Pane>
        )}
      >
        <DataGrid label="Zadania" {...sorted} columns={COLUMNS} rowKey={(t) => t.id} selected={open?.id} onSelect={(t) => { setOpenId(t.id); if (t.id !== openId) setEditing(false) }} focus={focus} checked={checked} onCheck={setChecked}
          empty={tasks.some((t) => isOpen(t) === (shown === 'open')) ? 'Żadne zadanie nie pasuje do filtrów.' : 'Nie ma tu żadnych zadań.'} />
      </Workbench>
      {editing && open && <EditTask key={open.id} task={open} onSave={(t) => { setTasks(tasks.map((x) => (x.id === t.id ? { ...t, ended: t.state === 'done' ? t.ended ?? NOW : undefined } : x))); setEditing(false) }} onClose={() => setEditing(false)} />}
      {said && <Toast onClose={() => setSaid(undefined)} action={{ label: 'Cofnij', onPress: () => undo(said.before) }}>{said.text}</Toast>}
    </>
  )
}
