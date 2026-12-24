// Question 7: one word for one action. The words stand on real buttons, with what happens after a press.
import { Boxes, CalendarClock, House } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Actions, ConfirmButton, EditPane, Menu, Page, Row, Rows, Section, TextField, Toast, Button } from '../../../src'
import { useSaid, Win, type Props } from './shared'

type Group = { id: string; name: string; note: string; things: readonly string[] }
const KITS = {
  a: {
    kind: 'copies', here: 2, title: 'Plany', icon: <CalendarClock />, of: 'planu', all: ['Laptop Anny', 'Komputer w biurze', 'Dysk ze zdjęciami', 'Tablet w kuchni', 'Laptop Marka'], free: 'Bez planu',
    groups: [{ id: 'g1', name: 'Codziennie, 22:00', note: '58 kopii', things: ['Laptop Anny', 'Komputer w biurze'] }, { id: 'g2', name: 'W niedziele, 4:00', note: '12 kopii', things: ['Dysk ze zdjęciami'] }],
    group: 'plan', which: (n: string) => `plan „${n}”`, lost: (g: Group) => `Zniknie plan i jego ${g.note}. Urządzenia zostaną, bez planu.`, thingLost: 'Zniknie urządzenie i wszystkie jego kopie.', noted: '0 kopii',
  },
  b: {
    kind: 'home', here: 2, title: 'Pokoje', icon: <House />, of: 'pokoju', all: ['Lampa przy oknie', 'Roleta', 'Głośnik', 'Czujnik w piwnicy', 'Stara lampka'], free: 'Bez pokoju',
    groups: [{ id: 'g1', name: 'Salon', note: '3 sceny', things: ['Lampa przy oknie', 'Roleta'] }, { id: 'g2', name: 'Sypialnia', note: '1 scenę', things: ['Głośnik'] }],
    group: 'pokój', which: (n: string) => `pokój „${n}”`, lost: (g: Group) => `Pokój zniknie i zabierze ${g.note}. Urządzenia zostaną, bez pokoju.`, thingLost: 'Panel zapomni urządzenie i jego historię.', noted: '0 scen',
  },
} as const

export function Words({ v, p, form }: Props & { form?: boolean }) {
  const kit = KITS[p]
  const [groups, setGroups] = useState<readonly Group[]>(kit.groups)
  const [all, setAll] = useState<readonly string[]>(kit.all)
  const [name, setName] = useState<string>()
  const [tried, setTried] = useState(false)
  const [undo, setUndo] = useState<{ text: string; back: readonly Group[] }>()
  const [said, say] = useSaid()
  // The last page opens it with the form.
  useEffect(() => { if (form) document.querySelector<HTMLElement>('.croft-head .croft-button')?.click() }, [form])
  const own = v === 1
  const words = own
    ? { create: `Utwórz ${kit.group}`, submit: 'Utwórz', created: 'Utworzono', out: 'Odłącz', gone: (x: string) => `Odłączono od ${kit.of}: ${x}.` }
    : { create: `Dodaj nowy ${kit.group}`, submit: 'Dodaj', created: 'Dodano', out: `Usuń z ${kit.of}`, gone: (x: string) => `Usunięto z ${kit.of}: ${x}.` }
  const change = (next: readonly Group[], text?: string) => { say(undefined); setUndo(text ? { text, back: groups } : undefined); setGroups(next) }
  const free = all.filter((x) => !groups.some((g) => g.things.includes(x)))
  const create = () => {
    const clean = name?.trim()
    setTried(true)
    if (!clean) return
    change([...groups, { id: `n${groups.length}${clean}`, name: clean, note: kit.noted, things: [] }])
    setName(undefined)
    say(`${words.created} ${kit.which(clean)}.`)
  }
  return (
    <Win kind={kit.kind} here={kit.here}>
      <Page title={kit.title} action={{ label: words.create, onPress: () => { setTried(false); setName('') } }}>
        {groups.map((g) => (
          <Section key={g.id} title={g.name} icon={kit.icon}>
            <Rows>
              {g.things.map((x) => <Row key={x} label={x} control={<Button label={words.out} onPress={() => change(groups.map((y) => (y === g ? { ...g, things: g.things.filter((z) => z !== x) } : y)), words.gone(x))} />} />)}
              {g.things.length === 0 && <Row label="Nie ma tu jeszcze urządzeń." />}
            </Rows>
            <Actions>
              <Menu label="Dodaj urządzenie" items={all.filter((x) => !g.things.includes(x)).map((x) => ({ label: x, onPress: () => change(groups.map((y) => ({ ...y, things: y.id === g.id ? [...y.things, x] : y.things.filter((z) => z !== x) })), `Dodano: ${x}.`) }))} />
              <ConfirmButton label={`Usuń ${kit.group}`} danger title={`Usunąć ${kit.which(g.name)}?`} detail={`${kit.lost(g)} Tego nie da się cofnąć.`} confirm={`Usuń ${kit.group}`} onConfirm={() => { change(groups.filter((y) => y !== g)); say(`Usunięto ${kit.which(g.name)}.`) }} />
            </Actions>
          </Section>
        ))}
        {free.length > 0 && (
          <Section title={kit.free} icon={<Boxes />}><Rows>
            {free.map((x) => <Row key={x} label={x} control={<ConfirmButton label="Usuń" danger title={`Usunąć „${x}”?`} detail={`${kit.thingLost} Tego nie da się cofnąć.`} confirm="Usuń urządzenie" onConfirm={() => { setAll(all.filter((y) => y !== x)); setUndo(undefined); say(`Usunięto: ${x}.`) }} />} />)}
          </Rows></Section>
        )}
      </Page>
      {name !== undefined && (
        <EditPane title={`Nowy ${kit.group}`} submit={words.submit} changed={name !== ''} onSave={create} onClose={() => setName(undefined)}>
          <TextField label="Nazwa" value={name} onChange={setName} error={tried && !name.trim() ? 'Wpisz nazwę.' : undefined} />
        </EditPane>
      )}
      {undo ? <Toast onClose={() => setUndo(undefined)} action={{ label: 'Cofnij', onPress: () => { setGroups(undo.back); setUndo(undefined) } }}>{undo.text}</Toast> : said}
    </Win>
  )
}
