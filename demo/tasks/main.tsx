import { FlaskConical, ListTodo, Sun, SquareCheckBig } from 'lucide-react'
import { StrictMode, useEffect, useState, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { AddressProvider, CroftProvider, hashAddress, Shell, type HelpItem, type Notice } from '../../src'
import { at, f, go, now, upper, useHash } from '../shared'
import { THEME } from '../theme'
import { ARCHIVE, isLate, ME, TASKS, type Task } from './data'
import { TaskList } from './list'
import { Trials } from './results'
import { Mine, NewTask } from './screens'
import { Trial } from './trial'
import { load, nextVariant, save as store, type Result, type Variant } from './trials'

const HELP: Record<string, HelpItem[]> = {
  '': [{ title: 'Co jest na dziś', text: 'Zadania z dzisiejszym terminem i te po terminie. Na górze stoi najstarsze.' }],
  tasks: [
    { title: 'Czeka', text: 'Nic teraz nie zrobisz, bo ktoś ma odpowiedzieć albo coś przysłać.' },
    { title: 'Pokaż nowe', text: 'Zadania od innych pojawiają się na liście dopiero, gdy klikniesz.' },
    { title: 'Klawiatura', text: 'Strzałki w górę i w dół przechodzą między zadaniami, Enter otwiera szczegóły.' },
    { title: 'Adres', text: 'Filtry, kolejność, szukanie i otwarte zadanie są w adresie strony. Skopiowany link pokazuje tę samą listę.' },
  ],
}

function App() {
  const hash = useHash()
  const [tasks, setTasks] = useState<readonly Task[]>(() => [...TASKS, ...ARCHIVE])
  const [results, setResults] = useState(load)
  const [trial, setTrial] = useState<{ variant: Variant; seed: number }>()
  // What follows "?" is the view of a list, which the library reads.
  const [, section = '', id] = hash.split('?')[0].split('/')
  // An old link names the task in the path. It becomes the address of the list with that task open.
  useEffect(() => { if (section === 'tasks' && id && id !== 'new') location.replace(`#/tasks?wpis=${id}`) }, [section, id])
  const notices: Notice[] = [
    ...tasks.filter((t) => isLate(t) && t.who === ME).map((t) => ({ id: t.id, tone: 'warn' as const, text: t.title, note: `Termin: ${f.day(t.due!)}`, href: `#/tasks?wpis=${t.id}` })),
    { id: 'comment', tone: 'off', text: 'Kasia Sowa komentuje: Sprawdzić tekst strony głównej', note: upper(f.when(at(-1, 14, 40))), href: '#/tasks?wpis=Z-44' },
  ]
  const save = (t: Task) => {
    const saved = { ...t, id: `Z-${1 + Math.max(61, ...tasks.map((x) => Number(x.id.slice(2))))}` }
    setTasks([...tasks, saved])
    go(`#/tasks?wpis=${saved.id}`)
  }
  const record = (next: Result[]) => { store(next); setResults(next) }
  const screens: Record<string, () => ReactNode> = {
    '': () => <Mine tasks={tasks} />,
    tasks: () => (id === 'new' ? <NewTask onSave={save} /> : <TaskList tasks={tasks} setTasks={setTasks} />),
    trials: () => (trial ? <Trial key={trial.seed} {...trial} onCancel={() => setTrial(undefined)} onFinish={(r) => { record([...results, r]); setTrial(undefined) }} />
      : <Trials results={results} onStart={() => setTrial({ variant: nextVariant(results), seed: Date.now() })} onClear={() => record([])} />),
  }
  const item = (href: string, label: string, Icon: typeof Sun) => ({ href, label, icon: <Icon size={20} aria-hidden /> })
  return (
    <AddressProvider address={hashAddress}><CroftProvider lang="pl" now={now} theme={THEME}>
      <Shell
        name="Zadania" notices={notices} help={HELP[section] ?? HELP['']} logo={<SquareCheckBig size={22} aria-hidden />} current={section ? `#/${section}` : '#/'}
        account={{ name: ME, items: [{ label: 'Moje zadania', href: '#/' }] }}
        nav={[item('#/', 'Moje', Sun), item('#/tasks', 'Zadania', ListTodo)]} more={[{ title: 'Makieta', items: [item('#/trials', 'Próby', FlaskConical)] }]}
      >{(screens[section] ?? screens[''])()}</Shell>
    </CroftProvider></AddressProvider>
  )
}

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
