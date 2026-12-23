// Fields for an hour, a day with an hour and a range of them.
import { Field } from '@base-ui/react/field'
import { Fieldset } from '@base-ui/react/fieldset'
import { Popover } from '@base-ui/react/popover'
import { Clock } from 'lucide-react'
import { useContext, useEffect, useId, useRef, useState, type ComponentProps, type FocusEvent, type KeyboardEvent, type ReactNode, type Ref, type RefObject } from 'react'
import { useChecked } from './checked'
import { RadioList } from './choices'
import { FieldFrame, OptionalMark, type FieldProps } from './controls'
import { DayPicker, write, type Limits, type Range } from './dates'
import { usePhone } from './screen'
import { LangContext, useTexts } from './texts'
import { moments, ownZone, readTime, sameClock, wallOf, type Wall } from './time'

const two = (n: number) => String(n).padStart(2, '0')
/** Every half hour of a day, "00:00" to "23:30". */
const HALVES = Array.from({ length: 48 }, (_, i) => `${two(Math.floor(i / 2))}:${i % 2 ? '30' : '00'}`)

/** Whether focus has left the field and everything in it, the clock and the calendar that it opens included. Those
 *  are drawn in a portal, outside of the field in the document, so they are known by their class. */
const leaves = (e: FocusEvent) => !e.currentTarget.contains(e.relatedTarget) && !e.relatedTarget?.closest('.croft-times, .croft-dates')

/** What a field says about its zone: nothing while its clock is the person's own. With `at`, the offset of that
 *  moment too. */
function useZoneNote(zone: string, at: Date | undefined) {
  const t = useTexts()
  const lang = useContext(LangContext)
  const when = at ?? new Date()
  if (sameClock(zone, ownZone(), when.getFullYear())) return undefined
  const name = (style: 'long' | 'longGeneric' | 'shortOffset') => new Intl.DateTimeFormat(lang, { timeZone: zone, timeZoneName: style }).formatToParts(when).find((p) => p.type === 'timeZoneName')!.value
  return `${t.zone} ${at ? `${name('long')} (${name('shortOffset')})` : name('longGeneric')}.`
}

/** The list of half hours. It opens at the hour of the field, or at the half hour before it, and at 08:00 while there is
 *  none. Arrows move by one, Page Up and Page Down by three hours, Home and End to the ends. */
function HalfHours({ box, value, onPick }: { box: RefObject<HTMLDivElement | null>; value: string | undefined; onPick: (time: string) => void }) {
  const t = useTexts()
  const [at, setAt] = useState(() => (value ? HALVES.findLast((half) => half <= value)! : '08:00'))
  const move = (e: KeyboardEvent) => {
    const by = { ArrowUp: -1, ArrowDown: 1, PageUp: -6, PageDown: 6, Home: -HALVES.length, End: HALVES.length }[e.key]
    if (by === undefined) return
    e.preventDefault()
    setAt(HALVES[Math.max(0, Math.min(HALVES.length - 1, HALVES.indexOf(at) + by))])
    requestAnimationFrame(() => box.current?.querySelector<HTMLElement>('[tabindex="0"]')?.focus())
  }
  // The hour stands in the middle of the list, not at its edge. Once the popup has its height.
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const list = box.current
      const option = list?.querySelector<HTMLElement>('[tabindex="0"]')
      if (list && option) list.scrollTop = option.offsetTop - (list.clientHeight - option.offsetHeight) / 2
    })
    return () => cancelAnimationFrame(frame)
  }, [box])
  return (
    <div ref={box} className="croft-halves" role="listbox" aria-label={t.hour} onKeyDown={move}>
      {HALVES.map((half) => <button type="button" role="option" key={half} className="croft-item" tabIndex={half === at ? 0 : -1} aria-selected={half === value} onClick={() => onPick(half)}>{half}</button>)}
    </div>
  )
}

/** The button in a field of an hour: every half hour of the day. Other minutes are typed. */
function ClockButton({ name, field, value, onPick }: { name: string; field: RefObject<HTMLElement | null>; value: string | undefined; onPick: (time: string) => void }) {
  const t = useTexts()
  const phone = usePhone()
  const [open, setOpen] = useState(false)
  const list = useRef<HTMLDivElement>(null)
  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger className="croft-icon croft-clock" aria-label={`${name}: ${t.pickTime}`}><Clock size={16} aria-hidden /></Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner anchor={field} sideOffset={4} align="start" collisionPadding={8} collisionAvoidance={phone ? { side: 'shift' } : undefined}>
          <Popover.Popup className="croft-popup croft-times" aria-label={name} initialFocus={() => list.current?.querySelector<HTMLElement>('[tabindex="0"]') ?? true}>
            <HalfHours box={list} value={value} onPick={(time) => { onPick(time); setOpen(false) }} />
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  )
}

/** A text field for an hour, with the button that offers them. */
function TimeBox({ name, text, onType, input }: { name: string; text: string; onType: (text: string) => void; input: (props: ComponentProps<'input'>) => ReactNode }) {
  const t = useTexts()
  const box = useRef<HTMLSpanElement>(null)
  return (
    <span ref={box} className="croft-timebox" data-shape={t.timeShape}>
      {input({ className: 'croft-input', inputMode: 'numeric', autoComplete: 'off', placeholder: t.timeShape, value: text })}
      <ClockButton name={name} field={box} value={readTime(text)} onPick={onType} />
    </span>
  )
}

/** An hour of the day, such as when something repeats. `value` is "09:30". */
export function TimeField({ value, onChange, zone, label, hint, error, optional }: FieldProps & {
  value: string | undefined; onChange: (time: string | undefined) => void
  /** The zone in which the hour is meant, such as "America/New_York". Without it, the person's own. */
  zone?: string
}) {
  const t = useTexts()
  // What was typed, and the value at that moment. A value set elsewhere since then replaces it.
  const [typed, setTyped] = useState<{ text: string; was?: string }>()
  const [left, setLeft] = useState(false)
  const mine = !!typed && typed.was === value
  const text = mine ? typed.text : value ?? ''
  const problem = text.trim() && !readTime(text) ? t.badTime : undefined
  const { ref, shown } = useChecked(readTime(text) ?? text, error, { problem, left, typed: mine, drop: () => { setTyped(undefined); setLeft(false) } })
  const note = useZoneNote(zone ?? ownZone(), undefined)
  const type = (next: string) => {
    const time = readTime(next)
    setTyped({ text: next, was: time })
    setLeft(false)
    if (time !== value) onChange(time)
  }
  return (
    <FieldFrame frameRef={ref} label={label} optional={optional} hint={[note, hint].filter(Boolean).join(' ') || undefined} error={shown}>
      <div className="croft-time" data-unreadable={problem ? '' : undefined} onBlur={(e) => { if (!leaves(e)) return; setLeft(true); if (!problem) setTyped(undefined) }}>
        <TimeBox name={label} text={text} onType={type} input={(props) => <Field.Control {...props} value={text} onValueChange={type} />} />
      </div>
    </FieldFrame>
  )
}

/** What the two controls of one moment hold. `later`: the second of the two times that the clock shows that night. */
type Draft = { day?: Date; time: string; later?: boolean }
type Part = 'day' | 'time' | 'which'

const wallAt = (day: Date, time: string): Wall => ({ year: day.getFullYear(), month: day.getMonth(), day: day.getDate(), hour: Number(time.slice(0, 2)), minute: Number(time.slice(3)) })
function draftOf(at: Date | undefined, zone: string): Draft {
  if (!at) return { time: '' }
  const wall = wallOf(at, zone)
  const both = moments(wall, zone)
  return { day: new Date(wall.year, wall.month, wall.day), time: `${two(wall.hour)}:${two(wall.minute)}`, later: both.length === 2 ? at.getTime() >= both[1].getTime() : undefined }
}
/** The moment that the two controls say, or what stands in the way. Nothing at all is neither. */
function readDraft({ day, time: text, later }: Draft, zone: string, t: ReturnType<typeof useTexts>): { at?: Date; time?: string; twice?: boolean; problem?: string; part?: Part } {
  const time = readTime(text)
  if (!day && !text.trim()) return {}
  if (text.trim() && !time) return { problem: t.badTime, part: 'time' }
  if (!day) return { time, problem: t.noDay, part: 'day' }
  if (!time) return { problem: t.noTime, part: 'time' }
  const found = moments(wallAt(day, time), zone)
  if (!found.length) return { time, problem: t.noHour(time), part: 'time' }
  // Never a guess: the person says which of the two.
  if (found.length === 2) return later === undefined ? { time, twice: true, problem: t.pickWhich, part: 'which' } : { time, twice: true, at: found[later ? 1 : 0] }
  return { time, at: found[0] }
}
/** On leaving a field that cannot give a value yet, an hour that can be read is written in full all the same. */
const tidy = (draft: Draft): Draft => ({ ...draft, time: readTime(draft.time) ?? draft.time })
/** What the two controls say, however the hour is written. */
const said = ({ day, time, later }: Draft) => `${day?.getTime()} ${readTime(time) ?? time} ${later}`
/** A new day or hour asks again which of the two it is. */
const changed = (draft: Draft, change: Partial<Draft>): Draft => ({ ...draft, later: undefined, ...change })

/** The question when the clock shows an hour twice. `end` says which end of a range it is about, where its place does
 *  not. */
function Which({ draft, zone, onChange, invalid, end }: { draft: Draft; zone: string; onChange: (next: Draft) => void; invalid: boolean; end?: string }) {
  const t = useTexts()
  const id = useId()
  const { twice, time } = readDraft(draft, zone, t)
  if (!twice) return null
  return (
    <div className="croft-which" data-refused={invalid || undefined}>
      <p id={id}>{end && `${end}: `}{t.twice(time!)}</p>
      <RadioList labelledBy={id} value={draft.later === undefined ? undefined : draft.later ? 'later' : 'earlier'} onChange={(v) => onChange({ ...draft, later: v === 'later' })}
        options={[{ value: 'earlier', label: t.summer(time!) }, { value: 'later', label: t.winter(time!) }]} />
    </div>
  )
}

/** A day of a moment. `said` is what its button is called before the date. */
function Day({ id, label, said, value, onChange, today, invalid, describedBy, empty, min, max }: Limits & {
  id?: string; label: string; said: string; value: Date | undefined; onChange: (day: Date | undefined) => void
  today: Date; invalid: boolean; describedBy?: string; empty: string
}) {
  const lang = useContext(LangContext)
  return <DayPicker id={id} label={label} name={`${said}: ${value ? write(value, lang) : empty}`} value={value} today={today} min={min} max={max} empty={empty} invalid={invalid} describedBy={describedBy} onChange={onChange} />
}

/** An hour of a moment. `name` is that of its end, `said` the name of the input itself. */
function Hour({ id, name, said, text, onType, invalid, describedBy }: { id?: string; name: string; said: string; text: string; onType: (text: string) => void; invalid: boolean; describedBy?: string }) {
  return <TimeBox name={name} text={text} onType={onType} input={(props) => <input {...props} id={id} aria-label={said} aria-invalid={invalid || undefined} aria-describedby={describedBy} onChange={(e) => onType(e.target.value)} />} />
}

/** A control of a range with its name above it, so that it says what it is wherever the line breaks. */
function Cell({ name, children }: { name: string; children: (id: string) => ReactNode }) {
  const id = useId()
  return <div className="croft-cell"><label htmlFor={id}>{name}</label>{children(id)}</div>
}

/** The name, the controls, and the hint or the error of a field that holds more than one control. */
function Group({ frameRef, label, optional, note, error, unreadable, onBlur, children }: { frameRef: Ref<HTMLFieldSetElement>; label: string; optional?: boolean; note?: string; error?: string; unreadable: boolean; onBlur: (e: FocusEvent) => void; children: (describedBy: string | undefined) => ReactNode }) {
  const id = useId()
  const said = error ?? note
  return (
    <Fieldset.Root ref={frameRef} className="croft-field croft-set" data-unreadable={unreadable ? '' : undefined} onBlur={onBlur}>
      <Fieldset.Legend className="croft-label">{label}<OptionalMark optional={optional} /></Fieldset.Legend>
      {children(said ? id : undefined)}
      {said && <div id={id} className={error ? 'croft-error' : 'croft-hint'}>{said}</div>}
    </Fieldset.Root>
  )
}

type Moments = Limits & {
  /** Where the calendar opens while there is no date. */
  today: Date
  /** The zone in which the hours are meant, such as "America/New_York". Without it, the person's own. */
  zone?: string
}

/** A day with an hour. An hour that the clocks jump over is an error, and one that they show twice is a question. */
export function DateTimeField({ value, onChange, today, zone, min, max, label, hint, error, optional, empty }: FieldProps & Moments & {
  value: Date | undefined; onChange: (at: Date | undefined) => void
  /** What the field says while there is no date, such as "No due date". */
  empty?: string
}) {
  const t = useTexts()
  const used = zone ?? ownZone()
  const [typed, setTyped] = useState<{ draft: Draft; was?: number }>()
  const [left, setLeft] = useState(false)
  const mine = !!typed && typed.was === value?.getTime()
  const draft = mine ? typed.draft : draftOf(value, used)
  const read = readDraft(draft, used, t)
  const { ref, shown } = useChecked(said(draft), error, { problem: read.problem, left, typed: mine, drop: () => { setTyped(undefined); setLeft(false) } })
  const note = useZoneNote(used, value ?? today)
  const change = (next: Draft) => {
    const { at } = readDraft(next, used, t)
    setTyped({ draft: next, was: at?.getTime() })
    setLeft(false)
    if (at?.getTime() !== value?.getTime()) onChange(at)
  }
  const invalid = shown ? read.part ?? 'all' : undefined
  const bad = (part: Part) => invalid === part || invalid === 'all'
  return (
    <Group frameRef={ref} label={label} optional={optional} note={[note, hint].filter(Boolean).join(' ') || undefined} error={shown} unreadable={!!read.problem}
      onBlur={(e) => { if (!leaves(e)) return; setLeft(true); setTyped(read.problem ? typed && { ...typed, draft: tidy(typed.draft) } : undefined) }}>
      {(describedBy) => (
        <>
          <div className="croft-moment">
            <Day label={label} said={`${label}, ${t.date.toLowerCase()}`} value={draft.day} today={today} min={min} max={max} empty={empty ?? t.pickDay} invalid={bad('day')} describedBy={describedBy} onChange={(day) => change(changed(draft, { day }))} />
            <Hour name={label} said={`${label}, ${t.hour.toLowerCase()}`} text={draft.time} invalid={bad('time')} describedBy={describedBy} onType={(time) => change(changed(draft, { time }))} />
          </div>
          <Which draft={draft} zone={used} onChange={change} invalid={invalid === 'which'} />
        </>
      )}
    </Group>
  )
}

/** Both ends of a range as its controls hold them. */
type Ends = { from: Draft; to: Draft }

/** From a moment to a later one, both with their hour. The day is named once, and one press adds a second day. It gives
 *  a value only when both ends are there and in this order. */
export function DateTimeRangeField({ value, onChange, today, zone, min, max, label, hint, error, optional }: FieldProps & Moments & {
  value: Range | undefined; onChange: (range: Range | undefined) => void
}) {
  const t = useTexts()
  const used = zone ?? ownZone()
  const key = (range: Range | undefined) => (range ? `${range.from.getTime()}-${range.to.getTime()}` : '')
  const [typed, setTyped] = useState<Ends & { was: string }>()
  const [left, setLeft] = useState(false)
  // The person asked for a second day, or took it back.
  const [asked, setAsked] = useState<boolean>()
  const mine = !!typed && typed.was === key(value)
  const held: Ends = mine ? typed : { from: draftOf(value?.from, used), to: draftOf(value?.to, used) }
  const spans = !!held.from.day && !!held.to.day && held.from.day.getTime() !== held.to.day.getTime()
  const days = spans || !!asked
  // With one day, both ends stand on it.
  const day = held.from.day ?? held.to.day
  const ends: Ends = days ? held : { from: { ...held.from, day }, to: { ...held.to, day } }
  const read = ({ from, to }: Ends) => {
    const both = [readDraft(from, used, t), readDraft(to, used, t)] as const
    const [a, b] = both
    // One end without the other is no range.
    const missing = (end: typeof a, other: typeof a) => (end.problem || end.at || !(other.problem || other.at) ? undefined : t.noDay)
    const problems = [a.problem ?? missing(a, b), b.problem ?? missing(b, a)] as const
    const parts = [problems[0] ? a.part ?? 'day' : undefined, problems[1] ? b.part ?? 'day' : undefined] as const
    const backwards = !!a.at && !!b.at && b.at <= a.at
    // The one day belongs to neither end, so what is wrong with it names none.
    const of = (i: 0 | 1) => (!days && parts[i] === 'day' ? problems[i]! : `${i ? t.to : t.from}: ${problems[i]}`)
    const problem = problems[0] ? of(0) : problems[1] ? of(1) : backwards ? t.endFirst : undefined
    const invalid: readonly (Part | 'all' | undefined)[] = [parts[0], parts[1] ?? (!problems[0] && backwards ? 'all' : undefined)]
    return { problem, invalid, range: a.at && b.at && !backwards ? { from: a.at, to: b.at } : undefined }
  }
  const now = read(ends)
  const { ref, shown } = useChecked(`${said(ends.from)} ${said(ends.to)}`, error, { problem: now.problem, left, typed: mine, drop: () => { setTyped(undefined); setLeft(false); setAsked(undefined) } })
  const note = useZoneNote(used, value?.from ?? today)
  const change = (next: Ends) => {
    const { range } = read(next)
    setTyped({ ...next, was: key(range) })
    setLeft(false)
    if (days) setAsked(true)
    if (key(range) !== key(value)) onChange(range)
  }
  const sameDay = () => {
    setAsked(false)
    const to = ends.to.day?.getTime() === day?.getTime() ? ends.to : changed(ends.to, { day })
    const next = { from: { ...ends.from, day }, to }
    const { range } = read(next)
    setTyped({ ...next, was: key(range) })
    setLeft(false)
    if (key(range) !== key(value)) onChange(range)
  }
  // What is marked: the app's error marks all, a backwards range only its end.
  const [first, second] = !shown ? [] : now.problem ? now.invalid : ['all', 'all'] as const
  const bad = (invalid: Part | 'all' | undefined, part: Part) => invalid === part || invalid === 'all'
  const hour = (end: 'from' | 'to', describedBy: string | undefined, id: string, saidToo?: string) => (
    <Hour id={id} name={`${label}, ${t[end].toLowerCase()}`} said={`${label}, ${t[end].toLowerCase()}${saidToo ?? ''}`} text={ends[end].time} describedBy={describedBy}
      invalid={bad(end === 'from' ? first : second, 'time')} onType={(time) => change({ ...ends, [end]: changed(ends[end], { time }) })} />
  )
  return (
    <Group frameRef={ref} label={label} optional={optional} note={[note, hint].filter(Boolean).join(' ') || undefined} error={shown} unreadable={!!now.problem}
      onBlur={(e) => { if (!leaves(e)) return; setLeft(true); setTyped(now.problem ? typed && { ...typed, from: tidy(typed.from), to: tidy(typed.to) } : undefined) }}>
      {(describedBy) => (
        <>
          <div className="croft-span">
            {days ? (['from', 'to'] as const).map((end, i) => (
              <div key={end} className="croft-span-end">
                <Cell name={i ? t.toDay : t.fromDay}>{(id) => (
                  // The calendar of the end opens where the range begins.
                  <Day id={id} label={`${label}, ${t[end].toLowerCase()}`} said={`${label}, ${(i ? t.toDay : t.fromDay).toLowerCase()}`} value={ends[end].day} today={(end === 'to' && ends.from.day) || today} min={min} max={max} empty={t.pickDay}
                    invalid={bad(i ? second : first, 'day')} describedBy={describedBy} onChange={(next) => change({ ...ends, [end]: changed(ends[end], { day: next }) })} />
                )}</Cell>
                <Cell name={t.hour}>{(id) => hour(end, describedBy, id, `, ${t.hour.toLowerCase()}`)}</Cell>
              </div>
            )) : (
              <>
                <Cell name={t.day}>{(id) => (
                  <Day id={id} label={label} said={`${label}, ${t.day.toLowerCase()}`} value={day} today={today} min={min} max={max} empty={t.pickDay} invalid={first === 'day' || first === 'all' || second === 'day'} describedBy={describedBy}
                    onChange={(next) => change({ from: changed(ends.from, { day: next }), to: changed(ends.to, { day: next }) })} />
                )}</Cell>
                {/* The two hours never part: they wrap under the day together. */}
                <div className="croft-span-end">
                  <Cell name={t.from}>{(id) => hour('from', describedBy, id)}</Cell>
                  <Cell name={t.to}>{(id) => hour('to', describedBy, id)}</Cell>
                </div>
              </>
            )}
          </div>
          {(['from', 'to'] as const).map((end, i) => <Which key={end} end={days ? undefined : t[end]} draft={ends[end]} zone={used} invalid={(i ? second : first) === 'which'} onChange={(next) => change({ ...ends, [end]: next })} />)}
          <button type="button" className="croft-link-button croft-another" onClick={days ? sameDay : () => setAsked(true)}>{days ? t.sameDay : t.anotherDay}</button>
        </>
      )}
    </Group>
  )
}
