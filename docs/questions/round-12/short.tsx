// The last page: a small example for each proposal.
import { useEffect, useState, type ReactNode } from 'react'
import { Button, Page, Row, Rows, Section, Segmented } from '../../../src'
import { Glyph } from '../../../src/content'
import { ORDER, Thread, useThread } from './comments'
import { HERE } from './data'
import { Key } from './keys'
import { Session } from './session'
import { useActs, Win, type Props } from './shared'
import { Words } from './words'

/** What an old browser shows in place of the panel. In a real panel it is plain HTML that any browser can draw. */
function Old() {
  const [open, setOpen] = useState(false)
  const acts = useActs(open ? [['back', 'Wróć do ostrzeżenia']] : [], () => setOpen(false))
  if (open) return <Win kind="copies" here={0}><Page state={{ tone: 'ok', title: 'Wszystkie kopie są świeże' }}><Section title="Urządzenia"><Rows><Row label="Laptop Anny" value="dziś, 6:25" /><Row label="Komputer w biurze" value="dziś, 6:10" /></Rows></Section></Page>{acts}</Win>
  return (
    <main className="o-page"><div data-tone="warn">
      <Glyph tone="warn" />
      <h1>Ta przeglądarka jest za stara na ten panel</h1>
      <p>Masz Firefox 115, a panel działa od wersji 133. Zaktualizuj przeglądarkę albo poproś o to osobę, która dba o Twój komputer.</p>
      <ul><li><b>Chrome i Edge</b> od 131</li><li><b>Firefox</b> od 133</li><li><b>Safari</b> od 18.2</li></ul>
      <Button label="Otwórz mimo to" onPress={() => setOpen(true)} />
    </div></main>
  )
}

const ALWAYS: readonly [label: string, ...keys: string[]][] = [
  ['Następne', 'J'], ['Poprzednie', 'K'], ['Otwórz', 'Enter'], ['Zamknij szczegóły', 'Esc'], ['Szukaj na liście', '/'], ['Napisz komentarz', 'N'], ['Cofnij ostatnie', 'C'], ['Pomoc z listą klawiszy', '?'],
]
const OWN: readonly (readonly [string, ...(readonly [string, string])[]])[] = [
  ['Zadania', ['Zakończ', 'Z'], ['Przełóż', 'P'], ['Weź na siebie', 'W']], ['Zamówienia', ['Spakowane', 'S'], ['Brakuje', 'B'], ['Wstrzymaj', 'W']],
]
/** The set, and the row of a pressed key lights up. */
function KeySet() {
  const [last, setLast] = useState('')
  useEffect(() => {
    const f = (e: KeyboardEvent) => { if (e.ctrlKey || e.metaKey || e.altKey) return; if (e.key === '/') e.preventDefault(); setLast({ Escape: 'Esc' }[e.key] ?? (e.key.length === 1 ? e.key.toUpperCase() : e.key)) }
    addEventListener('keydown', f)
    return () => removeEventListener('keydown', f)
  }, [])
  const line = ([label, key]: readonly [string, ...string[]]) => <button type="button" key={label} data-now={key === last || undefined} onClick={() => setLast(key)}><span>{label}</span><Key>{key}</Key></button>
  return (
    <main className="o-set">
      <section><h2>W każdym panelu</h2><div>{ALWAYS.map(line)}</div></section>
      {OWN.map(([name, ...own]) => <section key={name}><h2>Panel „{name}”</h2><div>{own.map(line)}</div></section>)}
    </main>
  )
}

function Author() {
  const [me, setMe] = useState<string>(HERE)
  const thread = useThread(ORDER(1), 1, me)
  return (
    <main className="o-talk">
      <div className="o-who"><span>Patrzy:</span><Segmented label="Kto patrzy" value={me} onChange={(x) => { thread.fix(undefined); setMe(x) }} options={[{ value: HERE, label: 'Anna Lis' }, { value: 'Marek Wrona', label: 'Marek Wrona' }, { value: 'Jan Kos', label: 'Administrator' }]} /></div>
      <Section title="Komentarze"><Thread {...thread} v={1} /></Section>
      {thread.after}
    </main>
  )
}

export const SHORT: Record<string, (props: Props) => ReactNode> = {
  'd-old': Old, 'd-set': KeySet, 'd-author': Author, 'd-new': (props) => <Words {...props} v={1} p="a" form />, 'd-blur': (props) => <Session {...props} v={1} p="a" other={false} />,
}
