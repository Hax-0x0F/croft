import { Select as BaseSelect } from '@base-ui/react/select'
import { ChevronDown, X } from 'lucide-react'
import { useRef, useState } from 'react'
import { OptionList, type Option } from './controls'
import { useTexts } from './texts'

/** A filter of a Workbench that takes several values. Make it with `useFilter`. */
export type Filter<V extends string = string> = {
  label: string; all: string; options: readonly Option<V>[]; values: readonly V[]
  onChange(values: readonly V[]): void
  /** Does a row with this value stay in the list? Nothing chosen lets everything through. */
  has(value: V): boolean
}
/** Holds the values of one filter. `all` is what the field says while nothing is chosen, such as "Every state".
 *  `initial` can come from the address; values that are not among the options are left out. */
export function useFilter<V extends string>({ label, all, options, initial = [] }: {
  label: string; all: string; options: readonly Option<V>[]; initial?: readonly string[]
}): Filter<V> {
  const [values, onChange] = useState<readonly V[]>(() => options.map((o) => o.value).filter((v) => initial.includes(v)))
  return { label, all, options, values, onChange, has: (value) => values.length === 0 || values.includes(value) }
}

/** The field of one filter. It names the filter; the pills say what is chosen. */
function FilterField({ filter: { label, all, options, values, onChange } }: { filter: Filter }) {
  const some = values.length > 0
  return (
    <BaseSelect.Root multiple items={options} value={[...values]} onValueChange={(v) => onChange(v)}>
      <BaseSelect.Trigger className="croft-input" aria-label={label} data-on={some || undefined}>
        {/* Both texts keep their room, so the open list does not move at the first choice. */}
        <span className="croft-either">
          <span data-off={some || undefined}>{all}</span>
          <span data-off={!some || undefined}>{label}<span className="croft-only">: {options.filter((o) => values.includes(o.value)).map((o) => o.label).join(', ')}</span></span>
        </span>
        <ChevronDown size={16} aria-hidden />
      </BaseSelect.Trigger>
      <OptionList options={options} />
    </BaseSelect.Root>
  )
}

/** Internal: the fields, then a pill for each chosen value. The pills wrap when the row is full. */
export function Filters({ filters }: { filters: readonly Filter[] }) {
  const t = useTexts()
  const fields = useRef<HTMLDivElement>(null)
  const box = useRef<HTMLDivElement>(null)
  const pills = filters.flatMap((f) => f.options.filter((o) => f.values.includes(o.value)).map((o) => ({ f, o })))
  // A pressed button that is gone hands the focus to the pill beside it, or to the first field.
  const settle = (at: number) => requestAnimationFrame(() => {
    const left = box.current?.querySelectorAll<HTMLElement>('.croft-pill')
    const next = left?.length ? left[Math.min(at, left.length - 1)] : fields.current?.querySelector<HTMLElement>('button')
    next?.focus()
  })
  return (
    <>
      <div className="croft-filters" ref={fields}>{filters.map((f) => <FilterField key={f.label} filter={f} />)}</div>
      {pills.length > 0 && (
        <div className="croft-filters" ref={box} role="group" aria-label={t.filters}>
          {pills.map(({ f, o }, i) => (
            <button key={`${f.label}:${o.value}`} type="button" className="croft-pill" aria-label={`${t.removeFilter} ${f.label}: ${o.label}`}
              onClick={() => { f.onChange(f.values.filter((v) => v !== o.value)); settle(i) }}>{o.label}<X size={14} strokeWidth={2.4} aria-hidden /></button>
          ))}
          <button type="button" className="croft-clear" onClick={() => { for (const f of filters) if (f.values.length) f.onChange([]); settle(0) }}>{t.clear}</button>
        </div>
      )}
    </>
  )
}
