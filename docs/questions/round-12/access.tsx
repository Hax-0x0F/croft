// Question 6: an action that this person may not use. One such button, or all eight of a screen.
import { CalendarClock, History, Trash2, Wrench } from 'lucide-react'
import { useState } from 'react'
import { Actions, Button, ConfirmButton, Facts, Page, Row, Rows, Section, Status, Switch } from '../../../src'
import { useSaid, Win, type Props } from './shared'

const ALL = 'Masz tylko podgląd. Zmiany robi Anna Lis.'
const ONE = 'Foldery zmienia tylko Anna Lis, bo to jej laptop.'
const KIT = {
  // Panel a: a person who may only look. Panel b: a person who may do everything but one thing.
  a: { who: ['Marek Wrona', 'Podgląd'], reads: true },
  b: { who: ['Kasia Sowa', 'Kopie i ustawienia'], reads: false },
} as const

export function Access({ v, p }: Props) {
  const { who, reads } = KIT[p]
  const [daily, setDaily] = useState(true)
  const [said, say] = useSaid()
  // Version 2 hides what cannot be used only when that is everything. One button stays, faded, in both versions.
  const hide = v === 2 && reads
  const off = reads && ALL
  const try_ = (what: string) => () => say(`To próbka: „${what}” nic tu nie zmienia.`)
  const button = (label: string, name = label, why: string | false = off) => <Button label={label} disabled={why} onPress={try_(name)} />
  return (
    <Win kind="copies" here={1} who={who}>
      <Page title="Laptop Anny" back={{ href: '#1', label: 'Urządzenia' }}
        {...(hide ? { status: { tone: 'off' as const, text: ALL } } : { action: { label: 'Zrób kopię teraz', disabled: off, onPress: try_('Zrób kopię teraz') } })}
        aside={
          <>
            <Section title="Urządzenie" icon={<Wrench />}><Facts items={[['Zajęte', '96,2 GB'], ['Kopii', 30], ['System', 'macOS 27']]} /></Section>
            {!hide && (
              <Section title="Zatrzymanie" icon={<Trash2 />}><Actions>
                {button('Wstrzymaj')}
                <ConfirmButton label="Usuń urządzenie" danger disabled={off} title="Usunąć laptop Anny?" detail="Zniknie urządzenie i jego 30 kopii. Tego nie da się cofnąć." confirm="Usuń z kopiami" onConfirm={try_('Usuń z kopiami')} />
              </Actions></Section>
            )}
          </>
        }>
        <Section title="Plan" icon={<CalendarClock />}><Rows>
          {hide ? <Row label="Kopia codziennie" value={<Status tone="ok">Włączona</Status>} /> : <Row label="Kopia codziennie" control={<Switch label="Kopia codziennie" checked={daily} onChange={setDaily} disabled={off} />} />}
          {hide ? <Row label="Godzina" value="22:00" /> : <Row label="Godzina" note="22:00" control={button('Zmień', 'Zmień godzinę')} />}
          {hide ? <Row label="Foldery" value="Dokumenty, Zdjęcia" /> : <Row label="Foldery" note="Dokumenty, Zdjęcia" control={button('Zmień', 'Zmień foldery', off || ONE)} />}
        </Rows></Section>
        <Section title="Ostatnie kopie" icon={<History />}><Rows>
          {[['dziś, 6:25', '1,2 GB'], ['wczoraj, 22:00', '0,8 GB']].map(([when, size]) => (hide ? <Row key={when} label={when} value={size} /> : <Row key={when} label={when} note={size} control={button('Przywróć', `Przywróć kopię: ${when}`)} />))}
        </Rows></Section>
      </Page>
      {said}
    </Win>
  )
}
