import { useState } from 'react'
import { Actions, Button, Checkbox, ConfirmButton, DataTable, Menu, Meter, Message, Page, Section, Segmented, Select, Status, Switch, TextField } from '../src'

export function Catalog() {
  const [on, setOn] = useState(true)
  const [view, setView] = useState<'day' | 'week'>('day')
  const [text, setText] = useState('')
  const [picked, setPicked] = useState('')
  return (
    <Page title="Komponenty">
      <Section title="Stan">
        <Actions>
          <Status tone="ok">Działa</Status><Status tone="warn">Uwaga</Status><Status tone="bad">Błąd</Status>
          <Status tone="off">Wyłączone</Status><Status tone="busy">Trwa</Status>
        </Actions>
      </Section>
      <Section title="Komunikat">
        <Message tone="bad" action={{ label: 'Połącz ponownie', onPress: () => {} }}>Brak połączenia z dyskiem kopii.</Message>
        <Message tone="warn">Zostało mało miejsca. Usuń stare kopie albo dodaj dysk.</Message>
        <Message tone="off">Kopie są wstrzymane do jutra.</Message>
      </Section>
      <Section title="Przyciski">
        <Actions>
          <Button label="Zmień" onPress={() => {}} /><Button label="Niedostępny" onPress={() => {}} disabled />
          <Menu label="Więcej" items={[{ label: 'Zmień nazwę', onPress: () => setPicked('Zmień nazwę') }, { label: 'Odłącz', danger: true, onPress: () => setPicked('Odłącz') }]} />
          <ConfirmButton label="Usuń" title="Usunąć kopię z 4 grudnia?" detail="Tego nie da się cofnąć." confirm="Usuń kopię" onConfirm={() => setPicked('Usuń')} />
        </Actions>
        {picked && <p>Wybrano: {picked}</p>}
      </Section>
      <Section title="Wybór">
        <Actions>
          <Switch label="Przełącznik" checked={on} onChange={setOn} />
          <Segmented label="Widok" value={view} onChange={setView} options={[{ value: 'day', label: 'Dzień' }, { value: 'week', label: 'Tydzień' }]} />
          <Select label="Widok" value={view} onChange={setView} options={[{ value: 'day', label: 'Dzień' }, { value: 'week', label: 'Tydzień' }]} />
        </Actions>
        <Checkbox label="Zapamiętaj wybór" checked={on} onChange={setOn} />
      </Section>
      <Section title="Pola">
        <TextField label="Nazwa" hint="Widoczna na liście" value={text} onChange={setText} />
        <TextField label="Adres" value="192.0.2" onChange={() => {}} error="Adres ma mieć cztery części, np. 192.0.2.14." />
      </Section>
      <Section title="Zajętość">
        <Meter label="Zdjęcia" value={40} max={100} text="40 %" limits={{ warn: 80, bad: 95 }} />
        <Meter label="Dokumenty" value={85} max={100} text="85 %" limits={{ warn: 80, bad: 95 }} />
        <Meter label="Filmy" value={97} max={100} text="97 %" limits={{ warn: 80, bad: 95 }} />
      </Section>
      <Section title="Wczytywanie">
        <DataTable label="Urządzenia" rows={undefined as string[] | undefined} rowKey={(r) => r} columns={[{ header: 'Nazwa', cell: (r) => r }, { header: 'Stan', cell: (r) => r }, { header: 'Rozmiar', cell: (r) => r, numeric: true }]} empty={{ title: 'Pusto' }} />
      </Section>
      <Section title="Pusta tabela">
        <DataTable label="Kopie" rows={[] as string[]} rowKey={(r) => r} columns={[{ header: 'Data', cell: (r) => r }]}
          empty={{ title: 'Nie ma jeszcze żadnej kopii', text: 'Pierwsza powstanie dziś o 22:00.', action: { label: 'Zrób kopię teraz', onPress: () => {} } }} />
      </Section>
    </Page>
  )
}
