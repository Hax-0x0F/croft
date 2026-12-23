// Questions 5 to 9: one of a few, a number with its unit, several values, and long lists.
import { Dialog } from '@base-ui/react/dialog'
import { Field } from '@base-ui/react/field'
import { Radio } from '@base-ui/react/radio'
import { RadioGroup } from '@base-ui/react/radio-group'
import { Select as BaseSelect } from '@base-ui/react/select'
import { Check, ChevronDown, Search, X } from 'lucide-react'
import { useEffect, useId, useRef, useState, type ReactNode, type RefObject } from 'react'
import { createPortal } from 'react-dom'
import { CheckboxField, Form, NumberField, Page, Segmented, SelectField, TextField, type Choice, type Option } from '../../../src'
import { useChecked } from '../../../src/checked'
import { FieldFrame } from '../../../src/controls'
import { readNumber } from '../../../src/digits'
import { ListRoot, SearchedList } from '../../../src/longlist'
import { matches } from '../../../src/search'
import { CUSTOMERS, PRODUCTS } from '../../../demo/orders'
import { Part, useActs, useSaid, Win, type Props } from './shared'

// ---- 5. one of a few with explanations
const MODES = [
  { value: 'vacuum', label: 'Odkurzanie', note: 'Kurz i okruchy, także z dywanów.' },
  { value: 'both', label: 'Oba', note: 'Odkurza i od razu myje. Omija dywany.' },
  { value: 'mop', label: 'Mop', note: 'Tylko myje, bez szczotek. Potrzebuje wody w zbiorniku.' },
] as const
const CLASH = [
  { value: 'both', label: 'Zostaw oba', note: 'Przywrócony plik dostaje w nazwie datę kopii.' },
  { value: 'old', label: 'Zostaw obecny', note: 'Z kopii przyjdą tylko pliki, których brakuje.' },
  { value: 'new', label: 'Zastąp', note: 'Obecny plik znika. Tego nie da się cofnąć.' },
] as const
type Three = readonly [Choice<string>, Choice<string>, Choice<string>]
/** Round marks with their sentences, as the library had them on the day of the question. */
function Marks({ label, value, onChange, options }: { label: string; value: string; onChange: (value: string) => void; options: Three }) {
  const id = useId()
  return (
    <div className="croft-field">
      <span id={id} className="croft-label">{label}</span>
      <RadioGroup className="croft-radios" aria-labelledby={id} value={value} onValueChange={(v) => onChange(v as string)}>
        {options.map((o) => (
          <label key={o.value} className="croft-radio">
            <Radio.Root value={o.value} className="croft-circle" aria-labelledby={`${id}${o.value}`} aria-describedby={`${id}${o.value}-note`} />
            <span id={`${id}${o.value}`}>{o.label}</span>
            <small id={`${id}${o.value}-note`}>{o.note}</small>
          </label>
        ))}
      </RadioGroup>
    </div>
  )
}
/** A closed list whose options carry their sentences. The sentence of the chosen one stays under the field. */
function NotedSelect({ label, value, onChange, options }: { label: string; value: string; onChange: (value: string) => void; options: Three }) {
  return (
    <FieldFrame label={label} hint={options.find((o) => o.value === value)?.note}>
      <BaseSelect.Root items={options} value={value} onValueChange={(v) => v !== null && onChange(v)}>
        <BaseSelect.Trigger className="croft-input"><BaseSelect.Value /><ChevronDown size={16} aria-hidden /></BaseSelect.Trigger>
        <BaseSelect.Portal>
          <BaseSelect.Positioner sideOffset={4} align="start" alignItemWithTrigger={false}>
            <BaseSelect.Popup className="croft-popup croft-list">
              {options.map((o) => (
                <BaseSelect.Item key={o.value} value={o.value} label={o.label} className="croft-item noted">
                  <span><BaseSelect.ItemText>{o.label}</BaseSelect.ItemText><small>{o.note}</small></span>
                  <BaseSelect.ItemIndicator className="croft-item-mark"><Check size={16} aria-hidden /></BaseSelect.ItemIndicator>
                </BaseSelect.Item>
              ))}
            </BaseSelect.Popup>
          </BaseSelect.Positioner>
        </BaseSelect.Portal>
      </BaseSelect.Root>
    </FieldFrame>
  )
}
export function Few({ v, p }: Props) {
  const robot = p === 'a'
  const [options, label]: [Three, string] = robot ? [MODES, 'Tryb'] : [CLASH, 'Gdy plik już jest']
  const [value, setValue] = useState('both')
  const [name, setName] = useState(robot ? 'Kuchnia po obiedzie' : '/zdjęcia/2026')
  const [said, say] = useSaid()
  return (
    <Part title={robot ? 'Plan sprzątania' : 'Przywracanie kopii'} back={robot ? 'Plany' : 'Kopie'}>
      <Form submit={robot ? 'Zapisz plan' : 'Przywróć'} cancelHref="#list" changed={false} onSubmit={() => say(robot ? 'Zapisano plan.' : 'Przywracanie ruszyło.')}>
        <TextField label={robot ? 'Nazwa' : 'Folder'} value={name} onChange={setName} />
        {v === 1 && <Marks label={label} value={value} onChange={setValue} options={options} />}
        {v === 2 && (
          <div className="croft-field few">
            <span className="croft-label" aria-hidden="true">{label}</span>
            <Segmented label={label} value={value} onChange={setValue} options={options} />
            <div className="croft-hint" role="status">{options.find((o) => o.value === value)?.note}</div>
          </div>
        )}
        {v === 3 && <NotedSelect label={label} value={value} onChange={setValue} options={options} />}
      </Form>
      {said}
    </Part>
  )
}

// ---- 6. a number with its unit
/** Versions 2 and 3: the same reading and the same limits as in the library, and the unit behind the field or in the name. */
function Bare({ label, unit, place, min, max, hint, value, onChange }: { label: string; unit: string; place: 'behind' | 'name'; min?: number; max?: number; hint?: string; value?: number; onChange: (value?: number) => void }) {
  const [first] = useState(value === undefined ? '' : String(value).replace('.', ','))
  const [text, setText] = useState(first)
  const [left, setLeft] = useState(false)
  const n = readNumber(text)
  const limits = min !== undefined && max !== undefined ? `Od ${min} do ${max}.` : min !== undefined ? `Najmniej ${min}.` : undefined
  const problem = !text.trim() ? undefined : n === undefined ? 'Wpisz liczbę.' : (min !== undefined && n < min) || (max !== undefined && n > max) ? limits : undefined
  const { ref, shown } = useChecked(text, text.trim() ? undefined : 'Wpisz liczbę.', { problem, left, typed: text !== first, drop: () => { setText(first); setLeft(false) } })
  return (
    <FieldFrame frameRef={ref} label={place === 'name' ? `${label} (${unit})` : label} unit={place === 'behind' ? unit : undefined} hint={[limits, hint].filter(Boolean).join(' ') || undefined} error={shown}>
      <div className="bare" data-unreadable={problem ? '' : undefined}>
        <Field.Control className="croft-input" inputMode="decimal" autoComplete="off" value={text} onBlur={() => setLeft(true)} onValueChange={(next) => { setText(next); setLeft(false); onChange(readNumber(next)) }} />
        {place === 'behind' && <span aria-hidden="true">{unit}</span>}
      </div>
    </FieldFrame>
  )
}
export function Units({ v }: Props) {
  const [keep, setKeep] = useState<number | undefined>(90)
  const [space, setSpace] = useState<number | undefined>(2500)
  const [speed, setSpeed] = useState<number | undefined>(12.5)
  const [warn, setWarn] = useState<number | undefined>(80)
  const [said, say] = useSaid()
  const one = (label: string, unit: string, value: number | undefined, onChange: (n?: number) => void, min?: number, max?: number) => (
    v === 1 ? <NumberField label={label} unit={unit} min={min} max={max} value={value} onChange={onChange} error={value === undefined ? 'Wpisz liczbę.' : undefined} />
      : <Bare label={label} unit={unit} place={v === 2 ? 'behind' : 'name'} min={min} max={max} value={value} onChange={onChange} />
  )
  return (
    <Part title="Miejsce na kopie" back="Ustawienia">
      <Form submit="Zapisz" cancelHref="#list" changed={false} onSubmit={() => { if ([keep, space, speed, warn].every((n) => n !== undefined)) say('Zapisano.') }}>
        {one('Trzymaj kopie', 'dni', keep, setKeep, 1, 3650)}
        {one('Najwięcej miejsca', 'GB', space, setSpace, 100)}
        {one('Najszybciej w dzień', 'MB na sekundę', speed, setSpeed)}
        {one('Ostrzegaj, gdy zajęte', '%', warn, setWarn, 1, 100)}
      </Form>
      {said}
    </Part>
  )
}

// ---- 7. several chosen values
/** The list of the library, with a search. What is chosen stands inside the field, or in rows below it. */
function Several({ label, values, onChange, inside, error }: { label: string; values: readonly string[]; onChange: (values: readonly string[]) => void; inside: boolean; error?: string }) {
  const chosen = PRODUCTS.filter((o) => values.includes(o.value))
  const box = useRef<HTMLDivElement>(null)
  const { ref, shown } = useChecked(values.join(' '), error)
  const drop = (value: string, i: number) => {
    onChange(values.filter((x) => x !== value))
    requestAnimationFrame(() => { const left = box.current?.querySelectorAll<HTMLElement>('[data-drop]'); (left?.length ? left[Math.min(i, left.length - 1)] : box.current?.querySelector<HTMLElement>('.croft-input'))?.focus() })
  }
  const list = (
    <ListRoot<string, true> options={PRODUCTS} multiple value={[...values]} onValueChange={(next) => onChange(PRODUCTS.map((o) => o.value).filter((x) => next.includes(x)))}>
      <BaseSelect.Trigger className="croft-input" aria-label={`${label}, wybrano: ${chosen.length}`}><span data-none={inside || !chosen.length || undefined}>{inside ? chosen.length ? 'Dodaj' : 'Wybierz' : chosen.length ? `Wybrano: ${chosen.length}` : 'Wybierz'}</span><ChevronDown size={16} aria-hidden /></BaseSelect.Trigger>
      <SearchedList options={PRODUCTS} name={label} />
    </ListRoot>
  )
  return (
    <FieldFrame frameRef={ref} label={label} error={shown}>
      {inside ? (
        // A press anywhere in the box opens the list: its button lies under the pills and is as large as the box.
        <div ref={box} className="inside">
          {list}
          {chosen.map((o, i) => <button key={o.value} data-drop type="button" className="croft-pill" aria-label={`Usuń: ${o.label}`} onClick={() => drop(o.value, i)}>{o.label}<X size={14} strokeWidth={2.4} aria-hidden /></button>)}
        </div>
      ) : (
        <div ref={box} className="below">
          {list}
          {chosen.length > 0 && <ul>{chosen.map((o, i) => <li key={o.value}>{o.label}<button data-drop type="button" className="croft-icon" aria-label={`Usuń: ${o.label}`} onClick={() => drop(o.value, i)}><X size={16} aria-hidden /></button></li>)}</ul>}
        </div>
      )}
    </FieldFrame>
  )
}
const PICKED = ['p0', 'p26', 'p203', 'p55', 'p78', 'p131', 'p160', 'p182', 'p251', 'p300', 'p377', 'p420']
export function SeveralValues({ v, p }: Props) {
  const [values, setValues] = useState<readonly string[]>(PRODUCTS.map((o) => o.value).filter((x) => PICKED.slice(0, p === 'a' ? 3 : 12).includes(x)))
  const [customer, setCustomer] = useState('c2')
  const [delivery, setDelivery] = useState('post')
  const [said, say] = useSaid()
  const error = values.length ? undefined : 'Wybierz co najmniej jeden produkt.'
  return (
    <Win kind="orders" here={1}>
      <Page title="Zapytanie o cenę" back={{ href: '#list', label: 'Zamówienia' }}>
        <Form submit="Wyślij zapytanie" cancelHref="#list" changed={false} onSubmit={() => { if (!error) say('Wysłano zapytanie.') }}>
          <SelectField label="Klient" value={customer} onChange={setCustomer} options={CUSTOMERS} />
          {v === 1 ? <CheckboxField label="Produkty" values={values} onChange={setValues} options={PRODUCTS} error={error} /> : <Several label="Produkty" values={values} onChange={setValues} inside={v === 2} error={error} />}
          <SelectField label="Dostawa" value={delivery} onChange={setDelivery} options={[{ value: 'post', label: 'Paczka' }, { value: 'self', label: 'Odbiór własny' }]} />
        </Form>
      </Page>
      {said}
    </Win>
  )
}

// ---- 8 and 9. a list with a search
/** The open list, with a search or without one, whatever the number of options. */
function OwnSelect({ label, value, onChange, options, search, keys }: { label: string; value: string; onChange: (value: string) => void; options: readonly Option<string>[]; search: boolean
  /** The keyboard of a phone takes the bottom of the window. */
  keys?: boolean }) {
  const [query, setQuery] = useState('')
  const root = (
    <BaseSelect.Root items={options} value={value} onValueChange={(v) => v !== null && onChange(v)}>
      <BaseSelect.Trigger className="croft-input"><BaseSelect.Value /><ChevronDown size={16} aria-hidden /></BaseSelect.Trigger>
      <BaseSelect.Portal>
        <BaseSelect.Positioner sideOffset={4} align="start" collisionPadding={keys ? { top: 8, left: 8, right: 8, bottom: 268 } : 8} alignItemWithTrigger={false}>
          <BaseSelect.Popup className="croft-popup croft-list croft-pick" data-short={!search || undefined} aria-label={label}>
            {search && <div className="croft-search"><Search aria-hidden /><BaseSelect.Input aria-label={`Szukaj: ${label}`} placeholder="Szukaj" /></div>}
            {search && <BaseSelect.Empty className="croft-pick-none">Nic nie pasuje</BaseSelect.Empty>}
            <BaseSelect.List className="croft-pick-list" aria-label={label}>
              {options.map((o) => (
                <BaseSelect.Item key={o.value} value={o.value} label={o.label} className="croft-item">
                  <BaseSelect.ItemText>{o.label}</BaseSelect.ItemText>
                  <BaseSelect.ItemIndicator className="croft-item-mark"><Check size={16} aria-hidden /></BaseSelect.ItemIndicator>
                </BaseSelect.Item>
              ))}
            </BaseSelect.List>
          </BaseSelect.Popup>
        </BaseSelect.Positioner>
      </BaseSelect.Portal>
    </BaseSelect.Root>
  )
  return <FieldFrame label={label}>{search ? <BaseSelect.FilterProvider value={query} onValueChange={setQuery} filter={matches} autoHighlight>{root}</BaseSelect.FilterProvider> : root}</FieldFrame>
}
/** Version 3 of question 8: a sheet from the bottom, as for "Więcej" and the filters. The keyboard waits for a press on the search. */
function SheetSelect({ label, value, onChange, options }: { label: string; value: string; onChange: (value: string) => void; options: readonly Option<string>[] }) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const list = useRef<HTMLDivElement>(null)
  const found = query.trim() ? options.filter((o) => matches(o.label, query.trim())) : options
  useEffect(() => { if (open) requestAnimationFrame(() => { const at = list.current?.querySelector<HTMLElement>('[aria-pressed="true"]'); if (at) list.current!.scrollTop = at.offsetTop - list.current!.clientHeight / 3 }) }, [open])
  const name = options.find((o) => o.value === value)?.label
  return (
    <div className="croft-field">
      <span className="croft-label" aria-hidden="true">{label}</span>
      <Dialog.Root open={open} onOpenChange={(next) => { setOpen(next); setQuery('') }}>
        <Dialog.Trigger className="croft-input" aria-label={`${label}: ${name}`}><span>{name}</span><ChevronDown size={16} aria-hidden /></Dialog.Trigger>
        <Dialog.Portal>
          <Dialog.Backdrop className="croft-backdrop" />
          <Dialog.Popup className="croft-sheet sheet-list" initialFocus={list as RefObject<HTMLElement | null>}>
            <header><Dialog.Title>{label}</Dialog.Title><Dialog.Close className="croft-icon" aria-label="Zamknij"><X size={18} aria-hidden /></Dialog.Close></header>
            <div className="croft-search"><Search aria-hidden /><input aria-label={`Szukaj: ${label}`} placeholder="Szukaj" value={query} onChange={(e) => setQuery(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && found[0]) { onChange(found[0].value); setOpen(false) } }} /></div>
            <div ref={list} tabIndex={-1} className="sheet-rows">
              {found.map((o) => <button key={o.value} type="button" className="croft-item" aria-pressed={o.value === value} onClick={() => { onChange(o.value); setOpen(false) }}>{o.label}{o.value === value && <Check size={16} aria-hidden />}</button>)}
              {!found.length && <p className="croft-pick-none">Nic nie pasuje</p>}
            </div>
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  )
}
/** A phone gives half of its screen to the keyboard, and a frame on a desktop has none. So the sample draws one. */
function Keys() {
  const [on, setOn] = useState(false)
  useEffect(() => {
    if (matchMedia('(pointer: coarse)').matches) return
    const look = () => setTimeout(() => { const at = document.activeElement; const typing = at instanceof HTMLInputElement && at.isConnected; setOn(typing); document.documentElement.toggleAttribute('data-keys', typing) })
    document.addEventListener('focusin', look); document.addEventListener('focusout', look)
    return () => { document.removeEventListener('focusin', look); document.removeEventListener('focusout', look) }
  }, [])
  // Over the dark behind a sheet, as a real one is.
  return on ? createPortal(<div className="keys" aria-hidden="true">{['qwertyuiop', 'asdfghjkl', 'zxcvbnm'].map((row) => <div key={row}>{[...row].map((k) => <i key={k}>{k}</i>)}</div>)}<div><i className="space">klawiatura telefonu</i></div></div>, document.body) : null
}
export function OnPhone({ v }: Props) {
  const [customer, setCustomer] = useState('c42')
  const [title, setTitle] = useState('Uchwyty do szafek')
  const [delivery, setDelivery] = useState('post')
  const [said, say] = useSaid()
  const field: ReactNode = v === 1 ? <SelectField label="Klient" value={customer} onChange={setCustomer} options={CUSTOMERS} />
    : v === 2 ? <OwnSelect label="Klient" value={customer} onChange={setCustomer} options={CUSTOMERS} search keys />
      : <SheetSelect label="Klient" value={customer} onChange={setCustomer} options={CUSTOMERS} />
  return (
    <Win kind="orders" here={1}>
      <Page title="Nowe zamówienie" back={{ href: '#list', label: 'Zamówienia' }}>
        <Form submit="Zapisz" cancelHref="#list" changed={false} onSubmit={() => say('Zapisano zamówienie.')}>
          <TextField label="Nazwa" value={title} onChange={setTitle} />
          {field}
          <SelectField label="Dostawa" value={delivery} onChange={setDelivery} options={[{ value: 'post', label: 'Paczka' }, { value: 'locker', label: 'Automat' }, { value: 'self', label: 'Odbiór własny' }]} />
        </Form>
      </Page>
      {said}<Keys />
    </Win>
  )
}

const FROM = [8, 16, 30] as const
const COUNTS = [7, 12, 24, 60] as const
/** The names in the order of the alphabet, as a list that a person has to look through. */
const NAMES = COUNTS.map((n) => CUSTOMERS.filter((_, i) => i % 7 === 0).slice(0, n).toSorted((a, b) => a.label.localeCompare(b.label, 'pl')))
export function SearchFrom({ v }: Props) {
  const [chosen, setChosen] = useState(NAMES.map((n) => n[Math.floor(n.length / 2)].value))
  const [all, setAll] = useState<'on' | 'off'>()
  const acts = useActs([...(all !== undefined ? [['back', 'Jak w tej wersji'] as const] : []), ...(all !== 'on' ? [['on', 'Wszędzie z szukaniem'] as const] : []), ...(all !== 'off' ? [['off', 'Wszędzie bez'] as const] : [])], (id) => setAll(id === 'back' ? undefined : id as 'on' | 'off'))
  const [said, say] = useSaid()
  return (
    <Part title="Kto odbiera" back="Zamówienia">
      <Form submit="Zapisz" cancelHref="#list" changed={false} onSubmit={() => say('Zapisano.')}>
        {COUNTS.map((n, i) => {
          const search = all ? all === 'on' : n >= FROM[v - 1]
          return <OwnSelect key={`${n}${search}`} label={`Lista z ${n} osobami`} value={chosen[i]} onChange={(x) => setChosen(chosen.with(i, x))} options={NAMES[i]} search={search} />
        })}
      </Form>
      {said}{acts}
    </Part>
  )
}
