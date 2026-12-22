import { ArrowDown, ArrowUp, ChevronsUpDown } from 'lucide-react'
import { useContext, useState } from 'react'
import { LangContext, useTexts } from './texts'

/** The order of a list. `by` is the header of a column. */
export type Sort = { by: string; down?: boolean }
export type SortValue = string | number
type Sortable<T> = { header: string; sort?: (row: T) => SortValue }

/** Puts rows in the order a person chose. Spread the result into the grid, and use its `rows` wherever the app needs
 *  the order on screen, such as for the next entry. Rows with equal values keep the order they came in, so pass them
 *  in the order that comes second. */
export function useSorted<T, R extends readonly T[] | undefined = readonly T[]>(rows: R & (readonly T[] | undefined), columns: readonly Sortable<T>[], initial: Sort) {
  const lang = useContext(LangContext)
  const [sort, onSort] = useState(initial)
  const value = columns.find((c) => c.header === sort.by)?.sort
  const { compare } = new Intl.Collator(lang, { numeric: true })
  const sorted = value && rows?.toSorted((a, b) => {
    const [x, y] = [value(a), value(b)]
    return (typeof x === 'number' && typeof y === 'number' ? x - y : compare(String(x), String(y))) * (sort.down ? -1 : 1)
  })
  return { rows: (sorted ?? rows) as R, sort, onSort }
}

/** Internal: a header that sorts. The first press starts with the largest number or with A, the next one turns it. */
export function SortButton<T>({ column, rows, sort, onSort }: { column: Sortable<T>; rows: readonly T[] | undefined; sort: Sort; onSort: (next: Sort) => void }) {
  const t = useTexts()
  const current = sort.by === column.header
  const down = current ? !sort.down : !!rows?.length && typeof column.sort?.(rows[0]) === 'number'
  const Arrow = !current ? ChevronsUpDown : sort.down ? ArrowDown : ArrowUp
  return (
    <button type="button" title={down ? t.sortDown : t.sortUp} disabled={!rows} onClick={() => onSort({ by: column.header, down })}>
      {column.header}<Arrow size={14} strokeWidth={current ? 2.4 : 2} aria-hidden />
    </button>
  )
}
