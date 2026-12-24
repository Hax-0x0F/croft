import { Select as BaseSelect } from '@base-ui/react/select'
import { ChevronDown, X } from 'lucide-react'
import { useMemo, useRef, useState } from 'react'
import { useParam } from './address'
import { isLong, ListRoot, ManyBox } from './longlist'
import { Labelled, OptionList, type Option } from './controls'
import { DateFilterField, type DateFilter } from './dates'
import { useTexts } from './texts'

/** A filter of a Workbench that takes several values. Make it with `useFilter`. */
export type Filter<V extends string = string> = {
  label: string; all: string; options: readonly Option<V>[]; values: readonly V[]
  onChange(values: readonly V[]): void
  /** Does a row with this value stay in the list? Nothing chosen lets everything through. */
  has(value: V): boolean
}
/** Holds the values of one filter. `all` is what the field says while nothing is chosen, such as "Every state".
 *  `initial` is what is chosen at first. With `address`, the choice is kept there under that name. Values that are not
 *  among the options are left out. @beta */
export function useFilter<V extends string>({ label, all, options, initial = [], address }: {
  label: string; all: string; options: readonly Option<V>[]; initial?: readonly string[]
  /** A short name in the address, such as "who". */
  address?: string
}): Filter<V> {
  const among = (chosen: readonly string[]) => options.map((o) => o.value).filter((v) => chosen.includes(v))
  const first = among(initial)
  const [own, setOwn] = useState<readonly V[]>(first)
  const [held, hold] = useParam(address)
  // The same array while neither the address nor the options change, so that an app can keep what it filtered.
  const key = JSON.stringify([held ?? null, options.map((o) => o.value), initial])
  // oxlint-disable-next-line react/exhaustive-deps -- `key` stands for everything that `among` reads
  const said = useMemo(() => among(held ?? initial), [key])
  const values = address ? said : own
  // "Nothing" is written only when the first view has something chosen, or it could not be told from that view.
  const onChange = !address ? setOwn : (next: readonly V[]) =>
    hold(next.length === first.length && first.every((v) => next.includes(v)) ? undefined : next.length ? next : [''])
  return { label, all, options, values, onChange, has: (value) => values.length === 0 || values.includes(value) }
}

export type AnyFilter = Filter | DateFilter
/** Internal: how many choices hide something now. */
export const inUse = (filters: readonly AnyFilter[]) => filters.reduce((n, f) => n + ('range' in f ? Number(!!f.range) : f.values.length), 0)
/** Internal: takes back every choice. */
export const clearAll = (filters: readonly AnyFilter[]) => { for (const f of filters) { if ('range' in f) f.onChange(undefined); else if (f.values.length) f.onChange([]) } }

/** Internal: the same filters in the sheet on a phone. A field there has its name above it, so it says what is chosen. */
export function SheetFilters({ filters }: { filters: readonly AnyFilter[] }) {
  return filters.map((f) => ('range' in f ? <DateFilterField key={f.label} filter={f} /> : (
    <Labelled key={f.label} label={f.label}>
      {/* There are no pills on a phone, so a long list shows here what is chosen, one by one. */}
      {isLong(f.options) ? <ManyBox name={f.label} label={f.label} none={f.all} options={f.options} values={f.values} onChange={f.onChange} /> : (
        <ListRoot multiple options={f.options} value={[...f.values]} onValueChange={(v) => f.onChange(v)}>
          <BaseSelect.Trigger className="croft-input" aria-label={f.label}>
            <span>{f.options.filter((o) => f.values.includes(o.value)).map((o) => o.label).join(', ') || f.all}</span><ChevronDown size={16} aria-hidden />
          </BaseSelect.Trigger>
          <OptionList options={f.options} name={f.label} />
        </ListRoot>
      )}
    </Labelled>
  )))
}

/** The field of one filter. It names the filter; the pills say what is chosen. */
function FilterField({ filter: { label, all, options, values, onChange } }: { filter: Filter }) {
  const some = values.length > 0
  return (
    <ListRoot multiple options={options} value={[...values]} onValueChange={(v) => onChange(v)}>
      <BaseSelect.Trigger className="croft-input" aria-label={label} data-on={some || undefined}>
        {/* Both texts keep their room, so the open list does not move at the first choice. */}
        <span className="croft-either">
          <span data-off={some || undefined}>{all}</span>
          <span data-off={!some || undefined}>{label}<span className="croft-only">: {options.filter((o) => values.includes(o.value)).map((o) => o.label).join(', ')}</span></span>
        </span>
        <ChevronDown size={16} aria-hidden />
      </BaseSelect.Trigger>
      <OptionList options={options} name={label} />
    </ListRoot>
  )
}

/** Internal: the fields, then a pill for each chosen value. The pills wrap when the row is full. */
export function Filters({ filters }: { filters: readonly AnyFilter[] }) {
  const t = useTexts()
  const fields = useRef<HTMLDivElement>(null)
  const box = useRef<HTMLDivElement>(null)
  const pills = filters.flatMap((f) => ('range' in f ? [] : f.options.filter((o) => f.values.includes(o.value)).map((o) => ({ f, o }))))
  // A pressed button that is gone hands the focus to the pill beside it, or to the first field.
  const settle = (at: number) => requestAnimationFrame(() => {
    const left = box.current?.querySelectorAll<HTMLElement>('.croft-pill')
    const next = left?.length ? left[Math.min(at, left.length - 1)] : fields.current?.querySelector<HTMLElement>('button')
    next?.focus()
  })
  return (
    <>
      <div className="croft-filters" ref={fields}>{filters.map((f) => ('range' in f ? <DateFilterField key={f.label} filter={f} /> : <FilterField key={f.label} filter={f} />))}</div>
      {inUse(filters) > 0 && (
        <div className="croft-filters" ref={box} role="group" aria-label={t.filters}>
          {pills.map(({ f, o }, i) => (
            <button key={`${f.label}:${o.value}`} type="button" tabIndex={0} className="croft-pill" aria-label={`${t.removeFilter} ${f.label}: ${o.label}`}
              onClick={() => { f.onChange(f.values.filter((v) => v !== o.value)); settle(i) }}>{o.label}<X size={14} strokeWidth={2.4} aria-hidden /></button>
          ))}
          <button type="button" tabIndex={0} className="croft-clear" onClick={() => { clearAll(filters); settle(0) }}>{t.clear}</button>
        </div>
      )}
    </>
  )
}
