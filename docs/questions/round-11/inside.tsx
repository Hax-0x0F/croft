// Question 9: a thing inside a thing. Rows that open in place, a page of its own, or the right column.
import { ChevronRight, Folder, HardDrive, Laptop, Monitor, Server, X } from 'lucide-react'
import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { Button, DataGrid, Facts, Pane, Row, Rows, Section, Status, Workbench, type CellState, type GridColumn } from '../../../src'
import { Tile } from '../../../src/content'
import { markMoved, usePhone } from '../../../src/screen'
import { SideFoot, SidePanel } from '../../../src/side'
import { plural, problems, useSaid, Win, type Kind, type Props } from './shared'

type Inner = { id: string; name: string; state: CellState; size: string; when: string }
type Outer = Inner & { icon?: typeof Folder; inside: readonly Inner[] }
type Kit = {
  kind: Kind; here: number; title: string; heads: readonly [name: string, state: string, size: string, when: string]; insides: string
  icon: typeof Folder; small: typeof Folder; many: (n: number) => string; none: string; act: string; things: readonly Outer[]
}
const ok = (text: string): CellState => ({ tone: 'ok', text })
const GOOD = 'Skopiowany', RUNS = 'Działa'
const f = (id: string, name: string, size: string, when: string, state: CellState = ok(GOOD)): Inner => ({ id, name, size, when, state })
const d = (id: string, name: string, size: string, when: string, state: CellState = ok(RUNS)): Inner => ({ id, name, size, when, state })
const KITS: Record<'a' | 'b', Kit> = {
  a: {
    kind: 'copies', here: 1, title: 'Foldery', heads: ['Folder', 'Stan', 'Rozmiar', 'Zmieniony'], insides: 'Foldery w środku', icon: Folder, small: Folder,
    many: (n) => plural(n, 'folder', 'foldery', 'folderów'), none: 'Nic w środku', act: 'Zrób kopię teraz',
    things: [
      { ...f('dok', 'Dokumenty', '14 GB', 'dziś'), inside: [f('d1', 'Faktury', '3 GB', 'dziś', { tone: 'bad', text: 'Brak kopii' }), f('d2', 'Listy', '1 GB', 'wczoraj'), f('d3', 'Umowy', '10 GB', '12.12')] },
      { ...f('zdj', 'Zdjęcia', '210 GB', 'wczoraj'), inside: [f('z1', '2024', '64 GB', '31.12.2024'), f('z2', '2025', '81 GB', '30.12.2025'), f('z3', '2026', '58 GB', 'wczoraj', { tone: 'warn', text: 'Niepełna kopia' }), f('z4', 'Skany', '7 GB', '03.05')] },
      { ...f('muz', 'Muzyka', '38 GB', '18.11'), inside: [] },
      { ...f('pro', 'Projekty', '92 GB', 'dziś'), inside: [f('p1', 'Altana', '12 GB', 'dziś'), f('p2', 'Remont kuchni', '46 GB', '20.12'), f('p3', 'Strona szkoły', '34 GB', '09.12')] },
      { ...f('arc', 'Archiwum', '120 GB', '02.01'), inside: [f('a1', 'Stary komputer', '88 GB', '02.01'), f('a2', 'Poczta', '32 GB', '02.01')] },
    ],
  },
  b: {
    kind: 'home', here: 1, title: 'Komputery', heads: ['Komputer', 'Stan', 'Wolne', 'Ostatnio'], insides: 'Dyski', icon: Monitor, small: HardDrive,
    many: (n) => plural(n, 'dysk', 'dyski', 'dysków'), none: 'Bez dysku', act: 'Sprawdź teraz',
    things: [
      { ...d('biu', 'Komputer w biurze', '412 GB', '09:41'), inside: [d('b1', 'Dysk systemowy', '92 GB', '09:41'), d('b2', 'Dysk na dane', '320 GB', '09:41')] },
      { ...d('lap', 'Laptop Anny', '31 GB', '09:38'), icon: Laptop, inside: [d('l1', 'Dysk systemowy', '31 GB', '09:38', { tone: 'warn', text: 'Prawie pełny' })] },
      { ...d('ser', 'Serwer w piwnicy', '2,4 TB', '09:40'), icon: Server, inside: [d('s1', 'Dysk 1', '600 GB', '09:40'), d('s2', 'Dysk 2', '600 GB', '09:40'), d('s3', 'Dysk 3', '0 GB', '06:12', { tone: 'bad', text: 'Uszkodzony' }), d('s4', 'Dysk 4', '1,2 TB', '09:40')] },
      { ...d('kas', 'Kasa', '88 GB', '09:41'), inside: [d('k1', 'Dysk systemowy', '88 GB', '09:41')] },
      { ...d('ekr', 'Ekran przy drzwiach', '', '09:39'), inside: [] },
    ],
  },
}
const wrong = (x: Inner) => x.state.tone === 'bad' || x.state.tone === 'warn'
/** What a thing says while its inside is out of view: the worst of what is wrong there. */
const seen = (x: Outer): CellState => {
  const bad = x.inside.filter(wrong)
  return bad.length ? { tone: bad.some((i) => i.state.tone === 'bad') ? 'bad' : 'warn', text: problems(bad.length) } : x.state
}

export function Inside({ v, p }: Props) {
  const kit = KITS[p === 'b' ? 'b' : 'a']
  const [picked, pick] = useState<string | undefined>(v === 3 ? kit.things[0].id : undefined)
  // Versions 2 and 3 open where they differ: inside the first thing.
  const [at, setAt] = useState<string | undefined>(v === 2 ? kit.things[0].id : undefined)
  const [said, say] = useSaid()
  // In the column of version 3 the pressed row leaves, and the focus goes to the new title.
  const heading = useRef<HTMLHeadingElement>(null)
  const enter = (id: string) => { pick(id); requestAnimationFrame(() => heading.current?.focus({ preventScroll: true })) }
  const outer = kit.things.find((x) => x.id === picked || x.inside.some((i) => i.id === picked))
  const inner = outer?.inside.find((i) => i.id === picked)
  const thing = inner ?? outer
  const state = inner ? inner.state : outer && seen(outer)
  const facts = thing && <Facts items={[...(inner ? [[kit.heads[0], outer!.name] as const] : []), [kit.heads[2], thing.size || '–'], [kit.heads[3], thing.when]]} />
  const act = { label: kit.act, onPress: () => say(`${kit.act}: ${thing!.name}.`) }
  const pane = thing && (
    <Pane title={thing.name} status={<Status tone={state!.tone}>{state!.text}</Status>} onClose={() => pick(undefined)} actions={[act]}><div className="pane-facts">{facts}</div></Pane>
  )
  const columns = (first: string, contents?: boolean): readonly GridColumn<Outer>[] => [
    { header: first, cell: (x) => x.name, fill: true },
    ...(contents ? [{ header: kit.insides, cell: (x: Outer) => (x.inside.length ? kit.many(x.inside.length) : '') }] : []),
    { header: kit.heads[1], cell: (x) => (contents ? seen(x) : x.state), phone: 'end' }, { header: kit.heads[2], cell: (x) => x.size, numeric: true, yields: true }, { header: kit.heads[3], cell: (x) => x.when, numeric: true, yields: true },
  ]
  const icon = (x: Outer) => { const Icon = x.icon ?? kit.icon; return <Icon /> }

  // Version 2: the inside is a list of its own, with a way back.
  const page = kit.things.find((x) => x.id === at)
  if (v === 2 && page) return (
    <Win key={page.id} kind={kit.kind} here={kit.here} go={(href) => { if (href !== '#back' && href !== `#${kit.here}`) return false; setAt(undefined); pick(undefined); return true }}>
      <Workbench title={page.name} count={page.inside.length ? kit.many(page.inside.length) : undefined} back={{ href: '#back', label: kit.title }} detail={pane}
        notice={<div className="of-it"><Status tone={page.state.tone}>{page.state.text}</Status><span>{kit.heads[2]}: {page.size || '–'}</span><span>{kit.heads[3]}: {page.when}</span><Button label={kit.act} onPress={() => say(`${kit.act}: ${page.name}.`)} /></div>}>
        <DataGrid label={kit.insides} columns={columns(p === 'b' ? 'Dysk' : 'Folder') as unknown as readonly GridColumn<Inner>[]} rows={page.inside} rowKey={(x) => x.id} rowIcon={() => <kit.small />} selected={inner?.id} onSelect={(x) => pick(x.id)} empty={{ title: kit.none }} />
      </Workbench>
      {said}
    </Win>
  )
  return (
    <Win kind={kit.kind} here={kit.here}>
      <Workbench title={kit.title} count={String(kit.things.length)}
        detail={v === 3 && thing ? (
          <div className="in-column" data-inner={!!inner || undefined}>
            <SidePanel title={thing.name} heading={heading} status={<Status tone={state!.tone}>{state!.text}</Status>}
              back={inner ? { label: outer!.name, onPress: () => enter(outer!.id) } : { label: 'Wróć do listy', onPress: () => pick(undefined) }}
              end={<button type="button" className="croft-icon" aria-label="Zamknij" onClick={() => pick(undefined)}><X size={18} aria-hidden /></button>} foot={<SideFoot actions={[act]} />}>
              <div className="pane-facts">{facts}</div>
              {!inner && <Section title={kit.insides}>{outer!.inside.length ? <Rows>{outer!.inside.map((i) => <Row key={i.id} icon={<kit.small />} label={i.name} note={i.size} value={<Status tone={i.state.tone}>{i.state.text}</Status>} onPress={() => enter(i.id)} />)}</Rows> : <p className="g-none">{kit.none}</p>}</Section>}
            </SidePanel>
          </div>
        ) : v === 3 ? undefined : pane}>
        {v === 1 ? <Tree kit={kit} picked={picked} onPick={pick} /> : (
          <DataGrid label={kit.title} columns={columns(kit.heads[0], true)} rows={kit.things} rowKey={(x) => x.id} rowIcon={icon} selected={v === 3 ? outer?.id : undefined}
            onSelect={(x) => { if (v === 3) return pick(x.id); markMoved(); pick(undefined); setAt(x.id) }} empty={kit.none} />
        )}
      </Workbench>
      {said}
    </Win>
  )
}

/** Version 1: the arrow opens a thing in place, and its name opens the details, as every other row does. */
function Tree({ kit, picked, onPick }: { kit: Kit; picked?: string; onPick: (id: string) => void }) {
  const phone = usePhone()
  const body = useRef<HTMLTableSectionElement>(null)
  const [open, setOpen] = useState<ReadonlySet<string>>(new Set([kit.things[0].id]))
  const narrow = phone || picked !== undefined
  const flip = (id: string) => { const next = new Set(open); if (!next.delete(id)) next.add(id); setOpen(next) }
  // Closing a thing takes the row with the focus away, so the focus goes to the thing.
  const back = useRef<string>(undefined)
  useEffect(() => { if (back.current) body.current?.querySelector<HTMLElement>(`[data-row="${back.current}"]`)?.focus(); back.current = undefined })
  const keys = (e: KeyboardEvent) => {
    const all = [...body.current!.querySelectorAll<HTMLElement>('[data-row]')], now = (document.activeElement as HTMLElement).closest('tr')?.querySelector<HTMLElement>('[data-row]')
    const i = now ? all.indexOf(now) : -1, id = now?.dataset.row, up = now?.dataset.up
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); all[i + (e.key === 'ArrowDown' ? 1 : -1)]?.focus() }
    else if (e.key === 'ArrowRight' && id && !up && !open.has(id) && kit.things.some((x) => x.id === id && x.inside.length)) { e.preventDefault(); flip(id) }
    else if (e.key === 'ArrowLeft' && (up ?? id) && open.has((up ?? id)!)) { e.preventDefault(); if (up) back.current = up; flip((up ?? id)!) }
  }
  const row = (x: Outer | Inner, up?: Outer) => {
    const parent = up ? undefined : (x as Outer), many = parent?.inside.length ?? 0, shown = open.has(x.id)
    const state = parent && !shown ? seen(parent) : x.state
    const Icon = up ? kit.small : (parent!.icon ?? kit.icon)
    return (
      <tr key={x.id} aria-level={up ? 2 : 1} aria-expanded={many ? shown : undefined} data-inner={up ? '' : undefined} data-selected={x.id === picked || undefined} onClick={() => onPick(x.id)}>
        <td>
          <span className="t-name">
            {!up && (many ? <button type="button" className="t-open" aria-expanded={shown} aria-label={`${shown ? 'Zwiń' : 'Rozwiń'}: ${x.name}, ${kit.many(many)}`} onClick={(e) => { e.stopPropagation(); flip(x.id) }}><ChevronRight size={16} aria-hidden /></button> : <span className="t-open" />)}
            <Tile><Icon /></Tile>
            <span className="t-words"><button type="button" data-row={x.id} data-up={up?.id} aria-current={x.id === picked || undefined}>{x.name}</button>
              {(many > 0 || phone) && <small>{[many > 0 && kit.many(many), phone && x.size].filter(Boolean).join(' · ')}</small>}</span>
          </span>
        </td>
        <td data-state>{<Status tone={state.tone}>{state.text}</Status>}</td>
        {!narrow && <><td data-end>{x.size || <span className="croft-none">–</span>}</td><td data-end>{x.when}</td></>}
      </tr>
    )
  }
  return (
    <table className="croft-grid tree" data-phone={phone || undefined} role="treegrid" aria-label={kit.title} onKeyDown={keys}>
      {!phone && <thead><tr><th scope="col">{kit.heads[0]}</th><th scope="col">{kit.heads[1]}</th>{!narrow && <><th scope="col" data-end>{kit.heads[2]}</th><th scope="col" data-end>{kit.heads[3]}</th></>}</tr></thead>}
      <tbody ref={body}>{kit.things.flatMap((x) => [row(x), ...(open.has(x.id) ? x.inside.map((i) => row(i, x)) : [])])}</tbody>
    </table>
  )
}
