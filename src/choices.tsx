import { Radio } from '@base-ui/react/radio'
import { RadioGroup } from '@base-ui/react/radio-group'
import { useId } from 'react'

export type Choice<V extends string> = { value: V; label: string; note: string }

/** Internal: round marks, one under another, each with its name and what explains it. */
export function RadioList<V extends string>({ labelledBy, value, onChange, options }: {
  labelledBy: string; value: V | undefined; onChange: (value: V) => void; options: readonly (Omit<Choice<V>, 'note'> & { note?: string })[]
}) {
  const id = useId()
  return (
    <RadioGroup className="croft-radios" aria-labelledby={labelledBy} value={value ?? null} onValueChange={(v) => onChange(v as V)}>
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
