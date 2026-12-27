// Two people changed several fields of one thing. Round 9 chose a dialog with both values for one field.
import { Dialog } from '@base-ui/react/dialog'
import { useId, useState } from 'react'
import { DataTable, EditPane, NumberField, Page, Row, Rows, Section, SelectField, Switch, TextField } from '../../../src'
import { ActionButton } from '../../../src/button'
import { Glyph } from '../../../src/content'
import { useActs, Win, type Props } from './shared'

type Side = 'mine' | 'theirs'
type Field = { key: string; label: string; mine: string; theirs: string }
const TASK: readonly Field[] = [
  { key: 'who', label: 'Osoba', mine: 'Kasia Sowa', theirs: 'Marek Wrona' },
  { key: 'due', label: 'Termin', mine: 'W piątek', theirs: 'Jutro' },
  { key: 'note', label: 'Uwagi', mine: 'Dwa duże i jeden mały na kasę.', theirs: 'Trzy duże. Mały odpada, bo kasa stanie w budynku.' },
]
const HOME: readonly Field[] = [
  { key: 'name', label: 'Nazwa', mine: 'Dom nad stawem', theirs: 'Dom rodziców' },
  { key: 'heat', label: 'Temperatura', mine: '19\u00a0°C', theirs: '22\u00a0°C' },
]

export function Clash({ v, p }: Props) {
  const fields = p === 'a' ? TASK : HOME
  const who = p === 'a' ? 'Jan Kos' : 'Ewa Zima'
  const [value, setValue] = useState(Object.fromEntries(fields.map((f) => [f.key, f.mine])))
  const [open, setOpen] = useState(true)
  const [pane, setPane] = useState(true)
  const [done, setDone] = useState(false)
  const [night, setNight] = useState(true)
  const [said, say] = useState<string>()
  const set = (key: string) => (x: string) => setValue({ ...value, [key]: x })
  const save = (sides?: Record<string, Side>) => {
    if (sides) setValue(Object.fromEntries(fields.map((f) => [f.key, f[sides[f.key]]])))
    setOpen(false)
    setDone(true)
    setPane(false)
    say('Zapisano.')
  }
  const acts = useActs([['again', 'Zapisz jeszcze raz']], () => { setValue(Object.fromEntries(fields.map((f) => [f.key, f.mine]))); say(undefined); setDone(false); setPane(true); setOpen(true) })
  const pick = (key: string, options: readonly string[]) => options.map((x) => ({ value: x, label: x, key }))
  return (
    <>
      <Win kind={p === 'a' ? 'tasks' : 'home'} here={p === 'a' ? 1 : 3} said={said} onSaid={say}>
        {p === 'a' ? (
          <>
            <Page title="Zadania">
              <DataTable label="Zadania" rowKey={(t) => t.id} empty={{ title: 'Nie ma zadań' }}
                rows={[{ id: '1', name: 'Zamówić namioty', who: done ? value.who : 'Anna Lis' }, { id: '2', name: 'Plakat festynu', who: 'Kasia Sowa' }, { id: '3', name: 'Lista stoisk', who: 'Jan Kos' }]}
                columns={[{ header: 'Zadanie', cell: (t) => t.name }, { header: 'Osoba', cell: (t) => t.who }]} />
            </Page>
            {pane && (
              <EditPane title="Zamówić namioty" changed onSave={() => setOpen(true)} onClose={() => setPane(false)}>
                <SelectField label="Osoba" value={value.who} onChange={set('who')} options={pick('who', ['Anna Lis', 'Kasia Sowa', 'Marek Wrona'])} />
                <SelectField label="Termin" value={value.due} onChange={set('due')} options={pick('due', ['Jutro', 'W piątek'])} />
                <TextField label="Uwagi" long value={value.note} onChange={set('note')} />
              </EditPane>
            )}
          </>
        ) : (
          <Page title="Ustawienia" save={{ changes: done ? 0 : 2, onSave: () => setOpen(true), onDiscard: () => setDone(true) }}>
            <Section title="Dom"><div className="s-fields">
              <TextField label="Nazwa" value={value.name} onChange={set('name')} />
              <NumberField label="Temperatura" unit="°C" value={parseInt(value.heat)} onChange={(x) => set('heat')(`${x ?? 19}\u00a0°C`)} />
            </div></Section>
            <Section title="Kiedy nikogo nie ma"><Rows><Row label="Obniż temperaturę w nocy" control={<Switch label="Obniż temperaturę w nocy" checked={night} onChange={setNight} />} /></Rows></Section>
          </Page>
        )}
      </Win>
      <Dialog.Root open={open} onOpenChange={setOpen}>
        <Dialog.Portal>
          <Dialog.Backdrop className="croft-backdrop" />
          <Dialog.Popup className="croft-dialog q-clash" initialFocus={false}>
            <Dialog.Title>Ktoś zmienił to w międzyczasie</Dialog.Title>
            <Dialog.Description>{who}, dziś o 9:52. Wybierz, co ma zostać.</Dialog.Description>
            {v === 2 ? <Whole fields={fields} who={who} onSave={save} /> : <Each fields={fields} who={who} mine={v === 3} onSave={save} />}
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>
      {acts}
    </>
  )
}

/** A choice for each field. `mine`: what the person typed is chosen at first. */
function Each({ fields, who, mine, onSave }: { fields: readonly Field[]; who: string; mine: boolean; onSave: (sides: Record<string, Side>) => void }) {
  const id = useId()
  const [sides, setSides] = useState<Record<string, Side | undefined>>(mine ? Object.fromEntries(fields.map((f) => [f.key, 'mine'])) : {})
  const [tried, setTried] = useState(false)
  const send = () => {
    const missing = fields.find((f) => !sides[f.key])
    if (!missing) { onSave(sides as Record<string, Side>); return }
    setTried(true)
    document.querySelector<HTMLElement>(`[name="${id}-${missing.key}"]`)?.focus()
  }
  return (
    <>
      {fields.map((f) => {
        const wrong = tried && !sides[f.key]
        return (
          <fieldset key={f.key} className="q-field" data-bad={wrong || undefined}>
            <legend>{f.label}</legend>
            <div className="q-two">
              {(['mine', 'theirs'] as const).map((side) => (
                <label key={side} className="q-side">
                  <input type="radio" name={`${id}-${f.key}`} checked={sides[f.key] === side} onChange={() => setSides({ ...sides, [f.key]: side })} aria-describedby={wrong ? `${id}-${f.key}-bad` : undefined} />
                  <span><small>{side === 'mine' ? 'Ty' : who}</small>{f[side]}</span>
                </label>
              ))}
            </div>
            {wrong && <p id={`${id}-${f.key}-bad`} className="croft-status" data-tone="bad" data-form="sentence"><Glyph tone="bad" />Wybierz jedną.</p>}
          </fieldset>
        )
      })}
      <div className="croft-actions"><Dialog.Close className="croft-button">Anuluj</Dialog.Close><ActionButton kind="primary" action={{ label: 'Zapisz', onPress: send }} /></div>
    </>
  )
}

/** One choice for all fields. */
function Whole({ fields, who, onSave }: { fields: readonly Field[]; who: string; onSave: (sides: Record<string, Side>) => void }) {
  const all = (side: Side) => onSave(Object.fromEntries(fields.map((f) => [f.key, side])))
  return (
    <>
      <table className="q-table">
        <thead><tr><th scope="col"><span className="croft-only">Pole</span></th><th scope="col">Ty</th><th scope="col">{who}</th></tr></thead>
        <tbody>{fields.map((f) => <tr key={f.key}><th scope="row">{f.label}</th><td>{f.mine}</td><td>{f.theirs}</td></tr>)}</tbody>
      </table>
      <div className="croft-actions"><Dialog.Close className="croft-button">Anuluj</Dialog.Close><ActionButton action={{ label: 'Zostaw tamte', onPress: () => all('theirs') }} /><ActionButton kind="primary" action={{ label: 'Zapisz moje', onPress: () => all('mine') }} /></div>
    </>
  )
}
