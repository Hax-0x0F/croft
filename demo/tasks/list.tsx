import { Check, Pencil } from 'lucide-react'
import { useEffect, useEffectEvent, useMemo, useState } from 'react'
import {
  Button, Comments, DataGrid, Facts, Pane, Section, Segmented, Toast, useAddress, useFilter, useOpenEntry, useSorted, Workbench, type EmptyState, type GridColumn,
} from '../../src'
import { f, NOW } from '../shared'
import { due, INCOMING, isOpen, ME, PEOPLE, PROJECTS, REFUSED, STATES, type State, type Task } from './data'
import { ADD, EditTask } from './screens'

const COLUMNS: readonly GridColumn<Task>[] = [
  { header: 'Zadanie', cell: (t) => t.title, fill: true, sort: (t) => t.title }, { header: 'Projekt', cell: (t) => t.project, yields: true, sort: (t) => t.project },
  { header: 'Osoba', cell: (t) => t.who, sort: (t) => t.who }, { header: 'Stan', cell: (t) => ({ tone: 'off', text: STATES[t.state] }), phone: 'hide', yields: true, sort: (t) => STATES[t.state] },
  { header: 'Termin', cell: due, phone: 'end', sort: (t) => t.due?.getTime() ?? Number.MAX_SAFE_INTEGER },
]
const OPEN: readonly State[] = ['todo', 'doing', 'waiting']
const names = (all: readonly string[]) => all.map((x) => ({ value: x, label: x }))

const VIEWS = ['otwarte', 'zrobione'] as const

export function TaskList({ tasks, setTasks }: { tasks: readonly Task[]; setTasks: (next: readonly Task[]) => void }) {
  const [view, setView] = useAddress('widok', 'otwarte', VIEWS)
  const shown = view === 'otwarte' ? 'open' : 'done'
  const [query, setQuery] = useAddress('szukaj', '')
  const [checked, setChecked] = useState<ReadonlySet<string>>(new Set())
  const [openId, setOpenId] = useOpenEntry('wpis')
  // The task whose fields are open. Back can close the task, and then its fields close too.
  const [editId, setEditId] = useState<string>()
  const editing = editId !== undefined && editId === openId
  if (editId !== undefined && !editing) setEditId(undefined)
  // A link to a task that is done shows the list that has it.
  useEffect(() => {
    if (tasks.some((t) => t.id === openId && !isOpen(t))) setView('zrobione')
  // oxlint-disable-next-line react/exhaustive-deps -- only when the screen opens, not when the person finishes a task
  }, [])
  const [focus, setFocus] = useState<{ key: string }>()
  const [said, setSaid] = useState<{ text: string; before: readonly Task[] }>()
  const [drafts, setDrafts] = useState<Readonly<Record<string, string>>>({})
  const [arrived, setArrived] = useState(0)
  const who = useFilter({ label: 'Osoba', all: 'Wszyscy', options: names(PEOPLE), address: 'osoba' })
  const project = useFilter({ label: 'Projekt', all: 'Każdy projekt', options: names(PROJECTS), address: 'projekt' })
  const state = useFilter({ label: 'Stan', all: 'Każdy stan', options: OPEN.map((value) => ({ value, label: STATES[value] })), address: 'stan' })
  // Tasks from others wait behind a button: the list never moves under the reader's hand.
  const known = INCOMING.filter((t) => tasks.some((x) => x.id === t.id)).length
  useEffect(() => {
    const timer = setInterval(() => setArrived((n) => Math.min(INCOMING.length, n + 1)), 15_000)
    return () => clearInterval(timer)
  }, [])
  const fresh = INCOMING.slice(known, Math.max(known, arrived))

  const needle = query.trim().toLowerCase()
  // Kept until something that it reads changes, so that opening a task does not filter and sort thousands again.
  const matching = useMemo(() => tasks.filter((t) => isOpen(t) === (shown === 'open') && (shown === 'done' || state.has(t.state)) && who.has(t.who) && project.has(t.project)
    && (!needle || `${t.title} ${t.text}`.toLowerCase().includes(needle))),
  // oxlint-disable-next-line react/exhaustive-deps -- `has` reads the values of its filter
  [tasks, shown, state.values, who.values, project.values, needle])
  const sorted = useSorted(matching, COLUMNS, { by: 'Termin' }, { address: 'sort' })
  const { rows } = sorted
  // While fields are open, their task stays, also when a filter or a search takes its row out of the list.
  const open = (editing ? tasks : rows).find((t) => t.id === openId)
  const picked = new Set(rows.filter((t) => checked.has(t.id)).map((t) => t.id))
  const empty: EmptyState = tasks.length === 0 ? { title: 'Nie ma jeszcze zadań', action: ADD }
    : shown === 'open' ? { done: true, title: 'Wszystko zrobione', text: 'Nowe zadania pojawią się tutaj.' }
      : { title: 'Nic jeszcze nie jest zrobione' }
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
  const many = (text: string, next: Partial<Task>) => { change(picked, `${text}: ${f.number(picked.size)}`, next); setChecked(new Set()) }
  // Some tasks the server refuses to give away: they stay ticked, and the bar says why.
  const [refused, setRefused] = useState<{ all: number; rows: readonly { name: string; reason: string }[] }>()
  const [assigning, setAssigning] = useState(false)
  const assign = () => {
    const bad = tasks.filter((t) => picked.has(t.id) && REFUSED[t.id])
    const good = new Set([...picked].filter((id) => !REFUSED[id]))
    if (good.size) change(good, `Przypisane do Ciebie: ${f.number(good.size)}`, { who: ME })
    setChecked(new Set(bad.map((t) => t.id)))
    setRefused(bad.length ? { all: picked.size, rows: bad.map((t) => ({ name: t.title, reason: REFUSED[t.id] })) } : undefined)
  }
  const again = useEffectEvent(assign)
  useEffect(() => {
    if (!assigning) return
    const timer = setTimeout(() => { setAssigning(false); again() }, 900)
    return () => clearTimeout(timer)
  }, [assigning])
  // Tasks that have come since stay: one of them can be open, with fields that are not saved.
  const undo = (before: readonly Task[]) => { setRefused(undefined); setTasks([...before, ...tasks.filter((t) => !before.some((b) => b.id === t.id))]); setSaid(undefined) }
  const comment = (t: Task, text: string) => setTasks(tasks.map((x) => (x.id === t.id ? { ...x, comments: [...x.comments, { who: ME, at: NOW, text }] } : x)))
  return (
    <>
      <Workbench
        title="Zadania" count={f.number(rows.length)} filters={shown === 'open' ? [who, project, state] : [who, project]}
        add={ADD} search={{ label: 'Szukaj zadań', value: query, onChange: setQuery }} fresh={{ count: fresh.length, onShow: () => setTasks([...tasks, ...fresh]) }}
        tools={<Segmented label="Które" value={view} onChange={setView} options={[{ value: 'otwarte', label: 'Otwarte' }, { value: 'zrobione', label: 'Zrobione' }]} />}
        selection={{ count: picked.size, onClear: () => setChecked(new Set()), failures: refused && {
          text: `Przypisano ${f.number(refused.all - refused.rows.length)} z ${f.number(refused.all)}. ${f.number(refused.rows.length)} nie.`,
          title: `Nie przypisano ${f.number(refused.rows.length)} z ${f.number(refused.all)}`, items: refused.rows,
          // Taken away while it tries, as with a server that has not answered yet.
          onRetry: () => { setRefused(undefined); setAssigning(true) },
        }, actions: (
          <>
            {shown === 'open' ? <Button label="Zakończ" onPress={() => many('Zrobione zadania', { state: 'done', ended: NOW })} /> : <Button label="Otwórz ponownie" onPress={() => many('Otwarte ponownie', { state: 'todo', ended: undefined })} />}
            <Button label="Przypisz do mnie" busy={assigning} onPress={assign} />
          </>
        ) }}
        detail={open && (
          <Pane
            title={open.title} onClose={() => { setFocus({ key: open.id }); setOpenId(undefined) }}
            actions={[
              isOpen(open) ? { label: 'Zakończ', icon: <Check size={18} aria-hidden />, onPress: () => leave(open, 'Zadanie zrobione', { state: 'done', ended: NOW }) } : { label: 'Otwórz ponownie', onPress: () => leave(open, 'Zadanie otwarte ponownie', { state: 'todo', ended: undefined }) },
              { label: 'Zmień', icon: <Pencil size={18} aria-hidden />, onPress: () => setEditId(open.id) },
              { label: 'Usuń', danger: true, onPress: () => leave(open, 'Zadanie usunięte') },
            ]}
          >
            <Section title="Zadanie">
              {open.text && <p>{open.text}</p>}
              <Facts items={[['Osoba', open.who], ['Termin', due(open)], ['Stan', STATES[open.state]], ['Projekt', open.project]]} />
            </Section>
            <Section title="Komentarze">
              <Comments
                items={open.comments.map((c) => ({ who: c.who, when: c.at, text: c.text }))} onAdd={(text) => comment(open, text)}
                draft={drafts[open.id] ?? ''} onDraft={(text) => setDrafts({ ...drafts, [open.id]: text })}
              />
            </Section>
          </Pane>
        )}
      >
        <DataGrid label="Zadania" {...sorted} columns={COLUMNS} rowKey={(t) => t.id} selected={open?.id} onSelect={(t) => { setOpenId(t.id); if (t.id !== openId) setEditId(undefined) }} focus={focus} checked={checked} onCheck={setChecked} empty={empty} />
      </Workbench>
      {editing && open && <EditTask key={open.id} task={open} onClose={() => setEditId(undefined)} onSave={(changes) => {
        // Only the changed fields go over the task as it is now.
        const saved = { ...open, ...changes }
        setTasks(tasks.map((x) => (x.id === open.id ? { ...saved, ended: saved.state === 'done' ? saved.ended ?? NOW : undefined } : x)))
        setEditId(undefined)
      }} />}
      {said && <Toast onClose={() => setSaid(undefined)} action={{ label: 'Cofnij', onPress: () => undo(said.before) }}>{said.text}</Toast>}
    </>
  )
}
