// Questions 2 to 4: which fields are marked, an hour, and a day with an hour.
import { Field } from '@base-ui/react/field'
import { Popover } from '@base-ui/react/popover'
import { CalendarDays, ChevronLeft, ChevronRight, Clock } from 'lucide-react'
import { useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { DateField, DateTimeField, DateTimeRangeField, Form, NumberField, Page, SelectField, TextField, TimeField, type Range } from '../../../src'
import { useChecked } from '../../../src/checked'
import { FieldFrame } from '../../../src/controls'
import { usePhone } from '../../../src/screen'
import { readTime } from '../../../src/time'
import { at, clock, NOW } from '../../../demo/shared'
import { Part, useSaid, Win, type Props } from './shared'

const two = (n: number) => String(n).padStart(2, '0')
const dateText = (d: Date) => `${two(d.getDate())}.${two(d.getMonth() + 1)}.${d.getFullYear()}`

// ---- 2. which fields are marked
export function Marks({ v }: Props) {
  const [name, setName] = useState('')
  const [who, setWho] = useState('Anna Lis')
  const [phone, setPhone] = useState('')
  const [range, setRange] = useState<Range | undefined>({ from: at(2, 17), to: at(2, 19) })
  const [people, setPeople] = useState<number | undefined>(12)
  const [notes, setNotes] = useState('')
  const [said, say] = useSaid()
  const must = (label: string) => (v === 2 ? `${label} *` : label)
  const may = v === 1
  return (
    <Part title="Nowa rezerwacja" back="Rezerwacje">
      <Form submit="Zarezerwuj" cancelHref="#list" changed={false} onSubmit={() => { if (name.trim() && who.trim() && range && people) say('Zarezerwowano salę.') }}>
        {v === 2 && <p className="muted">* pole wymagane</p>}
        <TextField label={must('Nazwa spotkania')} value={name} onChange={setName} error={name.trim() ? undefined : 'Wpisz nazwę spotkania.'} />
        <TextField label={must('Kto rezerwuje')} value={who} onChange={setWho} error={who.trim() ? undefined : 'Wpisz imię i nazwisko.'} />
        <TextField label="Telefon" optional={may} value={phone} onChange={setPhone} />
        <DateTimeRangeField label={must('Kiedy')} today={NOW} value={range} onChange={setRange} error={range ? undefined : 'Wybierz, od kiedy do kiedy.'} />
        <NumberField label={must('Liczba osób')} unit="os." min={1} max={40} whole value={people} onChange={setPeople} error={people ? undefined : 'Wpisz liczbę osób.'} />
        <TextField label="Uwagi" long optional={may} value={notes} onChange={setNotes} />
      </Form>
      {said}
    </Part>
  )
}

// ---- 3. an hour
const HALVES = Array.from({ length: 48 }, (_, i) => `${two(Math.floor(i / 2))}:${i % 2 ? '30' : '00'}`)
/** Every half hour of the day under each other, open at the hour of the field. Arrows move, Enter picks. */
function Halves({ value, onPick }: { value?: string; onPick: (time: string) => void }) {
  const near = HALVES.findLast((h) => h <= (value ?? '08:00'))!
  const [cursor, setCursor] = useState(near)
  const box = useRef<HTMLDivElement>(null)
  const step = (e: KeyboardEvent) => {
    const by = { ArrowDown: 1, ArrowUp: -1, PageDown: 6, PageUp: -6 }[e.key]
    if (!by) return
    e.preventDefault()
    const next = HALVES[Math.max(0, Math.min(47, HALVES.indexOf(cursor) + by))]
    setCursor(next)
    requestAnimationFrame(() => box.current?.querySelector<HTMLElement>('[tabindex="0"]')?.focus())
  }
  return (
    <div ref={box} onKeyDown={step} className="halves">
      {HALVES.map((h) => <button type="button" key={h} className="croft-item" tabIndex={h === cursor ? 0 : -1} aria-pressed={h === value} onClick={() => onPick(h)}>{h}</button>)}
    </div>
  )
}
/** The same field in versions 2 and 3: "9", "930" and "9:30" are read as in the library. Only what opens differs. */
function PlainTime({ label, hint, error, value, onChange, list }: { label: string; hint?: string; error?: string; value?: string; onChange: (time?: string) => void; list?: boolean }) {
  const [typed, setTyped] = useState<{ text: string; was?: string }>()
  const [left, setLeft] = useState(false)
  const [open, setOpen] = useState(false)
  const popup = useRef<HTMLDivElement>(null)
  const text = typed && typed.was === value ? typed.text : value ?? ''
  const problem = text.trim() && !readTime(text) ? 'Wpisz godzinę, np. 9:30.' : undefined
  const { ref, shown } = useChecked(readTime(text) ?? text, error, { problem, left, typed: !!typed, drop: () => { setTyped(undefined); setLeft(false) } })
  const type = (next: string) => { const time = readTime(next); setTyped({ text: next, was: time }); setLeft(false); if (time !== value) onChange(time) }
  // Without a list the arrows go to the next quarter, so that the hand stays on the keyboard.
  const nudge = (e: KeyboardEvent) => {
    const by = list ? 0 : { ArrowUp: 15, ArrowDown: -15 }[e.key]
    if (!by) return
    e.preventDefault()
    const [h, m] = (value ?? '08:00').split(':').map(Number)
    const total = ((by > 0 ? Math.floor((h * 60 + m) / 15) : Math.ceil((h * 60 + m) / 15)) * 15 + by + 1440) % 1440
    type(value ? `${two(Math.floor(total / 60))}:${two(total % 60)}` : '08:00')
  }
  return (
    <FieldFrame frameRef={ref} label={label} hint={hint} error={shown}>
      <div className="croft-time" data-unreadable={problem ? '' : undefined} onKeyDown={nudge} onBlur={(e) => { if (e.currentTarget.contains(e.relatedTarget)) return; setLeft(true); if (!problem) setTyped(undefined) }}>
        <span className="croft-timebox" data-shape="gg:mm" data-bare={!list || undefined}>
          <Field.Control className="croft-input" inputMode="numeric" autoComplete="off" placeholder="gg:mm" value={text} onValueChange={type} />
          {list && (
            <Popover.Root open={open} onOpenChange={setOpen}>
              <Popover.Trigger className="croft-icon croft-clock" aria-label={`${label}: wybierz godzinę`}><Clock size={16} aria-hidden /></Popover.Trigger>
              <Popover.Portal>
                <Popover.Positioner sideOffset={4} align="end" collisionPadding={8}>
                  <Popover.Popup ref={popup} className="croft-popup halves-popup" aria-label={label} initialFocus={() => popup.current?.querySelector<HTMLElement>('[tabindex="0"]') ?? null}>
                    <Halves value={value} onPick={(h) => { type(h); setOpen(false) }} />
                  </Popover.Popup>
                </Popover.Positioner>
              </Popover.Portal>
            </Popover.Root>
          )}
        </span>
      </div>
    </FieldFrame>
  )
}
export function Times({ v }: Props) {
  const [often, setOften] = useState('daily')
  const [start, setStart] = useState<string | undefined>('14:00')
  const [quiet, setQuiet] = useState<string>()
  const [said, say] = useSaid()
  const one = (label: string, value: string | undefined, onChange: (time?: string) => void, hint?: string) => {
    const error = value ? undefined : 'Wpisz godzinę.'
    return v === 1 ? <TimeField label={label} hint={hint} value={value} onChange={onChange} error={error} /> : <PlainTime label={label} hint={hint ?? (v === 3 ? 'Np. 9, 930 albo 9:30.' : undefined)} value={value} onChange={onChange} error={error} list={v === 2} />
  }
  return (
    <Part title="Plan kopii" back="Urządzenia">
      <Form submit="Zapisz plan" cancelHref="#list" changed={false} onSubmit={() => { if (start && quiet) say('Zapisano plan.') }}>
        <SelectField label="Jak często" value={often} onChange={setOften} options={[{ value: 'daily', label: 'Codziennie' }, { value: 'work', label: 'W dni robocze' }]} />
        {one('Godzina kopii', start, setStart)}
        {one('Cisza do', quiet, setQuiet)}
      </Form>
      {said}
    </Part>
  )
}

// ---- 4. a day with an hour, and a range
const DAYS = ['pn', 'wt', 'śr', 'cz', 'pt', 'so', 'nd']
const same = (a?: Date, b?: Date) => !!a && !!b && a.toDateString() === b.toDateString()
const dayAt = (day: Date, time: string) => new Date(day.getFullYear(), day.getMonth(), day.getDate(), Number(time.slice(0, 2)), Number(time.slice(3)))
/** A month for the one window of version 2. */
function Month({ from, to, onPick }: { from?: Date; to?: Date; onPick: (d: Date) => void }) {
  const [first, setFirst] = useState(() => { const d = from ?? NOW; return new Date(d.getFullYear(), d.getMonth(), 1) })
  const lead = (first.getDay() + 6) % 7
  const length = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate()
  const turn = (by: number) => setFirst(new Date(first.getFullYear(), first.getMonth() + by, 1))
  return (
    <div className="croft-calendar">
      <div>
        <button type="button" className="croft-icon" aria-label="Poprzedni miesiąc" onClick={() => turn(-1)}><ChevronLeft size={18} aria-hidden /></button>
        <strong>{first.toLocaleDateString('pl', { month: 'long', year: 'numeric' })}</strong>
        <button type="button" className="croft-icon" aria-label="Następny miesiąc" onClick={() => turn(1)}><ChevronRight size={18} aria-hidden /></button>
      </div>
      <table>
        <thead><tr>{DAYS.map((d) => <th key={d} scope="col">{d}</th>)}</tr></thead>
        <tbody>{Array.from({ length: Math.ceil((lead + length) / 7) }, (_, w) => (
          <tr key={w}>{Array.from({ length: 7 }, (_, i) => {
            const n = w * 7 + i - lead + 1
            if (n < 1 || n > length) return <td key={i} />
            const d = new Date(first.getFullYear(), first.getMonth(), n)
            const end = same(d, from) || same(d, to)
            return <td key={i}><button type="button" aria-pressed={end} data-end={end || undefined} data-within={(from && to && !end && d > from && d < to) || undefined} aria-label={d.toLocaleDateString('pl', { weekday: 'long', day: 'numeric', month: 'long' })} onClick={() => onPick(d)}>{n}</button></td>
          })}</tr>
        ))}</tbody>
      </table>
    </div>
  )
}
/** Version 2: one field that says it all, and one window with the calendar and the hours. */
function OneField({ label, range, value, onChange }: { label: string; range?: boolean; value: { from?: Date; to?: Date }; onChange: (next: { from?: Date; to?: Date }) => void }) {
  const phone = usePhone()
  const { from, to } = value
  // The second press on a day after the first one ends the range, as in the filter of dates.
  const [half, setHalf] = useState(false)
  const pick = (d: Date) => {
    const start = from ? clock(from) : '09:00'
    if (!range) { onChange({ from: dayAt(d, start) }); return }
    const end = to ? clock(to) : '10:00'
    if (half && from && dayAt(d, '23:59') > from) { onChange({ from, to: dayAt(d, end) }); setHalf(false) } else { onChange({ from: dayAt(d, start), to: dayAt(d, end) }); setHalf(true) }
  }
  const wrong = range && from && to && to <= from ? 'Koniec jest przed początkiem.' : undefined
  const text = !from ? 'Wybierz' : !range || !to ? `${dateText(from)}, ${clock(from)}` : same(from, to) ? `${dateText(from)}, ${clock(from)} do ${clock(to)}` : `${dateText(from)}, ${clock(from)} do ${dateText(to)}, ${clock(to)}`
  return (
    <FieldFrame label={label} error={wrong}>
      <Popover.Root onOpenChange={() => setHalf(false)}>
        <Popover.Trigger className="croft-input" aria-label={`${label}: ${text}`} data-invalid={wrong ? '' : undefined}><span>{text}</span><CalendarDays size={16} aria-hidden /></Popover.Trigger>
        <Popover.Portal>
          <Popover.Positioner sideOffset={4} align="start" collisionPadding={8} collisionAvoidance={phone ? { side: 'shift' } : undefined}>
            <Popover.Popup className="croft-popup croft-dates" aria-label={label}>
              <div>
                <Month from={from} to={range ? to : undefined} onPick={pick} />
                <div className="croft-ends">
                  <PlainTime label={range ? 'Od' : 'Godzina'} list value={from && clock(from)} onChange={(time) => { if (from && time) onChange({ ...value, from: dayAt(from, time) }) }} />
                  {range && <PlainTime label="Do" list value={to && clock(to)} onChange={(time) => { if (to && time) onChange({ ...value, to: dayAt(to, time) }) }} />}
                </div>
              </div>
            </Popover.Popup>
          </Popover.Positioner>
        </Popover.Portal>
      </Popover.Root>
    </FieldFrame>
  )
}
/** Version 3: a day and two hours in a line, as people say it. A range over more days gets its second day when asked. */
function DayFirst({ from, to, onChange }: { from: Date; to: Date; onChange: (from: Date, to: Date) => void }) {
  const [days, setDays] = useState(!same(from, to))
  const [hours, setHours] = useState<{ from?: string; to?: string }>({ from: clock(from), to: clock(to) })
  const wrong = to <= from ? 'Koniec jest przed początkiem.' : undefined
  const set = (end: 'from' | 'to', time?: string) => {
    setHours({ ...hours, [end]: time })
    if (time) onChange(end === 'from' ? dayAt(from, time) : from, end === 'to' ? dayAt(to, time) : to)
  }
  const day = (d: Date | undefined, end: 'from' | 'to') => {
    if (!d) return
    const [a, b] = [end === 'from' ? dayAt(d, clock(from)) : from, end === 'to' || !days ? dayAt(d, clock(to)) : to]
    onChange(a, b)
  }
  const time = (end: 'from' | 'to', label: string): ReactNode => <TimeField label={label} value={hours[end]} onChange={(t) => set(end, t)} error={hours[end] ? end === 'to' ? wrong : undefined : 'Wpisz godzinę.'} />
  return (
    <div className="dayfirst" data-days={days || undefined}>
      <DateField label={days ? 'Od dnia' : 'Dzień'} today={NOW} empty="Wybierz dzień" value={from} onChange={(d) => day(d, 'from')} />
      {time('from', days ? 'Godzina' : 'Od')}
      {days && <DateField label="Do dnia" today={from} empty="Wybierz dzień" value={to} onChange={(d) => day(d, 'to')} />}
      {time('to', days ? 'Godzina' : 'Do')}
      <button type="button" className="croft-link-button" onClick={() => { if (days) onChange(from, dayAt(from, clock(to))); setDays(!days) }}>{days ? 'Kończy się tego samego dnia' : 'Kończy się innego dnia'}</button>
    </div>
  )
}
export function DayAndTime({ v, p }: Props) {
  const trip = p === 'b'
  const [name, setName] = useState(trip ? 'Remont sali dużej' : 'Zebranie wspólnoty')
  const [range, setRange] = useState<{ from?: Date; to?: Date }>(trip ? { from: at(13, 8), to: at(16, 16) } : { from: at(2, 17), to: at(2, 19) })
  const [remind, setRemind] = useState<{ from?: Date }>({ from: at(1, 9) })
  const [said, say] = useSaid()
  const whole = range.from && range.to ? { from: range.from, to: range.to } : undefined
  return (
    <Win kind="rooms" here={1}>
      <Page title={trip ? 'Sala zajęta' : 'Nowa rezerwacja'} back={{ href: '#list', label: 'Rezerwacje' }}>
        <Form submit="Zapisz" cancelHref="#list" changed={false} onSubmit={() => { if (whole && whole.to > whole.from) say('Zapisano.') }}>
          <TextField label={trip ? 'Powód' : 'Nazwa spotkania'} value={name} onChange={setName} />
          {v === 1 && <DateTimeRangeField label="Kiedy" today={NOW} value={whole} onChange={(r) => setRange(r ?? {})} error={whole ? undefined : 'Wybierz, od kiedy do kiedy.'} />}
          {v === 2 && <OneField label="Kiedy" range value={range} onChange={setRange} />}
          {v === 3 && whole && <DayFirst {...whole} onChange={(from, to) => setRange({ from, to })} />}
          {v === 1 && <DateTimeField label="Przypomnienie" today={NOW} value={remind.from} onChange={(from) => setRemind({ from })} />}
          {v === 2 && <OneField label="Przypomnienie" value={remind} onChange={setRemind} />}
          {v === 3 && <Remind value={remind.from} onChange={(from) => setRemind({ from })} />}
        </Form>
      </Page>
      {said}
    </Win>
  )
}
/** One moment in version 3 has the same line: a day and an hour, each with its name. */
function Remind({ value, onChange }: { value?: Date; onChange: (at: Date) => void }) {
  const [time, setTime] = useState(value && clock(value))
  return (
    <div className="dayfirst">
      <DateField label="Przypomnienie" today={NOW} empty="Wybierz dzień" value={value} onChange={(d) => { if (d) onChange(dayAt(d, time ?? '09:00')) }} />
      <TimeField label="Godzina" value={time} onChange={(t) => { setTime(t); if (t && value) onChange(dayAt(value, t)) }} error={time ? undefined : 'Wpisz godzinę.'} />
    </div>
  )
}
