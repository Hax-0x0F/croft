import { CircleCheck, Flame, UserCheck } from 'lucide-react'
import { useState } from 'react'
import { Button, Code, DataGrid, Facts, More, NoteButton, Pane, Raw, Row, Rows, Section, Select, Status, Toast, useFilter, useSorted, Workbench, type CellState, type GridColumn } from '../../src'
import { CLIENTS, clientName, plural, SEVERITY, STATE, type Alert, type Severity, type State } from './data'

const severity = (a: Alert): CellState => ({ tone: SEVERITY[a.severity].tone, text: SEVERITY[a.severity].label })
const count = (n: number) => `${n} ${plural(n, 'alert', 'alerty', 'alertów')}`
const LEVELS = (Object.keys(SEVERITY) as Severity[]).map((value) => ({ value, label: SEVERITY[value].label }))
const COLUMNS: readonly GridColumn<Alert>[] = [
  { header: 'Ważność', cell: severity, sort: (a) => -SEVERITY[a.severity].rank }, { header: 'Alert', cell: (a) => a.title, fill: true, sort: (a) => a.title },
  { header: 'Zakład', cell: (a) => clientName(a.client), sort: (a) => clientName(a.client) }, { header: 'Host', cell: (a) => a.host, code: true, yields: true, sort: (a) => a.host },
  // Numbers grow with time, also over midnight.
  { header: 'Stan', cell: (a) => STATE[a.state], yields: true, sort: (a) => STATE[a.state] }, { header: 'Czas', cell: (a) => a.raised, numeric: true, sort: (a) => Number(a.id) },
]

export function Alerts({ alerts, setAlerts, client: preset, onIncident }: {
  alerts: Alert[]; setAlerts: (next: Alert[]) => void; client?: string; onIncident: (a: Alert) => string
}) {
  const [query, setQuery] = useState('')
  const level = useFilter({ label: 'Ważność', all: 'Każda ważność', options: LEVELS })
  const client = useFilter({ label: 'Zakład', all: 'Wszystkie zakłady', options: CLIENTS.map((c) => ({ value: c.id, label: c.name })), initial: preset ? [preset] : [] })
  const [state, setState] = useState<'open' | State>('open')
  const [openId, setOpenId] = useState<string>()
  const [checked, setChecked] = useState<ReadonlySet<string>>(new Set())
  const [focus, setFocus] = useState<{ key: string }>()
  const [undo, setUndo] = useState<{ text: string; before?: Alert[] }>()

  const needle = query.trim().toLowerCase()
  // The data comes newest first, so equal rows stay in that order.
  const sorted = useSorted(alerts.filter((a) => (state === 'open' ? a.state !== 'closed' : a.state === state)
    && level.has(a.severity) && client.has(a.client)
    && (!needle || [a.title, a.host, a.address, a.rule, a.id].some((t) => t.toLowerCase().includes(needle)))), COLUMNS, { by: 'Ważność', down: true })
  const { rows } = sorted
  const open = rows.find((a) => a.id === openId)
  const picked = rows.filter((a) => checked.has(a.id))

  const change = (list: Alert[], to: State, text: string, note?: string) => {
    const ids = new Set(list.map((a) => a.id))
    setUndo({ text: `${count(list.length)}: ${text}`, before: alerts })
    setAlerts(alerts.map((a) => (ids.has(a.id) ? { ...a, state: to, history: [...a.history, { at: '09:54', text: note ? `Zamknięty: ${note}` : 'Przejęty: Ty' }] } : a)))
    setChecked(new Set())
    if (open && ids.has(open.id) && to === 'closed') {
      const at = rows.indexOf(open)
      const next = rows.slice(at + 1).find((a) => !ids.has(a.id)) ?? rows.slice(0, at).findLast((a) => !ids.has(a.id))
      setOpenId(next?.id)
      if (next) setFocus({ key: next.id })
    }
  }
  const close = { label: 'Zamknij…', icon: <CircleCheck size={18} aria-hidden /> }
  const closing = (list: Alert[]) => ({
    title: list.length === 1 ? 'Zamknąć alert?' : `Zamknąć ${count(list.length)}?`, field: 'Co sprawdzono', hint: 'Notatka zostaje w historii alertu.',
    confirm: 'Zamknij', onConfirm: (note: string) => change(list, 'closed', 'zamknięto', note),
  })
  return (
    <>
      <Workbench
        title="Alerty" count={String(rows.length)}
        search={{ label: 'Szukaj: tytuł, host, IP', value: query, onChange: setQuery }}
        tools={<Select label="Stan" value={state} onChange={setState} options={[{ value: 'open', label: 'Otwarte' }, { value: 'new', label: 'Nowe' }, { value: 'progress', label: 'W toku' }, { value: 'closed', label: 'Zamknięte' }]} />}
        filters={[level, client]}
        selection={{ count: picked.length, onClear: () => setChecked(new Set()), actions: (
          <>
            <Button label="Przejmij" icon={<UserCheck size={18} aria-hidden />} disabled={!picked.some((a) => a.state === 'new') && 'Wśród zaznaczonych nie ma nowych alertów.'} onPress={() => change(picked.filter((a) => a.state === 'new'), 'progress', 'przejęto')} />
            <NoteButton {...close} {...closing(picked)} />
          </>
        ) }}
        detail={open && (
          <Pane
            title={open.title} status={<Status tone={severity(open).tone}>{severity(open).text}</Status>} onClose={() => { setFocus({ key: open.id }); setOpenId(undefined) }}
            actions={open.state === 'closed' ? [] : [
              // It stays when it is done, so that "Zamknij" does not jump under the hand.
              { label: 'Przejmij', icon: <UserCheck size={18} aria-hidden />, disabled: open.state !== 'new' && 'Przejąć można tylko nowy alert.', onPress: () => change([open], 'progress', 'przejęto') },
              { ...close, note: closing([open]) },
              ...(open.incident ? [] : [{ label: 'Incydent', icon: <Flame size={18} aria-hidden />, onPress: () => { const id = onIncident(open); setUndo({ text: `Otwarto ${id}` }) } }]),
            ]}
          >
            <Section title="Najważniejsze">
              <Facts items={[
                ['Zakład', clientName(open.client)], ['Host', `${open.host}, ${open.hostClass.toLowerCase()}`], ['Adres', <Code key="a">{open.address}</Code>],
                ['Zgłoszony', `dziś, ${open.raised}`], ['Stan', STATE[open.state]], ...(open.incident ? [['Incydent', open.incident] as const] : []),
              ]} />
              <More label="Więcej danych">
                <Facts items={[
                  ['Kategoria', open.category], ['Źródło', `${open.source}, poziom ${open.level}`], ['Reguła', <Code key="r">{open.rule}</Code>], ['Blackbox', <Code key="b">{open.blackbox}</Code>],
                  ['Numer alertu', <Code key="i">{open.id}</Code>], ['W centrali od', `dziś, ${open.copied}`],
                ]} />
              </More>
            </Section>
            <Section title="Historia"><Facts items={open.history.map((h) => [h.at, h.text] as const)} /></Section>
            <Section title="Dalej">
              <Rows>
                <Row label="Ten host w Wazuh" value="" href="#/alerts" />
                <Row label="Wycisz podobne alerty" value="" href="#/alerts" />
              </Rows>
              <More label="Dane źródłowe">
                <Raw label="Dane źródłowe">{JSON.stringify({ rule: { id: open.rule, level: open.level, description: open.title }, agent: { name: open.host }, data: { srcip: open.address }, location: 'EventChannel' }, null, 2)}</Raw>
              </More>
            </Section>
          </Pane>
        )}
      >
        <DataGrid
          label="Alerty" {...sorted} rowKey={(a) => a.id} selected={open?.id} onSelect={(a) => setOpenId(a.id)} focus={focus} checked={checked} onCheck={setChecked}
          empty="Żaden alert nie pasuje do filtrów." columns={COLUMNS}
        />
      </Workbench>
      {undo && (
        <Toast onClose={() => setUndo(undefined)} action={undo.before && { label: 'Cofnij', onPress: () => { if (undo.before) setAlerts(undo.before); setUndo(undefined) } }}>{undo.text}</Toast>
      )}
    </>
  )
}
