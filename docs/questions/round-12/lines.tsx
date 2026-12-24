// Question 1: lines between the columns. The two tables of the library, and a rule of CSS for each version.
import { HardDrive } from 'lucide-react'
import { useState } from 'react'
import { DataGrid, DataTable, Facts, Page, Pane, Section, Status, useSorted, Workbench, type Column, type GridColumn, type UpTo5 } from '../../../src'
import { DEVICES, gb, hours, TASKS, type Device, type Task } from './data'
import { useActs, useSaid, useSlot, Win, type Props } from './shared'

const TASK: readonly GridColumn<Task>[] = [
  { header: 'Zadanie', cell: (x) => x.name, fill: true, sort: (x) => x.name },
  { header: 'Projekt', cell: (x) => x.project, yields: true, sort: (x) => x.project },
  { header: 'Dla kogo', cell: (x) => x.who, sort: (x) => x.who },
  { header: 'Praca', cell: (x) => hours(x.hours), numeric: true, yields: true, sort: (x) => x.hours || 0 },
  { header: 'Termin', cell: (x) => x.due, phone: 'end', sort: (x) => x.days },
  { header: 'Stan', cell: (x) => x.state, sort: (x) => x.state.text },
]
const DEVICE: UpTo5<Column<Device>, Column<Device> & { href?: never }> = [
  { header: 'Urządzenie', cell: (x) => x.name, sort: (x) => x.name },
  { header: 'Ostatnia kopia', cell: (x) => x.last, sort: (x) => x.ago },
  { header: 'Rozmiar', cell: (x) => gb(x.size), numeric: true, sort: (x) => x.size },
  { header: 'Stan', cell: (x) => x.state, sort: (x) => x.state.text },
]

export function Lines({ v, p }: Props) { return <div className="lines" data-lines={v}>{p === 'a' ? <Dense /> : <Usual />}</div> }

function Dense() {
  const [open, setOpen] = useState<string>()
  const [text, setText] = useState('')
  const [said, say] = useSaid()
  const list = useSorted(TASKS.filter((x) => `${x.name} ${x.who}`.toLowerCase().includes(text.trim().toLowerCase())), TASK, { by: 'Termin' })
  const task = TASKS.find((x) => x.id === open)
  const acts = useActs([['side', task ? 'Zamknij szczegóły' : 'Otwórz szczegóły']], () => setOpen(task ? undefined : 'Z-52'))
  return (
    <Win kind="tasks" here={1}>
      <Workbench title="Zadania" count={String(list.rows.length)} search={{ label: 'Szukaj zadania', value: text, onChange: setText }}
        detail={task && (
          <Pane title={task.name} status={<Status tone={task.state.tone}>{task.state.text}</Status>} onClose={() => setOpen(undefined)} actions={[{ label: 'Zakończ', onPress: () => say('To próbka: zadanie zostaje na liście.') }, { label: 'Przełóż na jutro', onPress: () => say('To próbka: termin się nie zmienia.') }]}>
            <Section title="Opis"><p>{task.text}</p></Section>
            <Section title="Dane"><Facts items={[['Projekt', task.project], ['Dla kogo', task.who], ['Termin', task.due], ['Praca', hours(task.hours) || '–']]} /></Section>
          </Pane>
        )}>
        <DataGrid label="Zadania" columns={TASK} {...list} rowKey={(x) => x.id} selected={open} onSelect={(x) => setOpen(x.id)} empty="Brak zadań" />
      </Workbench>
      {said}{acts}
    </Win>
  )
}

function Usual() {
  const list = useSorted(DEVICES, DEVICE, { by: 'Ostatnia kopia', down: true })
  // The column of help stands for any column beside a page.
  const open = !!useSlot('.croft-help')
  const acts = useActs([['side', open ? 'Zamknij kolumnę obok' : 'Otwórz kolumnę obok']], () => document.querySelector<HTMLElement>('.croft-corner button[aria-label="Pomoc"]')?.click())
  return (
    <Win kind="copies" here={1} help={[{ title: 'Ostatnia kopia', text: 'Czas, w którym skończyła się ostatnia udana kopia.' }, { title: 'Rozmiar', text: 'Miejsce, które zajmują wszystkie kopie urządzenia.' }]}>
      <Page title="Urządzenia" action={{ label: 'Dodaj urządzenie', href: '#nowe' }}>
        <DataTable label="Urządzenia" columns={DEVICE} {...list} rowKey={(x) => x.id} rowHref={(x) => `#${x.id}`} rowIcon={() => <HardDrive />} empty={{ title: 'Brak urządzeń' }} />
      </Page>
      {acts}
    </Win>
  )
}
