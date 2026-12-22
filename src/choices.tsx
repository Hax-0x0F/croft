import { Radio } from '@base-ui/react/radio'
import { RadioGroup } from '@base-ui/react/radio-group'
import { useId } from 'react'
import { useChecked } from './checked'
import { OptionalMark, type FieldProps } from './controls'

export type Choice<V extends string> = { value: V; label: string; note: string }

/** Internal: round marks, one under another, each with its name and what explains it. */
export function RadioList<V extends string>({ labelledBy, describedBy, invalid, value, onChange, options }: {
  labelledBy: string; describedBy?: string; invalid?: boolean
  value: V | undefined; onChange: (value: V) => void; options: readonly (Omit<Choice<V>, 'note'> & { note?: string })[]
}) {
  const id = useId()
  return (
    <RadioGroup className="croft-radios" aria-labelledby={labelledBy} aria-describedby={describedBy} aria-invalid={invalid || undefined} value={value ?? null} onValueChange={(v) => onChange(v as V)}>
      {options.map((o) => (
        <label key={o.value} className="croft-radio">
          <Radio.Root value={o.value} className="croft-circle" aria-labelledby={`${id}${o.value}`} aria-describedby={o.note ? `${id}${o.value}-note` : undefined} />
          <span id={`${id}${o.value}`}>{o.label}</span>
          {o.note && <small id={`${id}${o.value}-note`}>{o.note}</small>}
        </label>
      ))}
    </RadioGroup>
  )
}

type Few<T> = readonly [T, T] | readonly [T, T, T] | readonly [T, T, T, T] | readonly [T, T, T, T, T]
/** One of a few, each with a short explanation that helps to choose. For short names use SelectField. */
export function RadioField<V extends string>({ label, hint, error: given, optional, value, onChange, options }: FieldProps & {
  /** `undefined` while nothing is chosen. */
  value: V | undefined; onChange: (value: V) => void; options: Few<Choice<V>>
}) {
  const id = useId()
  const { ref, shown: error } = useChecked(value, given)
  const said = error ?? hint
  return (
    <div ref={ref} className="croft-field" data-refused={!!error || undefined}>
      <span id={id} className="croft-label">{label}<OptionalMark optional={optional} /></span>
      <RadioList labelledBy={id} describedBy={said && `${id}-said`} invalid={!!error} value={value} onChange={onChange} options={options} />
      {said && <div id={`${id}-said`} className={error ? 'croft-error' : 'croft-hint'}>{said}</div>}
    </div>
  )
}
