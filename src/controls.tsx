import { Checkbox as BaseCheckbox } from '@base-ui/react/checkbox'
import { Field } from '@base-ui/react/field'
import { Fieldset } from '@base-ui/react/fieldset'
import { Radio } from '@base-ui/react/radio'
import { RadioGroup } from '@base-ui/react/radio-group'
import { Select as BaseSelect } from '@base-ui/react/select'
import { Switch as BaseSwitch } from '@base-ui/react/switch'
import { Check, ChevronDown } from 'lucide-react'
import { createContext, useContext, useEffect, useId, useRef, useState, type ReactNode, type Ref } from 'react'
import { useChecked } from './checked'
import { Cut, isLongText } from './cut'
import { useTexts } from './texts'
import { isLong, ListRoot, ManyBox, SearchedList } from './longlist'
import { Tipped } from './tip'
import type { Reason } from './types'

export type Option<V extends string> = { value: V; label: string }

/** On a page of settings it waits for the bar with "Save" (`Page save`). Elsewhere it takes effect at once. In a form, use
 *  Checkbox. @beta */
export function Switch({ label, checked, onChange, disabled }: { label: string; checked: boolean; onChange: (on: boolean) => void; disabled?: Reason }) {
  return (
    <Tipped text={disabled}>
      <BaseSwitch.Root className="croft-switch" aria-label={label} checked={checked} onCheckedChange={(on) => onChange(on)} readOnly={!!disabled} aria-disabled={disabled ? true : undefined}>
        <BaseSwitch.Thumb className="croft-thumb" />
      </BaseSwitch.Root>
    </Tipped>
  )
}

/** True in the sheet of filters on a phone, where each choice has its name above it, as in a form. */
export const InSheet = createContext(false)
/** Internal: in that sheet the name of a choice is visible. A screen reader has it from the control itself. */
export function Labelled({ label, children }: { label: string; children: ReactNode }) {
  return useContext(InSheet) ? <div className="croft-field"><span className="croft-label" aria-hidden="true">{label}</span>{children}</div> : children
}

/** Two to four short options, all visible. For more, use Select. @beta */
export function Segmented<V extends string>({ label, value, onChange, options }: {
  label: string; value: V; onChange: (value: V) => void
  options: readonly [Option<V>, Option<V>] | readonly [Option<V>, Option<V>, Option<V>] | readonly [Option<V>, Option<V>, Option<V>, Option<V>]
}) {
  return (
    <Labelled label={label}>
      <RadioGroup className="croft-segments" aria-label={label} value={value} onValueChange={(v) => onChange(v as V)}>
        {options.map((o) => <Radio.Root key={o.value} value={o.value} className="croft-segment" aria-label={o.label}>{o.label}</Radio.Root>)}
      </RadioGroup>
    </Labelled>
  )
}

/** Internal: the open list of a select. A long one has a search, which `name` names. */
export function OptionList({ options, name }: { options: readonly Option<string>[]; name: string }) {
  if (isLong(options)) return <SearchedList options={options} name={name} />
  return (
    <BaseSelect.Portal>
      <BaseSelect.Positioner sideOffset={4} align="start" alignItemWithTrigger={false}>
        <BaseSelect.Popup className="croft-popup croft-list">
          {options.map((o) => (
            <BaseSelect.Item key={o.value} value={o.value} className="croft-item">
              <BaseSelect.ItemText>{o.label}</BaseSelect.ItemText>
              <BaseSelect.ItemIndicator className="croft-item-mark"><Check size={16} aria-hidden /></BaseSelect.ItemIndicator>
            </BaseSelect.Item>
          ))}
        </BaseSelect.Popup>
      </BaseSelect.Positioner>
    </BaseSelect.Portal>
  )
}
/** Internal: the closed field of a list, for the fields that have one. It says "Choose" while nothing is chosen. */
export function SelectBox<V extends string>({ label, name, value, onChange, options }: { label?: string; name: string; value: V | undefined; onChange: (value: V) => void; options: readonly Option<V>[] }) {
  const t = useTexts()
  const chosen = options.find((o) => o.value === value)?.label ?? ''
  const shown = <BaseSelect.Value placeholder={t.choose} />
  return (
    <ListRoot options={options} value={value ?? null} onValueChange={(v) => v !== null && onChange(v as V)}>
      <BaseSelect.Trigger className="croft-input" aria-label={label}>
        {isLongText(chosen) ? <Cut text={chosen}>{shown}</Cut> : shown}<ChevronDown size={16} aria-hidden />
      </BaseSelect.Trigger>
      <OptionList options={options} name={name} />
    </ListRoot>
  )
}
/** A select on its own: a field in a Row, a filter in the tools of a Workbench or a map. In a form, use SelectField.
 *  @beta */
export function Select<V extends string>(props: { label: string; value: V; onChange: (value: V) => void; options: readonly Option<V>[] }) {
  return <Labelled label={props.label}><SelectBox {...props} name={props.label} /></Labelled>
}

export type FieldProps = { label: string; hint?: string; error?: string
  /** The field may stay empty, and says so. A field without it is one that the person has to fill in. */
  optional?: boolean }
/** Internal: the mark of a field that may stay empty, after its name. Required fields have none. */
export function OptionalMark({ optional }: { optional?: boolean }) {
  const t = useTexts()
  return optional ? <span className="croft-optional"> ({t.optional})</span> : null
}
/** Internal: the name above a field, and the hint or the error below. A `unit` is seen in the field itself, and a
 *  screen reader has it in the name. */
export function FieldFrame({ label, unit, hint, error, optional, frameRef, children }: FieldProps & { unit?: string; frameRef?: Ref<HTMLDivElement>; children: ReactNode }) {
  return (
    <Field.Root ref={frameRef} className="croft-field" invalid={!!error}>
      <Field.Label className="croft-label">{label}{unit && <span className="croft-only">({unit})</span>}<OptionalMark optional={optional} /></Field.Label>
      {children}
      {error ? <Field.Error className="croft-error" match>{error}</Field.Error> : hint && <Field.Description className="croft-hint">{hint}</Field.Description>}
    </Field.Root>
  )
}
/** @beta */
export function TextField({ value, onChange, type = 'text', long, placeholder, autoComplete, ...frame }: FieldProps & {
  value: string; onChange: (value: string) => void; placeholder?: string
  /** What the browser may fill in, such as `email` or `name` (WCAG 1.3.5). Give it to each field about the person. */
  autoComplete?: string
} & (
  | { type?: 'text' | 'password' | 'email' | 'url' | 'number'; long?: never }
  /** Several lines, for a description. The field grows with the text. */
  | { long: true; type?: never }
)) {
  const { ref, shown } = useChecked(value, frame.error)
  return (
    <FieldFrame {...frame} frameRef={ref} error={shown}>
      <Field.Control className="croft-input" {...(long ? { render: <textarea rows={4} /> } : { type })} value={value} placeholder={placeholder} autoComplete={autoComplete} onValueChange={(v) => onChange(v)} />
    </FieldFrame>
  )
}
/** Internal: the field of a one-time code. One real field under six drawn boxes, so that paste, password managers and
 *  the code from a message work, and a screen reader meets one field with a name. */
export function CodeField({ label, lead, error, value, onChange }: { label: string; lead: string; error?: string; value: string; onChange: (value: string) => void }) {
  // Where the next digit goes, or what it replaces: the boxes draw what the field itself does not show.
  const [[from, to], setMarked] = useState([0, 0])
  const boxes = useRef<HTMLDivElement>(null)
  // Not `onSelect`: React does not report a selection that the code made, such as after a refused code.
  useEffect(() => {
    const field = boxes.current!.querySelector('input')!
    const mark = () => setMarked([field.selectionStart ?? 0, field.selectionEnd ?? 0])
    field.addEventListener('select', mark)
    document.addEventListener('selectionchange', mark)
    return () => { field.removeEventListener('select', mark); document.removeEventListener('selectionchange', mark) }
  }, [])
  const digits = (text: string) => text.replace(/\D/g, '').slice(0, 6)
  const caret = Math.min(from, value.length, 5)
  return (
    <Field.Root className="croft-field" invalid={!!error}>
      <Field.Label className="croft-only">{label}</Field.Label>
      <Field.Description className="croft-lead">{lead}</Field.Description>
      <div className="croft-otp" ref={boxes}>
        <Field.Control
          inputMode="numeric" autoComplete="one-time-code" value={value} onValueChange={(text) => onChange(digits(text))}
          // A whole code takes the place of what was typed, wherever the caret stands.
          onPaste={(e) => { const pasted = digits(e.clipboardData.getData('text')); if (pasted.length === 6) { e.preventDefault(); onChange(pasted) } }}
        />
        {Array.from({ length: 6 }, (_, i) => <span key={i} aria-hidden="true" data-at={(from === to ? i === caret : i >= from && i < to) || undefined}>{value[i]}</span>)}
      </div>
      {error && <Field.Error className="croft-error" role="alert" match>{error}</Field.Error>}
    </Field.Root>
  )
}
/** It always has a value, so it cannot be optional: give a choice such as "None" for that. @beta */
export function SelectField<V extends string>({ value, onChange, options, ...frame }: Omit<FieldProps, 'optional'> & { value: V; onChange: (value: V) => void; options: readonly Option<V>[] }) {
  const { ref, shown } = useChecked(value, frame.error)
  return <FieldFrame {...frame} frameRef={ref} error={shown}><SelectBox name={frame.label} value={value} onChange={onChange} options={options} /></FieldFrame>
}
/** `note` explains and takes a line of its own. `value` is a short fact about the choice, at the end of the same line.
 *  @beta */
export function Checkbox({ label, note, value, checked, onChange }: { label: string; note?: string; value?: string; checked: boolean; onChange: (on: boolean) => void }) {
  return (
    <label className="croft-check">
      <BaseCheckbox.Root className="croft-box" checked={checked} onCheckedChange={(on) => onChange(on)}>
        <BaseCheckbox.Indicator><Check size={16} strokeWidth={3} aria-hidden /></BaseCheckbox.Indicator>
      </BaseCheckbox.Root>
      <span>{label}</span>{value && <span className="croft-check-value">{value}</span>}{note && <small>{note}</small>}
    </label>
  )
}

/** Several answers to one question in a form, such as days or rooms. A long list of them is one field with a search,
 *  and the chosen ones below it. For one yes or no, use Checkbox. @beta */
export function CheckboxField<V extends string>({ label, hint, error: given, optional, values, onChange, options }: FieldProps & {
  values: readonly V[]; onChange: (values: readonly V[]) => void; options: readonly Option<V>[]
}) {
  const id = useId()
  const { ref, shown: error } = useChecked(values.join(' '), given)
  const note = error ?? hint
  if (isLong(options)) return <FieldFrame frameRef={ref} label={label} optional={optional} hint={hint} error={error}><ManyBox name={label} values={values} onChange={onChange} options={options} /></FieldFrame>
  return (
    <Fieldset.Root ref={ref} className="croft-field croft-choices" data-refused={!!error || undefined} aria-describedby={note && id}>
      <Fieldset.Legend className="croft-label">{label}<OptionalMark optional={optional} /></Fieldset.Legend>
      <div>
        {options.map((o) => <Checkbox key={o.value} label={o.label} checked={values.includes(o.value)}
          // In the order of the options, not of the presses.
          onChange={(on) => onChange(options.map((x) => x.value).filter((v) => (v === o.value ? on : values.includes(v))))} />)}
      </div>
      {note && <div id={id} className={error ? 'croft-error' : 'croft-hint'}>{note}</div>}
    </Fieldset.Root>
  )
}
