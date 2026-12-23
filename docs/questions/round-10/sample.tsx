// The live versions of round 10, all about forms. One version of one question from the library. All data is made up.
import { Field } from '@base-ui/react/field'
import { ClipboardList, Database, HardDrive, Mail, Package, Settings as Cog, ShieldCheck, X } from 'lucide-react'
import { useEffect, useId, useRef, useState, type ClipboardEvent, type KeyboardEvent, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { createRoot } from 'react-dom/client'
import { Button, CroftProvider, Form, Page, Select, SelectField, Shell, Toast } from '../../../src'
import { usePhone } from '../../../src/screen'

type Panel = 'a' | 'b'
type Props = { v: number; p: Panel }

// ---- shared helpers

/** A short word about a press that has no screen in a sample. */
function useSaid() {
  const [said, say] = useState<string>()
  return [said && <Toast onClose={() => say(undefined)}>{said}</Toast>, say] as const
}
type Act = readonly [id: string, label: string]
/** Small buttons under the drawn screen. The page draws them; a sample opened alone draws them itself. */
function useActs(acts: readonly Act[], run: (id: string) => void) {
  const latest = useRef(run)
  useEffect(() => { latest.current = run })
  const key = JSON.stringify(acts)
  useEffect(() => { if (parent !== window) parent.postMessage({ acts: JSON.parse(key) }, location.origin) }, [key])
  useEffect(() => {
    const hear = (e: MessageEvent) => { if (e.origin === location.origin && typeof e.data?.act === 'string') latest.current(e.data.act) }
    addEventListener('message', hear)
    return () => removeEventListener('message', hear)
  }, [])
  return parent === window && acts.length > 0
    ? createPortal(<div className="acts">{acts.map(([id, label]) => <button type="button" key={id} onClick={() => run(id)}>{label}</button>)}</div>, document.body)
    : null
}

// ---- a window of a panel
const NAV = {
  orders: { name: 'Zamówienia', logo: <Package size={20} aria-hidden />, items: [['Stan', ShieldCheck], ['Zamówienia', ClipboardList], ['Magazyn', Package], ['Ustawienia', Cog]] },
  copies: { name: 'Kopie', logo: <Database size={20} aria-hidden />, items: [['Stan', ShieldCheck], ['Urządzenia', HardDrive], ['Raporty', Mail], ['Ustawienia', Cog]] },
} as const
function Win({ kind, here, children }: { kind: keyof typeof NAV; here: number; children: ReactNode }) {
  const s = NAV[kind]
  const [said, say] = useSaid()
  const items = s.items.map(([label, Icon], i) => ({ href: `#${i}`, label, icon: <Icon size={20} aria-hidden /> }))
  return (
    // The links of a sample lead nowhere.
    <div onClickCapture={(e) => {
      const link = (e.target as Element).closest('a[href]')
      if (!link) return
      e.preventDefault()
      say(`To próbka: „${link.textContent || link.getAttribute('aria-label')}” nie ma tu ekranu.`)
    }}>
      <Shell name={s.name} logo={s.logo} current={`#${here}`} nav={items as unknown as [typeof items[number]]} notices={[]}
        account={{ name: 'Anna Lis', role: 'Administrator', items: [{ label: 'Wyloguj', onPress: () => say('To próbka: konta nie ma.') }] }}>
        {children}
      </Shell>
      {said}
    </div>
  )
}

// ---- 1. a list of things in a form
type Cells = Readonly<Record<string, string>>
type Item = { id: number; cells: Cells }
type Wrong = Readonly<Record<string, string | undefined>>
type Col = { key: string; label: string; hint: string; kind: 'text' | 'number' | 'choice'; options?: readonly { value: string; label: string }[] }
/** What the list is about. The three versions know only this. */
type Kit = {
  id: string; label: string; add: string; cols: readonly Col[]; empty: Cells; start: readonly Cells[]
  /** What is missing or impossible in one row. */
  check: (c: Cells) => Wrong
  /** What only the server knows. It answers after "Save". */
  refuse: (c: Cells) => Wrong
  /** A row as text: gray beside the name, and the one value at its end. */
  about: (c: Cells) => string; end?: (c: Cells) => string
  sum?: (rows: readonly Item[]) => string
  /** What is between two things in a pasted text. */
  between: RegExp
}
const num = (text: string) => (text.trim() ? Number(text.replace(/\s/g, '').replace(',', '.')) : NaN)
const zl = (n: number) => (Number.isNaN(n) ? '–' : `${n.toLocaleString('pl-PL', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 })}\u00a0zł`)
const cost = (c: Cells) => num(c.qty) * num(c.price)
const thing = (name: string, qty: string, price: string): Cells => ({ name, qty, price })
const WHEN = [{ value: 'always', label: 'Zawsze' }, { value: 'bad', label: 'Przy problemie' }]
const KITS: Record<Panel, Kit> = {
  a: {
    id: 'a', label: 'Pozycje', add: 'Dodaj pozycję', empty: thing('', '', ''), between: /\r?\n/,
    cols: [{ key: 'name', label: 'Rzecz', hint: 'Dopisz rzecz', kind: 'text' }, { key: 'qty', label: 'Ilość', hint: '', kind: 'number' }, { key: 'price', label: 'Cena, zł', hint: '', kind: 'number' }],
    start: [
      thing('Namiot 3 × 6 m', '2', '450'), thing('Stół składany', '8', '35'), thing('Ławka', '16', '20'), thing('Obrus papierowy, rolka', '4', '28'),
      thing('Przedłużacz 25\u00a0m', '3', '40'), thing('Lampki, 10\u00a0m', '6', '32'), thing('Głośnik', '2', '120'), thing('Mikrofon', '1', '60'),
      thing('Kosz na śmieci', '5', '18'), thing('Termos 5 l', '4', '45'), thing('Kubki papierowe, 100 sztuk', '3', '22,50'), thing('Worki 120 l', '2', '15'),
    ],
    check: (c) => ({
      name: c.name.trim() ? undefined : 'Wpisz rzecz.',
      qty: num(c.qty) > 0 ? undefined : 'Wpisz ilość.',
      price: num(c.price) >= 0 ? undefined : 'Wpisz cenę.',
    }),
    refuse: (c) => ({ qty: c.name.trim() === 'Ławka' && num(c.qty) > 12 ? 'W magazynie jest 12 ławek.' : undefined }),
    about: (c) => `${c.qty || '–'} × ${zl(num(c.price))}`, end: (c) => zl(cost(c)),
    sum: (rows) => zl(rows.reduce((all, r) => all + (cost(r.cells) || 0), 0)),
  },
  b: {
    id: 'b', label: 'Odbiorcy', add: 'Dodaj odbiorcę', empty: { mail: '', when: 'always' }, between: /[\s,;]+/,
    cols: [{ key: 'mail', label: 'E-mail', hint: 'Dopisz adres', kind: 'text' }, { key: 'when', label: 'Kiedy wysyłać', hint: '', kind: 'choice', options: WHEN }],
    start: ['anna.lis', 'jan.kos', 'biuro', 'ola.mak', 'piotr.wrona', 'magazyn', 'ewa.sowa', 'marek.dudek', 'serwis', 'zofia.kruk', 'tomasz.lin', 'dyzur']
      .map((who, i) => ({ mail: `${who}@example.com`, when: i % 3 === 1 ? 'bad' : 'always' })),
    check: (c) => ({ mail: /^\S+@\S+\.\S+$/.test(c.mail.trim()) ? undefined : 'Wpisz cały adres, np. jan@example.com.' }),
    refuse: (c) => ({ mail: c.mail.trim() === 'biuro@example.com' ? 'Ta skrzynka nie istnieje.' : undefined }),
    about: (c) => WHEN.find((w) => w.value === c.when)!.label,
  },
}
const has = (w?: Wrong) => !!w && Object.values(w).some(Boolean)
const same = (a: Cells, b: Cells) => Object.keys(a).every((k) => a[k].trim() === b[k].trim())
/** Several things in one pasted text: one in a line, with tabs between the values as a sheet copies them. */
function pasted(kit: Kit, text: string): readonly Cells[] | undefined {
  const lines = text.split(kit.between).map((l) => l.trim()).filter(Boolean)
  if (lines.length < 2 && !text.trim().includes('\t')) return undefined
  const typed = kit.cols.filter((c) => c.kind !== 'choice')
  return lines.map((l) => { const parts = l.split('\t'); return { ...kit.empty, ...Object.fromEntries(typed.map((c, i) => [c.key, parts[i]?.trim() ?? ''])) } })
}
/** The focus goes somewhere that is drawn only after this press. */
const focusSoon = (find: () => HTMLElement | null | undefined) => setTimeout(() => find()?.focus())

const COUNTS: readonly Act[] = [['0', 'Pusta'], ['1', '1 wiersz'], ['3', '3 wiersze'], ['12', '12 wierszy']]
/** The rows, what is wrong with them, and "Cofnij". */
function useItems(kit: Kit, count: number) {
  const [rows, setRows] = useState<readonly Item[]>(() => kit.start.slice(0, count).map((cells, i) => ({ id: i + 1, cells })))
  const [next, setNext] = useState(kit.start.length + 1)
  const [wrong, setWrong] = useState<Readonly<Record<number, Wrong>>>({})
  const [gone, setGone] = useState<{ row: Item; at: number }>()
  const [said, say] = useSaid()
  const remove = (id: number) => { const at = rows.findIndex((r) => r.id === id); setGone({ row: rows[at], at }); setRows(rows.toSpliced(at, 1)); return at }
  const append = (more: readonly Cells[], to = rows) => { setNext(next + more.length); return [...to, ...more.map((cells, i) => ({ id: next + i, cells }))] }
  /** Sends the rows and gives the first refused one. */
  const send = (list: readonly Item[]) => {
    const all = Object.fromEntries(list.map((r) => [r.id, { ...kit.refuse(r.cells), ...Object.fromEntries(Object.entries(kit.check(r.cells)).filter(([, why]) => why)) }]))
    setWrong(all)
    const first = list.find((r) => has(all[r.id]))
    if (first) say(undefined); else say(kit.id === 'a' ? 'Zapisano zamówienie.' : 'Zapisano raport.')
    return first && { ...first, wrong: all[first.id] }
  }
  const name = gone?.row.cells[kit.cols[0].key] || 'pusty wiersz'
  const undo = gone && <Toast action={{ label: 'Cofnij', onPress: () => { setRows(rows.toSpliced(gone.at, 0, gone.row)); setGone(undefined) } }} onClose={() => setGone(undefined)}>{`Usunięto: ${name}.`}</Toast>
  return { rows, setRows, next, setNext, wrong, setWrong, remove, append, send, toasts: undo ?? said }
}
type Items = ReturnType<typeof useItems>
type ListProps = { kit: Kit; items: Items; /** Gives the form what "Zapisz" does. */ onSave: (save: () => void) => void }

/** Version 1: one sheet. Every cell is a field, and only the sheet has a frame. */
function Sheet({ kit, items, onSave }: ListProps) {
  const { rows, setRows, next, setNext, wrong, setWrong } = items
  const box = useRef<HTMLDivElement>(null)
  // A phone has no room for the sum of each row, only for the sum of all.
  const sums = !usePhone() && !!kit.sum
  // Enter goes back to the column where the typing in this row began, as in a sheet.
  const began = useRef(0)
  onSave(() => {
    const full = rows.filter((r) => !same(r.cells, kit.empty))
    setRows(full)
    items.send(full)
  })
  const set = (id: number, key: string, value: string) => {
    if (id === next) { setRows([...rows, { id, cells: { ...kit.empty, [key]: value } }]); setNext(next + 1); return }
    setRows(rows.map((r) => (r.id === id ? { ...r, cells: { ...r.cells, [key]: value } } : r)))
    if (wrong[id]?.[key]) setWrong({ ...wrong, [id]: { ...wrong[id], [key]: undefined } })
  }
  const cell = (row: number, col: number) => box.current?.querySelector<HTMLElement>(`[data-at="${row}-${col}"] :is(textarea, input, button)`)
  const keys = (row: number, col: number) => (e: KeyboardEvent) => {
    if (e.nativeEvent.isComposing) return
    if (e.key === 'Tab' || kit.cols[col].kind === 'choice') return
    const to = e.key === 'Enter' ? cell(row + 1, began.current) : e.key === 'ArrowDown' ? cell(row + 1, col) : e.key === 'ArrowUp' ? cell(row - 1, col) : undefined
    if (e.key === 'Enter' || to) e.preventDefault()
    to?.focus()
  }
  const paste = (row: number, col: number) => (e: ClipboardEvent) => {
    const more = col === 0 && pasted(kit, e.clipboardData.getData('text'))
    if (!more) return
    e.preventDefault()
    // Into a full row the things go below it, into the empty one they take its place.
    const all = items.append(more)
    const added = all.slice(rows.length)
    const at = row < rows.length ? row + (same(rows[row].cells, kit.empty) ? 0 : 1) : rows.length
    setRows([...rows.slice(0, at), ...added, ...rows.slice(at)])
    focusSoon(() => cell(at + more.length, 0))
  }
  return (
    <div className="sheet" data-kit={kit.id} ref={box}>
      <table>
        <thead><tr>{kit.cols.map((c) => <th key={c.key} scope="col" data-kind={c.kind}>{c.label}</th>)}{sums && <th scope="col" data-kind="sum">Razem</th>}<th scope="col"><span className="croft-only">Usuń</span></th></tr></thead>
        <tbody>
          {[...rows, { id: next, cells: kit.empty }].map((r, row) => {
            const fresh = r.id === next
            const bad = wrong[r.id]
            const why = bad && Object.values(bad).find(Boolean)
            return [
              <tr key={r.id} data-new={fresh || undefined}>
                {kit.cols.map((c, col) => {
                  const shared = { 'aria-label': `${c.label}, wiersz ${row + 1}${fresh ? ', nowy' : ''}`, 'aria-invalid': !!bad?.[c.key] || undefined, 'aria-describedby': bad?.[c.key] ? `why-${r.id}` : undefined, value: r.cells[c.key], onKeyDown: keys(row, col), onPaste: paste(row, col) }
                  return (
                    <td key={c.key} data-at={`${row}-${col}`} data-kind={c.kind} data-bad={bad?.[c.key] ? '' : undefined} onPointerDown={() => { began.current = col }}>
                      {c.kind === 'choice' ? <Select label={shared['aria-label']} value={r.cells[c.key]} onChange={(v) => set(r.id, c.key, v)} options={c.options!} />
                        : c.kind === 'number' ? <input {...shared} inputMode="decimal" autoComplete="off" onChange={(e) => set(r.id, c.key, e.target.value)} />
                          // A long name takes a second line instead of being cut.
                          : <textarea {...shared} rows={1} placeholder={fresh ? c.hint : undefined} autoComplete="off" spellCheck={false} onChange={(e) => set(r.id, c.key, e.target.value.replace(/\n/g, ' '))} />}
                    </td>
                  )
                })}
                {sums && <td data-kind="sum">{fresh || Number.isNaN(cost(r.cells)) ? '' : kit.end!(r.cells)}</td>}
                <td data-kind="remove">{!fresh && (
                  <button type="button" className="croft-icon" aria-label={`Usuń: ${r.cells[kit.cols[0].key] || `wiersz ${row + 1}`}`} onClick={() => { items.remove(r.id); focusSoon(() => cell(row, 0)) }}><X size={16} aria-hidden /></button>
                )}</td>
              </tr>,
              why && <tr key={`${r.id}-why`} className="why"><td colSpan={kit.cols.length + (sums ? 2 : 1)}><span id={`why-${r.id}`} className="croft-error" role="alert">{why}</span></td></tr>,
            ]
          })}
        </tbody>
        {kit.sum && <tfoot><tr><td colSpan={kit.cols.length + (sums ? 2 : 1)}><span>Razem</span><strong>{kit.sum(rows)}</strong></td></tr></tfoot>}
      </table>
    </div>
  )
}

/** The fields of one thing in a line, as in every form. Enter is the button of the line, not "Zapisz" of the form. An
 *  error takes the whole width under them, because a field for a number is narrow. `below` puts the buttons there too. */
function Line({ kit, cells, wrong, onSet, onEnter, onPaste, below, children }: {
  kit: Kit; cells: Cells; wrong?: Wrong; onSet: (key: string, value: string) => void; onEnter: () => void; onPaste?: (more: readonly Cells[]) => void; below?: boolean; children: ReactNode
}) {
  const id = useId()
  return (
    <div className="line" data-kit={kit.id} data-below={below || undefined} onKeyDown={(e) => { if (e.key === 'Enter' && e.target instanceof HTMLInputElement && !e.nativeEvent.isComposing) { e.preventDefault(); onEnter() } }}>
      {kit.cols.map((c, col) => c.kind === 'choice'
        ? <SelectField key={c.key} label={c.label} value={cells[c.key]} onChange={(v) => onSet(c.key, v)} options={c.options!} />
        : (
          <Field.Root key={c.key} className="croft-field" invalid={!!wrong?.[c.key]}>
            <Field.Label className="croft-label">{c.label}</Field.Label>
            <Field.Control className="croft-input" autoComplete="off" inputMode={c.kind === 'number' ? 'decimal' : undefined} aria-describedby={wrong?.[c.key] ? id : undefined} value={cells[c.key]} onValueChange={(v) => onSet(c.key, v)}
              onPaste={(e) => { const more = col === 0 && onPaste && pasted(kit, e.clipboardData.getData('text')); if (more) { e.preventDefault(); onPaste(more) } }} />
          </Field.Root>
        ))}
      <div className="line-acts">{children}</div>
      {has(wrong) && <p id={id} className="croft-error" role="alert">{Object.values(wrong!).filter(Boolean).join(' ')}</p>}
    </div>
  )
}
/** A thing as text, with "Zmień". */
function Text({ kit, row, wrong, current, onChange }: { kit: Kit; row: Item; wrong?: Wrong; current?: boolean; onChange: () => void }) {
  const name = row.cells[kit.cols[0].key]
  const why = wrong && Object.values(wrong).find(Boolean)
  return (
    <li data-row={row.id} data-current={current || undefined} onClick={onChange}>
      <span className="what">{name}{why && !current && <small className="croft-error">{why}</small>}</span>
      <span className="about">{kit.about(row.cells)}</span>
      {kit.end && <span className="end">{kit.end(row.cells)}</span>}
      <button type="button" className="change" aria-label={`Zmień: ${name}`} onClick={(e) => { e.stopPropagation(); onChange() }}>Zmień</button>
    </li>
  )
}
/** Versions 2 and 3 have one set of fields. It is about a new thing or about one of the rows, and what was typed for a
 *  new thing waits while a row is changed. */
function useOne(kit: Kit, items: Items) {
  const [fresh, setFresh] = useState(kit.empty)
  const [row, setRow] = useState<{ id: number; cells: Cells }>()
  const [bad, setBad] = useState<Wrong>()
  const cells = row?.cells ?? fresh
  const set = (key: string, value: string) => {
    if (row) setRow({ ...row, cells: { ...row.cells, [key]: value } }); else setFresh({ ...fresh, [key]: value })
    if (bad?.[key]) setBad({ ...bad, [key]: undefined })
  }
  const show = (r: Item, wrong?: Wrong) => { setRow({ id: r.id, cells: r.cells }); setBad(wrong) }
  const close = () => { setRow(undefined); setBad(undefined) }
  const typed = !same(fresh, kit.empty)
  /** The rows with what stands in the fields. Nothing comes back while a field is wrong. */
  const put = () => {
    const wrong = kit.check(cells)
    if (has(wrong)) { setBad(wrong); return undefined }
    const all = row ? items.rows.map((r) => (r.id === row.id ? { ...r, cells } : r)) : items.append([cells])
    items.setRows(all)
    if (row) { items.setWrong({ ...items.wrong, [row.id]: {} }); setRow(undefined) } else setFresh(kit.empty)
    setBad(undefined)
    return all
  }
  /** Another row takes the fields. What was changed in the last one stays, and a wrong value keeps the fields there. */
  const open = (r: Item) => { if (r.id !== row?.id && (!row || put())) show(r, items.wrong[r.id]) }
  /** "Zapisz" also takes what stands in the fields, so that nothing typed is lost. */
  const save = () => {
    let all = row ? put() : items.rows
    if (!all) return
    if (typed) {
      const wrong = kit.check(fresh)
      if (has(wrong)) { setRow(undefined); setBad(wrong); return }
      all = items.append([fresh], all)
      items.setRows(all)
      setFresh(kit.empty)
    }
    setBad(undefined)
    const refused = items.send(all)
    if (refused) show(refused, refused.wrong)
  }
  const clear = () => { setFresh(kit.empty); setBad(undefined) }
  return { cells, fresh, row, bad, typed, set, open, close, clear, put, save }
}

/** Version 2: the things are text, and there is one place to type, always in view under them. */
function OnePlace({ kit, items, onSave }: ListProps) {
  const one = useOne(kit, items)
  const box = useRef<HTMLDivElement>(null)
  const wrongField = () => box.current?.querySelector<HTMLElement>('.line [aria-invalid="true"]')
  onSave(() => { one.save(); focusSoon(wrongField) })
  const field = () => box.current?.querySelector<HTMLElement>('.line input')
  const changeOf = (id?: number) => box.current?.querySelector<HTMLElement>(`[data-row="${id}"] .change`)
  const done = () => { const id = one.row?.id; if (one.put()) focusSoon(id ? () => changeOf(id) : field); else focusSoon(wrongField) }
  const cancel = () => { const id = one.row?.id; one.close(); focusSoon(() => changeOf(id)) }
  return (
    <div className="one" ref={box} onKeyDown={(e) => { if (e.key === 'Escape' && one.row) { e.preventDefault(); cancel() } }}>
      {items.rows.length > 0 && <ul className="texts">{items.rows.map((r) => <Text key={r.id} kit={kit} row={r} wrong={items.wrong[r.id]} current={one.row?.id === r.id} onChange={() => { one.open(r); focusSoon(field) }} />)}</ul>}
      {kit.sum && items.rows.length > 0 && <p className="sum"><span>Razem</span><strong>{kit.sum(items.rows)}</strong></p>}
      <div className="band" data-stick role="group" aria-label={one.row ? 'Zmiana wiersza' : kit.add}>
        <Line kit={kit} cells={one.cells} wrong={one.bad} below={!!one.row} onSet={one.set} onEnter={done} onPaste={one.row ? undefined : (more) => { items.setRows(items.append(more)); focusSoon(field) }}>
          {one.row ? <><Button label="Gotowe" onPress={done} /><Button label="Anuluj" onPress={cancel} /><Button label="Usuń" onPress={() => { items.remove(one.row!.id); one.close(); focusSoon(field) }} /></> : <Button label="Dodaj" onPress={done} />}
        </Line>
      </div>
    </div>
  )
}

/** Version 3: the things are text, and the one that a person changes opens in its place. */
function InPlace({ kit, items, onSave }: ListProps) {
  const one = useOne(kit, items)
  const [adding, setAdding] = useState(items.rows.length === 0)
  const box = useRef<HTMLDivElement>(null)
  const wrongField = () => box.current?.querySelector<HTMLElement>('.line [aria-invalid="true"]')
  onSave(() => { one.save(); focusSoon(wrongField); if (one.typed) setAdding(has(kit.check(one.fresh))) })
  const field = () => box.current?.querySelector<HTMLElement>('.line input')
  const after = (id?: number) => () => box.current?.querySelector<HTMLElement>(id ? `[data-row="${id}"] .change` : '.add .croft-button')
  const done = () => { const id = one.row?.id; if (one.put()) { setAdding(!!id && one.typed); focusSoon(after(id)) } else focusSoon(wrongField) }
  const cancel = () => { const id = one.row?.id; one.close(); if (!id) { setAdding(false); one.clear() } focusSoon(after(id)) }
  const line = (
    <div className="band" role="group" aria-label={one.row ? 'Zmiana wiersza' : kit.add} onKeyDown={(e) => { if (e.key === 'Escape') { e.preventDefault(); cancel() } }}>
      <Line kit={kit} cells={one.cells} wrong={one.bad} below onSet={one.set} onEnter={done} onPaste={one.row ? undefined : (more) => { items.setRows(items.append(more)); setAdding(false); focusSoon(after()) }}>
        <Button label={one.row ? 'Gotowe' : 'Dodaj'} onPress={done} />
        {(one.row || items.rows.length > 0) && <Button label="Anuluj" onPress={cancel} />}
        {one.row && <Button label="Usuń" onPress={() => { items.remove(one.row!.id); one.close(); focusSoon(after()) }} />}
      </Line>
    </div>
  )
  return (
    <div className="one" ref={box}>
      <ul className="texts">
        {items.rows.map((r) => (one.row?.id === r.id ? <li key={r.id} data-open>{line}</li> : <Text key={r.id} kit={kit} row={r} wrong={items.wrong[r.id]} onChange={() => { if (!one.typed) setAdding(false); one.open(r); focusSoon(field) }} />))}
        {adding && !one.row && <li data-open>{line}</li>}
      </ul>
      {(!adding || one.row) && <div className="add"><Button label={kit.add} onPress={() => { if (!one.row || one.put()) setAdding(true); focusSoon(field) }} />{kit.sum && <p className="sum"><span>Razem</span><strong>{kit.sum(items.rows)}</strong></p>}</div>}
    </div>
  )
}

const VERSIONS = [Sheet, OnePlace, InPlace]
function Many({ v, p }: Props) {
  const [start, setStart] = useState({ count: 3, turn: 0 })
  const form = useRef<HTMLDivElement>(null)
  const acts = useActs([...COUNTS, ['bad', 'Pokaż błąd']], (id) => {
    setStart({ count: id === 'bad' ? 3 : Number(id), turn: start.turn + 1 })
    if (id === 'bad') setTimeout(() => form.current?.querySelector('form')?.requestSubmit(), 50)
  })
  return <div ref={form}><ManyForm key={start.turn} v={v} p={p} count={start.count} />{acts}</div>
}
function ManyForm({ v, p, count }: Props & { count: number }) {
  const kit = KITS[p]
  const items = useItems(kit, count)
  const [first, setFirst] = useState('1')
  const save = useRef(() => {})
  const List = VERSIONS[v - 1]
  const order = p === 'a'
  return (
    <Win kind={order ? 'orders' : 'copies'} here={order ? 1 : 2}>
      <Page title={order ? 'Zamówienie na festyn' : 'Raport o kopiach'} back={{ href: '#list', label: order ? 'Zamówienia' : 'Raporty' }}>
        <Form submit={order ? 'Zapisz zamówienie' : 'Zapisz raport'} cancelHref="#list" changed={false} onSubmit={() => save.current()}>
          {order
            ? <SelectField label="Dostawa" value={first} onChange={setFirst} options={[{ value: '1', label: 'Piątek, 18 grudnia, rano' }, { value: '2', label: 'Sobota, 19 grudnia, rano' }]} />
            : <SelectField label="Jak często" value={first} onChange={setFirst} options={[{ value: '1', label: 'Co tydzień, w poniedziałek' }, { value: '2', label: 'Codziennie rano' }]} />}
          <div className="many" role="group" aria-labelledby="many"><span id="many" className="croft-label">{kit.label}</span><List kit={kit} items={items} onSave={(f) => { save.current = f }} /></div>
        </Form>
      </Page>
      {items.toasts}
    </Win>
  )
}

const ALL: Record<string, (props: Props) => ReactNode> = { many: Many }
function App() {
  const [hash, setHash] = useState(location.hash)
  useEffect(() => { const f = () => { if (location.hash.includes('/')) setHash(location.hash) }; addEventListener('hashchange', f); return () => removeEventListener('hashchange', f) }, [])
  const [id, v, p, theme] = hash.slice(1).split('/')
  const Version = ALL[id]
  if (!Version) return <p>Nie ma takiej próbki.</p>
  return <CroftProvider lang="pl" theme={theme === 'dark' ? 'dark' : 'light'}><Version key={hash.split('/').slice(0, 3).join('/')} v={Number(v)} p={p === 'b' ? 'b' : 'a'} /></CroftProvider>
}
createRoot(document.getElementById('root')!).render(<App />)
