import { Door } from '../door'
import { Bot, CalendarDays, History as HistoryIcon, Map as MapIcon, Settings as Cog, Wifi } from 'lucide-react'
import { StrictMode, useState, type Dispatch, type ReactNode, type SetStateAction } from 'react'
import { createRoot } from 'react-dom/client'
import {
  Checkbox, MapArea, MapCanvas, MapDevice, MapDock, MapScreen, MapTrail, MapWall, Meter, Message, Page, Row, Rows, Section, Segmented, Select, Shell,
  Status, Toast, CroftProvider, type Action, type HelpItem, type Notice, type Work as LongWork,
} from '../../src'
import { at, f, go, now, NOW, upper, useHash } from '../shared'
import { THEME } from '../theme'
import { CARE, due, fromPanel, metres, next, PARTS, PAUSES, PLANS, RESULT, roomNames, RUNS, WORK, type Part, type Plan, type Run, type Settled, type Work } from './data'
import { area, DOCK, OUTER, ROOMS, SIZE, WALLS } from './home'
import { useRobot, type Command, type Link } from './robot'
import { FloorPlan, History, PlanForm, Plans, Robot, RunPage, Settings } from './screens'

const NOTICES: Notice[] = [
  { id: 'filter', tone: 'warn', text: 'Wyczyść filtr', note: `Ostatnio ${f.when(at(-42))}`, href: '#/robot' },
  { id: 'stuck', tone: 'warn', text: 'Robot utknął w łazience', note: upper(f.when(at(-1, 9, 57))), href: '#/history/dom1' },
  { id: 'update', tone: 'off', text: 'Nowa wersja zainstaluje się w nocy' },
]
const HELP: Record<string, HelpItem[]> = {
  '': [
  { title: 'Wybór pokoi', text: 'Kliknij pokój na mapie albo na liście. Numer to kolejność sprzątania. Bez wyboru robot sprząta cały dom.' },
  { title: 'Gdy robot milczy', text: 'Panel czeka 10 sekund i nie wysyła polecenia drugi raz. Sprawdź, co robi robot, zanim klikniesz ponownie.' },
  ],
  plans: [
    { title: 'Gdy plany się nakładają', text: 'Robot kończy pierwszy plan i od razu zaczyna drugi.' },
    { title: 'Gdy robot jest rozładowany', text: 'Czeka w stacji do 80 % i dopiero rusza.' },
  ],
  history: [{ title: 'Ostatnio posprzątane', text: 'Liczy się tylko sprzątanie skończone. Przerwane nie zmienia daty.' }],
  robot: [{ title: 'Części', text: 'Pasek pokazuje, ile tygodni minęło od czyszczenia. Pełny oznacza, że pora na następne.' }],
}
const SHADES = [1, 2, 3, 4, 5, 6] as const
const TITLE = { docked: 'W stacji', cleaning: 'Sprząta', paused: 'Pauza', returning: 'Wraca do stacji' }

function Cleaning({ robot, plan, last, picked, setPicked }: { robot: ReturnType<typeof useRobot>; plan?: { id: string; name: string; at: Date }; last?: Run; picked: string[]; setPicked: Dispatch<SetStateAction<string[]>> }) {
  const [suction, setSuction] = useState<'quiet' | 'normal' | 'max'>('normal')
  const [work, setWork] = useState<Work>('vacuum')
  const { mode, pending } = robot
  const busy = !!pending && pending.phase !== 'failed'
  const idle = mode === 'docked'
  const editable = idle && !busy
  const rooms = picked.length ? picked.map((id) => ROOMS.find((r) => r.id === id)!) : ROOMS
  const square = rooms.reduce((s, r) => s + area(r), 0)
  const toggle = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]))

  const button = (command: Command, label: string): Action => ({
    label: pending?.command === command && busy ? (pending.phase === 'sent' ? 'Wysyłam…' : 'Czekam na robota…') : label,
    disabled: busy && 'Robot nie odpowiedział jeszcze na poprzednie polecenie.', busy: pending?.command === command && busy, onPress: () => robot.send(command, rooms.map((r) => r.id)),
  })
  const scope = picked.length === 0 ? 'Sprzątaj cały dom' : `Sprzątaj wybrane (${picked.length})`
  return (
    <MapScreen
      title="Mieszkanie"
      side={{
        title: TITLE[mode],
        status: idle ? <Status tone="ok">{`Bateria ${f.percent(100)}`}</Status> : <Status tone={mode === 'paused' ? 'off' : 'busy'}>{mode === 'returning' ? 'Koniec sprzątania' : `${metres(square * robot.progress)} z ${metres(square)}`}</Status>,
        action: idle ? button('start', scope) : mode === 'cleaning' ? button('pause', 'Pauza') : mode === 'paused' ? button('resume', 'Wznów') : undefined,
        actions: mode === 'cleaning' || mode === 'paused' ? [button('return', 'Wróć do stacji')] : [],
        children: (
          <>
            {pending?.phase === 'failed' && <Message tone="bad" action={{ label: 'Zamknij', onPress: robot.dismiss }}>Robot nie odpowiedział. Nie wiadomo, czy odebrał polecenie. Sprawdź, co robi, zanim wyślesz je ponownie.</Message>}
            {idle ? (
              <>
                <Section title="Pokoje">
                  {ROOMS.map((r) => <Checkbox key={r.id} label={r.name} value={metres(area(r))} checked={picked.includes(r.id)} onChange={() => { if (editable) toggle(r.id) }} />)}
                </Section>
                <Section title="Sprzątanie">
                  <Rows>
                    <Row label="Tryb" control={<Segmented label="Tryb" value={work} onChange={setWork} options={WORK} />} />
                    <Row label="Moc" control={<Segmented label="Moc" value={suction} onChange={setSuction} options={[{ value: 'quiet', label: 'Cicha' }, { value: 'normal', label: 'Zwykła' }, { value: 'max', label: 'Mocna' }]} />} />
                  </Rows>
                </Section>
                <Section title="Plan i historia">
                  <Rows>
                    {plan && <Row label={`Następne: ${f.when(plan.at)}`} note={plan.name} href={`#/plans/${plan.id}`} />}
                    {last && <Row label={`Ostatnie: ${f.when(last.at)}`} note={roomNames(last.rooms)} value={<Status tone={last.result === 'stuck' ? 'warn' : last.result === 'done' ? 'ok' : 'off'}>{RESULT[last.result]}</Status>} href={`#/history/${last.id}`} />}
                  </Rows>
                </Section>
              </>
            ) : (
              <Section title="Postęp">
                {mode !== 'returning' && <Meter label="Posprzątane" value={robot.progress * 100} max={100} text={f.percent(robot.progress * 100)} limits={false} />}
                <Rows>{rooms.map((r, i) => <Row key={r.id} label={`${i + 1}. ${r.name}`} value={metres(area(r))} />)}</Rows>
              </Section>
            )}
          </>
        ),
      }}
    >
      <MapCanvas label="Mapa mieszkania" {...SIZE}>
        {ROOMS.map((r, i) => (
          <MapArea key={r.id} shade={SHADES[i]} label={r.name} points={r.points} labelAt={r.labelAt} selected={picked.includes(r.id)} order={picked.includes(r.id) ? picked.indexOf(r.id) + 1 : undefined} onToggle={editable ? () => toggle(r.id) : undefined} />
        ))}
        <MapTrail points={robot.trail} />
        {WALLS.map((w, i) => <MapWall key={i} points={w} />)}
        <MapWall points={OUTER} outer />
        <MapDock at={DOCK} heading={180} label="Stacja" />
        <MapDevice at={robot.at} heading={robot.heading} active={robot.mode === 'cleaning' || robot.mode === 'returning'} label="Robot" />
      </MapCanvas>
    </MapScreen>
  )
}

function App() {
  const hash = useHash()
  const [link, setLink] = useState<Link>('good')
  const [picked, setPicked] = useState<string[]>([])
  const [plans, setPlans] = useState(PLANS)
  const [pauses, setPauses] = useState(PAUSES)
  const [parts, setParts] = useState(PARTS)
  const [care, setCare] = useState(CARE)
  const [settings, setSettings] = useState<Settled>({ quiet: true, lock: false, voice: 'low' })
  const [said, setSaid] = useState<{ text: string; undo?: () => void }>()
  const robot = useRobot(link)
  const runs = [...robot.finished.map(fromPanel).reverse(), ...RUNS]
  const [, section = '', id] = hash.split('/')

  const save = (p: Plan) => { setPlans(p.id ? plans.map((x) => (x.id === p.id ? p : x)) : [...plans, { ...p, id: `plan${plans.length}` }]); setSaid({ text: `Zapisany plan: ${p.name}` }); go('#/plans') }
  const remove = (p: Plan) => { setPlans(plans.filter((x) => x.id !== p.id)); setSaid({ text: `Usunięty plan: ${p.name}`, undo: () => setPlans(plans) }); go('#/plans') }
  const cleaned = (p: Part) => { setCare([{ text: `${p.name}: wyczyszczony`, when: NOW, who: 'Anna Lis', tone: 'ok' }, ...care]); setParts(parts.map((x) => (x.id === p.id ? { ...x, weeks: 0 } : x))); setSaid({ text: `${p.name}: wyczyszczony`, undo: () => { setParts(parts); setCare(care) } }) }
  const coming = plans.flatMap((p) => { const at = next(p); return at ? [{ id: p.id, name: p.name, at }] : [] }).toSorted((a, b) => a.at.getTime() - b.at.getTime())[0]
  const plan = plans.find((p) => p.id === id)
  // A cleaning takes most of an hour, so it is in view on every screen, and its result comes to the notices.
  const out = robot.mode === 'cleaning' || robot.mode === 'paused'
  const work: LongWork[] = out ? [{ id: 'cleaning', label: robot.mode === 'paused' ? 'Sprzątanie, pauza' : 'Sprzątanie', percent: robot.progress * 100, note: robot.pending ? 'Czekam na robota…' : undefined, href: '#/', onStop: robot.pending ? undefined : () => robot.send('return') }] : []
  const results = robot.finished.map((_, i): Notice => { const r = runs[robot.finished.length - 1 - i]; return { id: `run${i}`, tone: 'off', text: `${r.result === 'done' ? 'Posprzątane' : 'Sprzątanie przerwane'}: ${roomNames(r.rooms)}`, note: upper(f.when(r.at)), href: `#/history/${r.id}` } })
  const screens: Record<string, () => ReactNode> = {
    '': () => <Cleaning robot={robot} plan={coming} last={runs[0]} picked={picked} setPicked={setPicked} />,
    plans: () => (!id ? <Plans plans={plans} pauses={pauses} onPause={(p) => { setPauses([...pauses, { ...p, id: `pause${pauses.length}` }]); setSaid({ text: 'Dodana przerwa', undo: () => setPauses(pauses) }) }} /> : id !== 'new' && !plan ? <Page title="Nie ma takiego planu" back={{ href: '#/plans', label: 'Plany' }}>{null}</Page>
      : <PlanForm key={id} plan={plan} onSave={save} onDelete={plan && (() => remove(plan))} />),
    history: () => (id ? <RunPage run={runs.find((r) => r.id === id)} busy={robot.mode !== 'docked' || !!robot.pending} onRepeat={(rooms) => { setPicked(rooms.length === ROOMS.length ? [] : [...rooms]); robot.send('start', rooms) }} /> : <History runs={runs} />),
    robot: () => <Robot parts={parts} care={care} battery={robot.mode === 'docked' ? 100 : 86} onCleaned={cleaned} settings={settings} onImport={(s) => { setSettings(s); setSaid({ text: 'Zastąpione ustawienia', undo: () => setSettings(settings) }) }} />,
    settings: () => <Settings saved={settings} onSave={setSettings} />,
    link: () => (
      <Page title="Udawana łączność">
        <Section title="Robot"><Rows><Row label="Odpowiedź na polecenie" note="Sprawdź, czy widać różnicę między „wysłano” a „działa”" control={<Select label="Odpowiedź na polecenie" value={link} onChange={setLink} options={[{ value: 'good', label: 'Od razu' }, { value: 'slow', label: 'Po 5 sekundach' }, { value: 'lost', label: 'Wcale' }]} />} /></Rows></Section>
      </Page>
    ),
  }
  if (section === 'sign-in') return <CroftProvider lang="pl" now={now} theme={THEME}><Door name="Odkurzacz" login="name" logo={<Bot size={26} aria-hidden />} picture={<FloorPlan />} /></CroftProvider>
  const item = (href: string, label: string, Icon: typeof Bot) => ({ href, label, icon: <Icon size={20} aria-hidden /> })
  return (
    <CroftProvider lang="pl" now={now} theme={THEME}>
      <Shell
        name="Odkurzacz" notices={[...NOTICES.filter((n) => n.id !== 'filter' || parts.some(due)), ...results]} work={work} account={{ name: 'Anna Lis', items: [{ label: 'Wyloguj się', href: '#/sign-in' }] }} help={HELP[section] ?? HELP['']} logo={<Bot size={24} aria-hidden />} current={section ? `#/${section}` : '#/'}
        nav={[item('#/', 'Mapa', MapIcon), item('#/plans', 'Plany', CalendarDays), item('#/history', 'Historia', HistoryIcon), item('#/robot', 'Robot', Bot), item('#/settings', 'Ustawienia', Cog)]}
        more={[{ title: 'Makieta', items: [item('#/link', 'Łączność', Wifi)] }]}
      >
        {(screens[section] ?? screens[''])()}
        {said && <Toast onClose={() => setSaid(undefined)} action={said.undo && { label: 'Cofnij', onPress: () => { said.undo?.(); setSaid(undefined) } }}>{said.text}</Toast>}
      </Shell>
    </CroftProvider>
  )
}

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
