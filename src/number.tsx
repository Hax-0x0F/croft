import { Field } from '@base-ui/react/field'
import { useContext, useState } from 'react'
import { useChecked } from './checked'
import { FieldFrame, type FieldProps } from './controls'
import { readNumber } from './digits'
import { LangContext, useTexts } from './texts'

/** A number with its unit. It gives `undefined` while the field is empty, is not a number or is past a limit. */
export function NumberField({ label, hint, error, optional, value, onChange, unit, min, max, whole }: FieldProps & {
  value: number | undefined; onChange: (value: number | undefined) => void
  /** What the number counts, such as "dni", "GB" or "%". */
  unit: string
  /** The limits, which the field says before the person types, except a least value of 0 alone. */
  min?: number; max?: number
  /** Only whole numbers. */
  whole?: boolean
}) {
  const t = useTexts()
  const lang = useContext(LangContext)
  // In English a comma between thousands would be read back as the mark of the decimals.
  const write = (n: number) => new Intl.NumberFormat(lang, { maximumFractionDigits: 10, ...(lang === 'en' && { useGrouping: false }) }).format(n)
  const [least, most] = [min === undefined ? undefined : write(min), max === undefined ? undefined : write(max)]
  // What was typed, and the value at that moment. A value set elsewhere since then replaces it.
  const [typed, setTyped] = useState<{ text: string; was?: number }>()
  const [left, setLeft] = useState(false)
  const read = (text: string): { value?: number; problem?: string } => {
    if (!text.trim()) return {}
    const n = readNumber(text, lang)
    if (n === undefined) return { problem: whole ? t.notWhole : t.badNumber }
    if (whole && !Number.isInteger(n)) return { problem: t.notWhole }
    if ((min !== undefined && n < min) || (max !== undefined && n > max)) return { problem: t.outside(least, most) }
    return { value: n }
  }
  const mine = !!typed && typed.was === value
  const text = mine ? typed.text : value === undefined ? '' : write(value)
  const { value: said = text, problem } = read(text)
  const { ref, shown } = useChecked(said, error, { problem, left, typed: mine, drop: () => { setTyped(undefined); setLeft(false) } })
  const type = (next: string) => {
    const n = read(next).value
    setTyped({ text: next, was: n })
    setLeft(false)
    if (n !== value) onChange(n)
  }
  // A least value of 0 alone tells the person nothing. It still holds.
  const limits = max === undefined && (min === undefined || min === 0) ? undefined : t.limits(least, most)
  return (
    <FieldFrame frameRef={ref} label={label} optional={optional} unit={unit} hint={[limits, hint].filter(Boolean).join(' ') || undefined} error={shown}>
      <label className="croft-number" data-unreadable={problem ? '' : undefined}>
        {/* A keypad of digits has no minus, so a number that can be below zero gets the whole keyboard. */}
        <Field.Control inputMode={min !== undefined && min < 0 ? 'text' : whole ? 'numeric' : 'decimal'} autoComplete="off" value={text} onValueChange={type}
          onBlur={() => { setLeft(true); if (!problem) setTyped(undefined) }} />
        <span aria-hidden="true">{unit}</span>
      </label>
    </FieldFrame>
  )
}
