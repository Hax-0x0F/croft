import { Select as BaseSelect } from '@base-ui/react/select'
import { Check, ChevronDown, Search, X } from 'lucide-react'
import { createContext, useContext, useRef, useState, useSyncExternalStore, type ComponentProps, type CSSProperties, type ReactNode, type RefObject } from 'react'
import type { Option } from './controls'
import { numberText } from './format'
import { useMedia } from './screen'
import { matches } from './search'
import { LangContext, useTexts } from './texts'

/** A list of more options than this has a search. The number in the HIG. The app has no say. */
const SHORT = 15
/** Internal: whether the list of these options has a search. */
export const isLong = (options: readonly unknown[]) => options.length > SHORT

/** A phone, on its side too: the keyboard takes so much of the window that a list beside its field has no room. */
const COVERED = '(width < 720px), (pointer: coarse) and (height < 600px)'

const Searching = createContext({ query: '', open: false, close: () => {} })

/** Internal: the root of every choice from a list. A long list gets a search. */
export function ListRoot<V extends string, Several extends boolean = false>({ options, children, ...root }: {
  options: readonly Option<V>[]; children: ReactNode
} & Pick<ComponentProps<typeof BaseSelect.Root<V, Several>>, 'multiple' | 'value' | 'onValueChange'>) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const select = <BaseSelect.Root {...root} items={options} open={open} onOpenChange={setOpen}>{children}</BaseSelect.Root>
  if (!isLong(options)) return select
  return (
    <Searching.Provider value={{ query, open, close: () => setOpen(false) }}>
      <BaseSelect.FilterProvider value={query} onValueChange={setQuery} filter={matches} autoHighlight>{select}</BaseSelect.FilterProvider>
    </Searching.Provider>
  )
}

const watch = (changed: () => void) => {
  const view = visualViewport!
  view.addEventListener('resize', changed); view.addEventListener('scroll', changed)
  return () => { view.removeEventListener('resize', changed); view.removeEventListener('scroll', changed) }
}
const rest = () => () => {}
/** The part of the window that the keyboard of a phone leaves, as "top height". A closed list stays drawn, unseen, so
 *  only an open one watches the window. */
const useSeen = (on: boolean) => useSyncExternalStore(on ? watch : rest, () => (on ? `${visualViewport!.offsetTop} ${visualViewport!.height}` : ''))

/** Internal: the open list of a long choice, with its search field. `name` says what is chosen. */
export function SearchedList(props: { options: readonly Option<string>[]; name: string }) {
  // The portal draws nothing while the list is closed, so a closed field watches no window.
  return <BaseSelect.Portal><Searched {...props} /></BaseSelect.Portal>
}

/** Beside its field on a desktop. On a phone a sheet at the bottom of what is seen, so that it stands above the keyboard,
 *  which waits until the search is pressed. */
function Searched({ options, name }: { options: readonly Option<string>[]; name: string }) {
  const t = useTexts()
  const lang = useContext(LangContext)
  const { query, open, close } = useContext(Searching)
  const covered = useMedia(COVERED)
  // Also while it closes, so that it does not jump as it fades.
  const [seen, keep] = useState('')
  const now = useSeen(open && covered)
  if (now && now !== seen) keep(now)
  const [top, height] = (now || seen).split(' ')
  const found = query.trim() ? options.filter((o) => matches(o.label, query.trim())).length : 0
  return (
    <>
      {covered && <BaseSelect.Backdrop className="croft-backdrop" />}
      <BaseSelect.Positioner sideOffset={4} align="start" collisionPadding={8} alignItemWithTrigger={false}
        className={covered ? 'croft-covering' : undefined}
        style={covered ? { '--seen-top': `${top}px`, '--seen-height': `${height}px` } as CSSProperties : undefined}>
        {/* The same parts as the sheet of filters and the menu of a phone. */}
        <BaseSelect.Popup className={`croft-popup croft-list croft-pick${covered ? ' croft-sheet' : ''}`} aria-label={name}>
          {/* The sheet hides the name of its field, and a finger has no Escape. */}
          {covered && <header><h2 aria-hidden="true">{name}</h2><button type="button" className="croft-icon" aria-label={t.close} onClick={close}><X size={18} aria-hidden /></button></header>}
          <div className="croft-search">
            <Search aria-hidden />
            <BaseSelect.Input aria-label={`${t.find}: ${name}`} placeholder={t.find} enterKeyHint="done" />
          </div>
          <span className="croft-only" role="status">{found ? `${t.results}: ${numberText(found, lang)}` : ''}</span>
          <BaseSelect.Empty className="croft-pick-none">{t.noMatch}</BaseSelect.Empty>
          <BaseSelect.List className="croft-pick-list" aria-label={name}>
            {options.map((o) => (
              <BaseSelect.Item key={o.value} value={o.value} label={o.label} className="croft-item">
                <BaseSelect.ItemText>{o.label}</BaseSelect.ItemText>
                <BaseSelect.ItemIndicator className="croft-item-mark"><Check size={16} aria-hidden /></BaseSelect.ItemIndicator>
              </BaseSelect.Item>
            ))}
          </BaseSelect.List>
        </BaseSelect.Popup>
      </BaseSelect.Positioner>
    </>
  )
}

/** The chosen values of a long field, each with its own remove button, so that the list stays closed. */
function Chosen<V extends string>({ name, options, values, onChange, field }: {
  name: string; options: readonly Option<V>[]; values: readonly V[]; onChange: (values: readonly V[]) => void
  field: RefObject<HTMLButtonElement | null>
}) {
  const t = useTexts()
  const box = useRef<HTMLDivElement>(null)
  const chosen = options.filter((o) => values.includes(o.value))
  if (!chosen.length) return null
  // A pressed button that is gone hands the focus to the one beside it, or to the field.
  const settle = (at: number) => requestAnimationFrame(() => {
    const left = box.current?.querySelectorAll<HTMLElement>('.croft-pill')
    const next = left?.length ? left[Math.min(at, left.length - 1)] : field.current
    next?.focus()
  })
  // With a `tabIndex` of their own, so that Tab reaches them in Safari too, which passes over plain buttons.
  return (
    <div className="croft-chosen" ref={box} role="group" aria-label={`${t.chosen}: ${name}`}>
      {chosen.map((o, i) => (
        <button key={o.value} type="button" tabIndex={0} className="croft-pill" aria-label={`${t.remove}: ${o.label}`}
          onClick={() => { onChange(values.filter((v) => v !== o.value)); settle(i) }}>{o.label}<X size={14} strokeWidth={2.4} aria-hidden /></button>
      ))}
      <button type="button" tabIndex={0} className="croft-clear" onClick={() => { onChange([]); settle(0) }}>{t.clear}</button>
    </div>
  )
}

/** Internal: several values from a long list: the field says how many, and the values stand below it. */
export function ManyBox<V extends string>({ name, label, none, values, onChange, options }: {
  name: string
  /** For a field without a label of its own, such as one in the sheet of filters. */
  label?: string
  /** What the field says while nothing is chosen. */
  none?: string
  values: readonly V[]; onChange: (values: readonly V[]) => void; options: readonly Option<V>[]
}) {
  const t = useTexts()
  const lang = useContext(LangContext)
  const field = useRef<HTMLButtonElement>(null)
  const count = options.filter((o) => values.includes(o.value)).length
  return (
    <>
      <ListRoot<V, true> options={options} multiple value={[...values]}
        // In the order of the options, not of the presses.
        onValueChange={(next) => onChange(options.map((o) => o.value).filter((v) => next.includes(v)))}>
        <BaseSelect.Trigger ref={field} className="croft-input" aria-label={label}>
          <span data-none={!count || undefined}>{count ? `${t.picked}: ${numberText(count, lang)}` : none ?? t.choose}</span><ChevronDown size={16} aria-hidden />
        </BaseSelect.Trigger>
        <SearchedList options={options} name={name} />
      </ListRoot>
      <Chosen name={name} options={options} values={values} onChange={onChange} field={field} />
    </>
  )
}
