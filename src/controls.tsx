import { Checkbox as BaseCheckbox } from '@base-ui/react/checkbox'
import { Field } from '@base-ui/react/field'
import { Fieldset } from '@base-ui/react/fieldset'
import { Radio } from '@base-ui/react/radio'
import { RadioGroup } from '@base-ui/react/radio-group'
import { Select as BaseSelect } from '@base-ui/react/select'
import { Switch as BaseSwitch } from '@base-ui/react/switch'
import { Check, ChevronDown } from 'lucide-react'
import { useId, useRef, type ReactNode } from 'react'
import { ActionButton } from './button'
import { useTexts } from './texts'

export type Option<V extends string> = { value: V; label: string }

/** Takes effect at once. In a form that is saved, use Checkbox. */
export function Switch({ label, checked, onChange, disabled }: { label: string; checked: boolean; onChange: (on: boolean) => void; disabled?: boolean }) {
  return (
    <BaseSwitch.Root className="croft-switch" aria-label={label} checked={checked} onCheckedChange={(on) => onChange(on)} disabled={disabled}>
      <BaseSwitch.Thumb className="croft-thumb" />
    </BaseSwitch.Root>
  )
}

/** Two to four short options, all visible. For more, use Select. */
export function Segmented<V extends string>({ label, value, onChange, options }: {
  label: string; value: V; onChange: (value: V) => void
  options: readonly [Option<V>, Option<V>] | readonly [Option<V>, Option<V>, Option<V>] | readonly [Option<V>, Option<V>, Option<V>, Option<V>]
}) {
  return (
    <RadioGroup className="croft-segments" aria-label={label} value={value} onValueChange={(v) => onChange(v as V)}>
      {options.map((o) => <Radio.Root key={o.value} value={o.value} className="croft-segment" aria-label={o.label}>{o.label}</Radio.Root>)}
    </RadioGroup>
  )
}

/** Internal: the open list of a select. */
export function OptionList({ options }: { options: readonly Option<string>[] }) {
  return (
    <BaseSelect.Portal>
      <BaseSelect.Positioner sideOffset={4} alignItemWithTrigger={false}>
        <BaseSelect.Popup className="croft-popup">
          {options.map((o) => (
            <BaseSelect.Item key={o.value} value={o.value} className="croft-item">
              <BaseSelect.ItemText>{o.label}</BaseSelect.ItemText>
              <BaseSelect.ItemIndicator><Check size={16} aria-hidden /></BaseSelect.ItemIndicator>
            </BaseSelect.Item>
          ))}
        </BaseSelect.Popup>
      </BaseSelect.Positioner>
    </BaseSelect.Portal>
  )
}
function SelectBox<V extends string>({ label, value, onChange, options }: { label?: string; value: V; onChange: (value: V) => void; options: readonly Option<V>[] }) {
  return (
    <BaseSelect.Root items={options} value={value} onValueChange={(v) => v !== null && onChange(v as V)}>
      <BaseSelect.Trigger className="croft-input" aria-label={label}>
        <BaseSelect.Value /><ChevronDown size={16} aria-hidden />
      </BaseSelect.Trigger>
      <OptionList options={options} />
    </BaseSelect.Root>
  )
}
/** A select on its own: a field in a Row, a filter in the tools of a Workbench or a map. In a form, use SelectField. */
export function Select<V extends string>(props: { label: string; value: V; onChange: (value: V) => void; options: readonly Option<V>[] }) {
  return <SelectBox {...props} />
}

type FieldProps = { label: string; hint?: string; error?: string }
function FieldFrame({ label, hint, error, children }: FieldProps & { children: ReactNode }) {
  return (
    <Field.Root className="croft-field" invalid={!!error}>
      <Field.Label className="croft-label">{label}</Field.Label>
      {children}
      {error ? <Field.Error className="croft-error" match>{error}</Field.Error> : hint && <Field.Description className="croft-hint">{hint}</Field.Description>}
    </Field.Root>
  )
}
export function TextField({ value, onChange, type = 'text', long, placeholder, ...frame }: FieldProps & {
  value: string; onChange: (value: string) => void; placeholder?: string
} & (
  | { type?: 'text' | 'password' | 'email' | 'url' | 'number'; long?: never }
  /** Several lines, for a description. The field grows with the text. */
  | { long: true; type?: never }
)) {
  return (
    <FieldFrame {...frame}>
      <Field.Control className="croft-input" {...(long ? { render: <textarea rows={4} /> } : { type })} value={value} placeholder={placeholder} onValueChange={(v) => onChange(v)} />
    </FieldFrame>
  )
}
export function SelectField<V extends string>({ value, onChange, options, ...frame }: FieldProps & { value: V; onChange: (value: V) => void; options: readonly Option<V>[] }) {
  return <FieldFrame {...frame}><SelectBox value={value} onChange={onChange} options={options} /></FieldFrame>
}
/** `note` explains and takes a line of its own. `value` is a short fact about the choice, at the end of the same line. */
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

/** Several answers to one question in a form, such as days or rooms. For one yes or no, use Checkbox. */
export function CheckboxField<V extends string>({ label, hint, error, values, onChange, options }: FieldProps & {
  values: readonly V[]; onChange: (values: readonly V[]) => void; options: readonly Option<V>[]
}) {
  const id = useId()
  const note = error ?? hint
  return (
    <Fieldset.Root className="croft-field croft-choices" data-refused={!!error || undefined} aria-describedby={note && id}>
      <Fieldset.Legend className="croft-label">{label}</Fieldset.Legend>
      <div>
        {options.map((o) => <Checkbox key={o.value} label={o.label} checked={values.includes(o.value)}
          // In the order of the options, not of the presses.
          onChange={(on) => onChange(options.map((x) => x.value).filter((v) => (v === o.value ? on : values.includes(v))))} />)}
      </div>
      {note && <div id={id} className={error ? 'croft-error' : 'croft-hint'}>{note}</div>}
    </Fieldset.Root>
  )
}

/** A form with one submit. The page around it has no `action`. */
export function Form({ submit, cancelHref, cancelLabel, onSubmit, children }: {
  submit: string; cancelHref: string; cancelLabel?: string; onSubmit: () => void; children: ReactNode
}) {
  const t = useTexts()
  const form = useRef<HTMLFormElement>(null)
  // After a refused submit the focus goes to the first field with an error (WCAG 3.3.1).
  const submitted = () => { onSubmit(); requestAnimationFrame(() => form.current?.querySelector<HTMLElement>('[aria-invalid="true"], [data-refused] [role="checkbox"]')?.focus()) }
  return (
    <form ref={form} className="croft-form" noValidate onSubmit={(e) => { e.preventDefault(); submitted() }}>
      {children}
      <div className="croft-actions">
        <button type="submit" className="croft-button" data-kind="primary">{submit}</button>
        <ActionButton action={{ label: cancelLabel ?? t.cancel, href: cancelHref }} />
      </div>
    </form>
  )
}
