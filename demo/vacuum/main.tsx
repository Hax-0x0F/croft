import { Bot, Map as MapIcon, Wifi } from 'lucide-react'
import { StrictMode, useEffect, useState, type Dispatch, type SetStateAction } from 'react'
import { createRoot } from 'react-dom/client'
import {
  Button, Checkbox, MapArea, MapCanvas, MapDevice, MapDock, MapScreen, MapTrail, MapWall, Meter, Message, Page, Row, Rows, Section, Segmented, Select, Shell,
  Status, CroftProvider, type Action, type HelpItem, type Notice,
} from '../../src'
import { THEME } from '../theme'
import { area, DOCK, OUTER, ROOMS, SIZE, WALLS } from './home'
import { useRobot, type Command, type Link } from './robot'

const metres = (n: number) => `${n.toFixed(1).replace('.', ',')} m²`
const NOTICES: Notice[] = [{ id: 'filter', tone: 'warn', text: 'Wyczyść filtr', note: 'Ostatnio 6 tygodni temu' }]
const HELP: HelpItem[] = [
  { title: 'Wybór pokoi', text: 'Kliknij pokój na mapie albo na liście. Numer to kolejność sprzątania. Bez wyboru robot sprząta cały dom.' },
  { title: 'Gdy robot milczy', text: 'Panel czeka 10 sekund i nie wysyła polecenia drugi raz. Sprawdź, co robi robot, zanim klikniesz ponownie.' },
]
const SHADES = [1, 2, 3, 4, 5, 6] as const
const TITLE = { docked: 'W stacji', cleaning: 'Sprząta', paused: 'Pauza', returning: 'Wraca do stacji' }

function Cleaning({ robot, picked, setPicked }: { robot: ReturnType<typeof useRobot>; picked: string[]; setPicked: Dispatch<SetStateAction<string[]>> }) {
  const [suction, setSuction] = useState<'quiet' | 'normal' | 'max'>('normal')
  const [work, setWork] = useState<'vacuum' | 'both' | 'mop'>('vacuum')
  const { mode, pending } = robot
  const busy = !!pending && pending.phase !== 'failed'
  const idle = mode === 'docked'
  const editable = idle && !busy
  const rooms = picked.length ? picked.map((id) => ROOMS.find((r) => r.id === id)!) : ROOMS
  const square = rooms.reduce((s, r) => s + area(r), 0)
  const toggle = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]))

  const button = (command: Command, label: string): Action => ({
    label: pending?.command === command && busy ? (pending.phase === 'sent' ? 'Wysyłam…' : 'Czekam na robota…') : label,
    disabled: busy, busy: pending?.command === command && busy, onPress: () => robot.send(command, rooms.map((r) => r.id)),
  })
  const scope = picked.length === 0 ? 'Sprzątaj cały dom' : `Sprzątaj wybrane (${picked.length})`
  return (
    <MapScreen
      title="Mieszkanie"
      side={{
        title: TITLE[mode],
        status: idle ? <Status tone="ok">Bateria 100 %</Status> : <Status tone={mode === 'paused' ? 'off' : 'busy'}>{mode === 'returning' ? 'Koniec sprzątania' : `${metres(square * robot.progress)} z ${metres(square)}`}</Status>,
        action: idle ? button('start', scope) : mode === 'cleaning' ? button('pause', 'Pauza') : mode === 'paused' ? button('resume', 'Wznów') : undefined,
        secondary: mode === 'cleaning' || mode === 'paused' ? <Button {...button('return', 'Wróć do stacji')} /> : undefined,
        children: (
          <>
            {pending?.phase === 'failed' && <Message tone="bad" action={{ label: 'Zamknij', onPress: robot.dismiss }}>Robot nie odpowiedział. Nie wiadomo, czy odebrał polecenie. Sprawdź, co robi, zanim wyślesz je ponownie.</Message>}
            {idle ? (
              <>
                <Section title="Pokoje">
                  {ROOMS.map((r) => <Checkbox key={r.id} label={r.name} note={metres(area(r))} checked={picked.includes(r.id)} onChange={() => { if (editable) toggle(r.id) }} />)}
                </Section>
                <Section title="Jak">
                  <Segmented label="Tryb" value={work} onChange={setWork} options={[{ value: 'vacuum', label: 'Odkurzanie' }, { value: 'both', label: 'Oba' }, { value: 'mop', label: 'Mop' }]} />
                  <Segmented label="Moc ssania" value={suction} onChange={setSuction} options={[{ value: 'quiet', label: 'Cicha' }, { value: 'normal', label: 'Zwykła' }, { value: 'max', label: 'Mocna' }]} />
                </Section>
              </>
            ) : (
              <Section title="Postęp">
                {mode !== 'returning' && <Meter label="Posprzątane" value={robot.progress * 100} max={100} text={`${Math.round(robot.progress * 100)} %`} />}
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
  const [hash, setHash] = useState(location.hash || '#/')
  const [link, setLink] = useState<Link>('good')
  const [picked, setPicked] = useState<string[]>([])
  const robot = useRobot(link)
  useEffect(() => {
    const update = () => setHash(location.hash || '#/')
    addEventListener('hashchange', update)
    return () => removeEventListener('hashchange', update)
  }, [])
  return (
    <CroftProvider theme={THEME}>
      <Shell
        name="Odkurzacz" notices={NOTICES} help={HELP} logo={<Bot size={24} aria-hidden />} current={hash}
        nav={[{ href: '#/', label: 'Mapa', icon: <MapIcon size={20} aria-hidden /> }, { href: '#/link', label: 'Łączność', icon: <Wifi size={20} aria-hidden /> }]}
      >
        {hash === '#/link' ? (
          <Page title="Udawana łączność">
            <Section title="Robot"><Rows><Row label="Odpowiedź na polecenie" note="Sprawdź, czy widać różnicę między „wysłano” a „działa”" control={<Select label="Odpowiedź na polecenie" value={link} onChange={setLink} options={[{ value: 'good', label: 'Od razu' }, { value: 'slow', label: 'Po 5 sekundach' }, { value: 'lost', label: 'Wcale' }]} />} /></Rows></Section>
          </Page>
        ) : <Cleaning robot={robot} picked={picked} setPicked={setPicked} />}
      </Shell>
    </CroftProvider>
  )
}

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
