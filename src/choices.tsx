import { Field } from '@base-ui/react/field'
import { Radio } from '@base-ui/react/radio'
import { RadioGroup } from '@base-ui/react/radio-group'
import { useId } from 'react'
import { useChecked } from './checked'
import { FieldFrame, OptionalMark, SelectBox, type FieldProps } from './controls'
import { fitsRow } from './fits'

export type Choice<V extends string> = { value: V; label: string; note: string }

/** Internal: round marks, one under another, each with its name. */
export function RadioList<V extends string>({ labelledBy, value, onChange, options }: {
  labelledBy: string; value: V | undefined; onChange: (value: V) => void; options: readonly { value: V; label: string }[]
}) {
  const id = useId()
  return (
    <RadioGroup className="croft-radios" aria-labelledby={labelledBy} value={value ?? null} onValueChange={(v) => onChange(v as V)}>
      {options.map((o) => (
        <label key={o.value} className="croft-radio">
          <Radio.Root value={o.value} className="croft-circle" aria-labelledby={`${id}${o.value}`} />
          <span id={`${id}${o.value}`}>{o.label}</span>
        </label>
      ))}
    </RadioGroup>
  )
}

type Few<T> = readonly [T, T] | readonly [T, T, T] | readonly [T, T, T, T] | readonly [T, T, T, T, T]
/** One of a few, each with a sentence that helps to choose, shown for the chosen one. The names stand as joined fields,
 *  and as a list when they do not fit in one row (`fitsRow`). For names without sentences use SelectField. @beta */
export function ChoiceField<V extends string>({ label, hint, error: given, optional, value, onChange, options }: FieldProps & {
  /** `undefined` while nothing is chosen. */
  value: V | undefined; onChange: (value: V) => void; options: Few<Choice<V>>
}) {
  const id = useId()
  const { ref, shown: error } = useChecked(value, given)
  const chosen = options.find((o) => o.value === value)
  if (!fitsRow(options.map((o) => o.label))) {
    return (
      <FieldFrame frameRef={ref} label={label} optional={optional} error={error}>
        <SelectBox name={label} value={value} onChange={onChange} options={options} />
        {chosen && <Field.Description className="croft-hint">{chosen.note}</Field.Description>}
        {hint && <Field.Description className="croft-hint">{hint}</Field.Description>}
      </FieldFrame>
    )
  }
  const described = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ') || undefined
  return (
    <div ref={ref} className="croft-field croft-choice" data-refused={!!error || undefined}>
      <span id={id} className="croft-label">{label}<OptionalMark optional={optional} /></span>
      <RadioGroup className="croft-segments" aria-labelledby={id} aria-describedby={described} aria-invalid={!!error || undefined} value={value ?? null} onValueChange={(v) => onChange(v as V)}>
        {/* Each name has its own sentence for a screen reader, so a person hears it while going over them. */}
        {options.map((o, i) => <Radio.Root key={o.value} value={o.value} className="croft-segment" aria-label={o.label} aria-describedby={`${id}-${i}`}>{o.label}</Radio.Root>)}
      </RadioGroup>
      {options.map((o, i) => <span key={o.value} id={`${id}-${i}`} hidden>{o.note}</span>)}
      {chosen && <div className="croft-hint">{chosen.note}</div>}
      {hint && <div id={`${id}-hint`} className="croft-hint">{hint}</div>}
      {error && <div id={`${id}-error`} className="croft-error">{error}</div>}
    </div>
  )
}
