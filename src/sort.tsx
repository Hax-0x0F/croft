import { ArrowDown, ArrowUp, ChevronsUpDown } from 'lucide-react'
import { useContext, useMemo, useState } from 'react'
import { useParam } from './address'
import { Segmented, Select } from './controls'
import { LangContext, useTexts } from './texts'

/** The order of a list. `by` is the header of a column. */
export type Sort = { by: string; down?: boolean }
export type SortValue = string | number | Date
/** A number or a time is put in order by size, and a text by the alphabet of the language. */
export const isCounted = (value: SortValue | undefined) => typeof value === 'number' || value instanceof Date
type Sortable<T> = { header: string; sort?: (row: T) => SortValue }

/** How a column is named in the address: its header, in small letters. */
const slug = (header: string) => header.toLowerCase().replaceAll(' ', '-')

/** Puts rows in the order a person chose. Spread the result into the grid or the table, and use its `rows` wherever the
 *  app needs the order on screen, such as for the next entry. Rows with equal values keep the order they came in, so
 *  pass them in the order that comes second. With `address`, the order is kept there under that name. @beta */
export function useSorted<T, R extends readonly T[] | undefined = readonly T[]>(rows: R & (readonly T[] | undefined), columns: readonly Sortable<T>[], initial: Sort, { address }: { address?: string } = {}) {
  const lang = useContext(LangContext)
  const [own, setOwn] = useState(initial)
  const [held, hold] = useParam(address)
  const said = held?.[0]
  // A column that the list does not have, or cannot sort by, is left out.
  const named = said === undefined ? undefined : columns.find((c) => c.sort && slug(c.header) === said.replace(/^-/, ''))
  const sort = !address ? own : named ? { by: named.header, down: said!.startsWith('-') } : initial
  const onSort = !address ? setOwn : (next: Sort) => hold(next.by === initial.by && !next.down === !initial.down ? undefined : [`${next.down ? '-' : ''}${slug(next.by)}`])
  const value = columns.find((c) => c.header === sort.by)?.sort
  // Thousands of rows: each value is read once, and the order is kept until the rows or the column change.
  const sorted = useMemo(() => {
    if (!value || !rows) return undefined
    const { compare } = new Intl.Collator(lang, { numeric: true })
    const turn = sort.down ? -1 : 1
    return rows.map((row) => { const v = value(row); return [v instanceof Date ? v.getTime() : v, row] as const })
      .sort(([x], [y]) => (typeof x === 'number' && typeof y === 'number' ? x - y : compare(String(x), String(y))) * turn)
      .map(([, row]) => row)
  }, [rows, value, sort.down, lang])
  return { rows: (sorted ?? rows) as R, sort, onSort }
}

/** Internal: a header that sorts. The first press starts with the largest number or with A, the next one turns it. */
export function SortButton<T>({ column, rows, sort, onSort }: { column: Sortable<T>; rows: readonly T[] | undefined; sort: Sort; onSort: (next: Sort) => void }) {
  const t = useTexts()
  const current = sort.by === column.header
  const down = current ? !sort.down : !!rows?.length && isCounted(column.sort?.(rows[0]))
  const Arrow = !current ? ChevronsUpDown : sort.down ? ArrowDown : ArrowUp
  return (
    <button type="button" title={down ? t.sortDown : t.sortUp} disabled={!rows} onClick={() => onSort({ by: column.header, down })}>
      <span>{column.header}</span><Arrow size={14} strokeWidth={current ? 2.4 : 2} aria-hidden />
    </button>
  )
}

/** Internal: the same order for a phone, whose list has no headers to press. It stands in the sheet of filters. */
export function SortFields<T>({ columns, rows, sort, onSort }: { columns: readonly Sortable<T>[]; rows: readonly T[] | undefined; sort: Sort; onSort: (next: Sort) => void }) {
  const t = useTexts()
  const by = columns.filter((c) => c.sort)
  const first = (header: string) => !!rows?.length && isCounted(by.find((c) => c.header === header)?.sort?.(rows[0]))
  return (
    <>
      <Select label={t.order} value={sort.by} onChange={(header) => onSort({ by: header, down: first(header) })} options={by.map((c) => ({ value: c.header, label: c.header }))} />
      <Segmented label={t.direction} value={sort.down ? 'down' : 'up'} onChange={(way) => onSort({ by: sort.by, down: way === 'down' })} options={[{ value: 'up', label: t.ascending }, { value: 'down', label: t.descending }]} />
    </>
  )
}
