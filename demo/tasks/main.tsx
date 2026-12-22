import { FlaskConical, ListTodo, Sun, SquareCheckBig } from 'lucide-react'
import { StrictMode, useState, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { CroftProvider, Page, Shell, type HelpItem, type Notice } from '../../src'
import { go, useHash } from '../shared'
import { THEME } from '../theme'
import { dueText, isLate, ME, TASKS, type Task } from './data'
import { TaskList } from './list'
import { Trials } from './results'
import { Mine, TaskForm } from './screens'
import { Trial } from './trial'
import { load, nextVariant, save as store, type Result, type Variant } from './trials'

const HELP: Record<string, HelpItem[]> = {
  '': [{ title: 'Co jest na dziś', text: 'Zadania z dzisiejszym terminem i te po terminie. Na górze stoi najstarsze.' }],
  tasks: [
    { title: 'Czeka', text: 'Nic teraz nie zrobisz, bo ktoś ma odpowiedzieć albo coś przysłać.' },
    { title: 'Pokaż nowe', text: 'Zadania od innych pojawiają się na liście dopiero, gdy klikniesz.' },
    { title: 'Klawiatura', text: 'Strzałki w górę i w dół przechodzą między zadaniami, Enter otwiera szczegóły.' },
  ],
}

function App() {
  const hash = useHash()
  const [tasks, setTasks] = useState(TASKS)
  const [results, setResults] = useState(load)
  const [trial, setTrial] = useState<{ variant: Variant; seed: number }>()
  const [, section = '', id, act] = hash.split('/')
  const task = tasks.find((t) => t.id === id)
  const notices: Notice[] = [
    ...tasks.filter((t) => isLate(t) && t.who === ME).map((t) => ({ id: t.id, tone: 'warn' as const, text: t.title, note: `Termin: ${dueText(t).toLowerCase()}`, href: `#/tasks/${t.id}` })),
    { id: 'comment', tone: 'off', text: 'Kasia Sowa komentuje: Sprawdzić tekst strony głównej', note: 'Wczoraj, 14:40', href: '#/tasks/Z-44' },
  ]
  const save = (t: Task) => {
    const saved = t.id ? t : { ...t, id: `Z-${1 + Math.max(61, ...tasks.map((x) => Number(x.id.slice(2))))}` }
    setTasks(t.id ? tasks.map((x) => (x.id === t.id ? t : x)) : [...tasks, saved])
    go(`#/tasks/${saved.id}`)
  }
  const record = (next: Result[]) => { store(next); setResults(next) }
  const screens: Record<string, () => ReactNode> = {
    '': () => <Mine tasks={tasks} />,
    tasks: () => (id === 'new' ? <TaskForm onSave={save} /> : act === 'edit' ? task ? <TaskForm key={id} task={task} onSave={save} /> : <Page title="Nie ma takiego zadania" back={{ href: '#/tasks', label: 'Zadania' }}>{null}</Page>
      : <TaskList key={id} start={id} tasks={tasks} setTasks={setTasks} />),
    trials: () => (trial ? <Trial key={trial.seed} {...trial} onCancel={() => setTrial(undefined)} onFinish={(r) => { record([...results, r]); setTrial(undefined) }} />
      : <Trials results={results} onStart={() => setTrial({ variant: nextVariant(results), seed: Date.now() })} onClear={() => record([])} />),
  }
  const item = (href: string, label: string, Icon: typeof Sun) => ({ href, label, icon: <Icon size={20} aria-hidden /> })
  return (
    <CroftProvider lang="pl" theme={THEME}>
      <Shell
        name="Zadania" notices={notices} help={HELP[section] ?? HELP['']} logo={<SquareCheckBig size={22} aria-hidden />} current={section ? `#/${section}` : '#/'}
        account={{ name: ME, items: [{ label: 'Moje zadania', href: '#/' }] }}
        nav={[item('#/', 'Moje', Sun), item('#/tasks', 'Zadania', ListTodo)]} more={[{ title: 'Makieta', items: [item('#/trials', 'Próby', FlaskConical)] }]}
      >{(screens[section] ?? screens[''])()}</Shell>
    </CroftProvider>
  )
}

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
