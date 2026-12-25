import { Autocomplete } from '@base-ui/react/autocomplete'
import { Popover } from '@base-ui/react/popover'
import { Search } from 'lucide-react'
import { useContext, useEffect, useRef, useState, type MouseEvent, type ReactElement, type ReactNode, type RefObject } from 'react'
import { numberText } from './format'
import { LangContext, useTexts } from './texts'

/** A thing of the panel that the search finds. `kind` is its heading, in the plural, such as "Devices". `note` says
 *  which one it is, such as its place or its address, and the search looks there too. `href` leads to it. */
export type SearchEntry = { kind: string; name: string; note?: string; href: string }

type Found = { kind: string; total: number; items: SearchEntry[] }
/** How many of one kind show. The heading says how many there are. */
const SHOWN = 4
/** Without capitals and without marks on letters, so that "lodz" finds "Łódź". NFD leaves "ł" whole. */
const plain = (text: string) => text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/ł/g, 'l')

/** Internal: how every search of the library matches. Every word of the query must be somewhere in the text. */
export function matches(text: string, query: string) {
  const whole = plain(text)
  return plain(query).split(/\s+/).every((word) => whole.includes(word))
}

/** The kinds keep the order of the app. A match in the name comes first. */
function find(entries: readonly SearchEntry[], query: string): Found[] {
  if (!query.trim()) return []
  const has = (text: string) => matches(text, query)
  const hits = entries.filter((e) => has(`${e.name} ${e.note ?? ''}`))
  return [...new Set(entries.map((e) => e.kind))].flatMap((kind) => {
    const of = hits.filter((e) => e.kind === kind).toSorted((a, b) => Number(has(b.name)) - Number(has(a.name)))
    return of.length ? [{ kind, total: of.length, items: of.slice(0, SHOWN) }] : []
  })
}

/** Internal: the magnifier of the corner and the search of the whole panel that it opens, also with Ctrl K and Cmd K. */
export function PanelSearch({ entries, corner, main, named, onOpen, onFollow }: {
  entries: readonly SearchEntry[]; corner: RefObject<HTMLElement | null>; main: RefObject<HTMLElement | null>
  /** Puts the name of the magnifier on it. */
  named: (trigger: ReactElement) => ReactNode
  onOpen: () => void; onFollow: () => void
}) {
  const t = useTexts()
  const lang = useContext(LangContext)
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const input = useRef<HTMLInputElement>(null)
  // Where the focus was when the keys opened the search. Escape gives it back.
  const from = useRef<HTMLElement>(null)
  const escaped = useRef(false)
  // After an entry that leads elsewhere the new screen takes the focus, not the magnifier.
  const left = useRef(false)
  const groups = find(entries, query)
  const total = groups.reduce((n, g) => n + g.total, 0)

  const change = (next: boolean) => {
    if (next) { setQuery(''); escaped.current = false; left.current = false; onOpen() }
    setOpen(next)
  }
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== 'k' || !(e.ctrlKey || e.metaKey) || e.altKey || e.shiftKey || e.defaultPrevented) return
      // A dialog or a sheet asks something first.
      if (document.querySelector('.croft-dialog, .croft-sheet, .croft-signin')) return
      e.preventDefault()
      if (open) { input.current?.focus(); return }
      const at = document.activeElement
      from.current = at instanceof HTMLElement && at !== document.body ? at : null
      change(true)
    }
    addEventListener('keydown', key)
    return () => removeEventListener('keydown', key)
  })
  const follow = (href: string, e: MouseEvent) => {
    // A press that opens a new tab leaves the search as it is.
    if (e.ctrlKey || e.metaKey || e.shiftKey) return
    left.current = new URL(href, location.href).href !== location.href
    // A new screen takes the focus to its title. The same screen with another entry has no new title, so the focus
    // waits on the content. Not `finalFocus`: it would go on to the first field inside.
    if (left.current) main.current?.focus({ preventScroll: true })
    setOpen(false)
    onFollow()
  }
  const back = () => !left.current && (escaped.current && from.current?.isConnected ? from.current : true)

  return (
    <Popover.Root open={open} onOpenChange={(next, details) => { escaped.current = details.reason === 'escape-key'; if (next) from.current = null; change(next) }}>
      {named(<Popover.Trigger className="croft-icon" aria-label={t.search} aria-keyshortcuts="Control+K Meta+K"><Search size={20} aria-hidden /></Popover.Trigger>)}
      <Popover.Portal>
        <Popover.Positioner anchor={corner} side="bottom" align="end" sideOffset={6} collisionPadding={8}>
          <Popover.Popup className="croft-popup croft-find" initialFocus={input} finalFocus={back}>
            <Popover.Title className="croft-only">{t.search}</Popover.Title>
            <Autocomplete.Root inline open items={groups} filter={null} value={query} onValueChange={setQuery} itemToStringValue={(e: SearchEntry) => e.name} autoHighlight="always" keepHighlight>
              <div className="croft-search">
                <Search aria-hidden />
                <Autocomplete.Input ref={input} aria-label={t.search} placeholder={t.search} autoCapitalize="none" autoCorrect="off" spellCheck={false} enterKeyHint="go" />
              </div>
              <Autocomplete.Status>
                {query.trim() && (total ? <span className="croft-only">{t.results}: {numberText(total, lang)}</span> : <p>{t.noMatch}</p>)}
              </Autocomplete.Status>
              {/* There also when it is empty: the field names it. */}
              <Autocomplete.List>
                {(group: Found) => (
                  <Autocomplete.Group key={group.kind} items={group.items}>
                    <Autocomplete.GroupLabel className="croft-kind">{group.kind} <span>{numberText(group.total, lang)}</span></Autocomplete.GroupLabel>
                    <Autocomplete.Collection>
                      {(e: SearchEntry) => (
                        <Autocomplete.Item key={`${e.name} ${e.href}`} value={e} className="croft-item" render={<a href={e.href} />} onClick={(press) => follow(e.href, press)}>
                          <span>{e.name}</span>{e.note && <small>{e.note}</small>}
                        </Autocomplete.Item>
                      )}
                    </Autocomplete.Collection>
                  </Autocomplete.Group>
                )}
              </Autocomplete.List>
            </Autocomplete.Root>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  )
}
