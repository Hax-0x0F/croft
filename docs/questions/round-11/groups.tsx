// Question 1: a list with groups that fold. The three versions show the same groups from the same data.
import { ChevronRight } from 'lucide-react'
import { Fragment, useState, type KeyboardEvent, type ReactNode } from 'react'
import { Button, Facts, Pane, Status, Workbench, type CellState } from '../../../src'
import { NoMatch } from '../../../src/content'
import { usePhone } from '../../../src/screen'
import { plural, problems, useSaid, Win, type Kind, type Props } from './shared'

type Thing = { id: string; name: string; state: CellState; end: string; extra: string }
type Group = { id: string; name: string; about?: string; things: readonly Thing[] }
type Kit = {
  kind: Kind; title: string; find: string; heads: readonly [name: string, state: string, end: string, extra: string]; groups: readonly Group[]
  many: (n: number) => string; none: string; well: string
  /** Version 3: the word for the rows that are fine. */
  fine: (n: number) => string
  act: string
}
const ok = (text: string): CellState => ({ tone: 'ok', text })
const things = (id: string, rows: readonly (readonly [name: string, end: string, extra: string, state?: CellState])[], well: string): readonly Thing[] =>
  rows.map(([name, end, extra, state], i) => ({ id: `${id}${i}`, name, end, extra, state: state ?? ok(well) }))
const HOME = 'Działa', SHOP = 'Spakowane'
const KITS: Record<'a' | 'b', Kit> = {
  a: {
    kind: 'home', title: 'Urządzenia', find: 'Szukaj urządzenia', heads: ['Urządzenie', 'Stan', 'Ostatnio', 'Bateria'], act: 'Sprawdź teraz',
    many: (n) => plural(n, 'urządzenie', 'urządzenia', 'urządzeń'), none: 'Brak urządzeń', well: HOME, fine: (n) => plural(n, 'działające', 'działające', 'działających'),
    groups: [
      { id: 'salon', name: 'Salon', things: things('s', [['Lampa sufitowa', '09:41', ''], ['Lampka przy fotelu', '09:41', ''], ['Roleta', '09:38', ''], ['Termostat', '09:40', '84 %']], HOME) },
      { id: 'kuchnia', name: 'Kuchnia', things: things('k', [
        ['Czujnik zalania', '06:12', '–', { tone: 'bad', text: 'Nie odpowiada' }], ['Czujnik dymu', '09:40', '9 %', { tone: 'warn', text: 'Słaba bateria' }],
        ['Lampa nad stołem', '09:41', ''], ['Lampa nad blatem', '09:41', ''], ['Okap', '09:39', ''], ['Zmywarka', '09:41', ''], ['Lodówka', '09:41', ''], ['Piekarnik', '09:36', ''],
        ['Ekspres', '09:41', ''], ['Czujnik okna', '09:40', '71 %'], ['Termostat', '09:40', '66 %'], ['Gniazdko przy oknie', '09:41', ''],
      ], HOME) },
      { id: 'lazienka', name: 'Łazienka', things: things('l', [['Wentylator', '08:55', '', { tone: 'bad', text: 'Nie odpowiada' }]], HOME) },
      { id: 'garaz', name: 'Garaż', things: [] },
      { id: 'sypialnia', name: 'Sypialnia', things: things('y', [['Lampka nocna', '09:41', ''], ['Roleta', '09:38', ''], ['Termostat', '09:40', '78 %']], HOME) },
    ],
  },
  b: {
    kind: 'orders', title: 'Do spakowania', find: 'Szukaj rzeczy', heads: ['Rzecz', 'Stan', 'Ilość', 'Półka'], act: 'Oznacz jako spakowane',
    many: (n) => plural(n, 'rzecz', 'rzeczy', 'rzeczy'), none: 'Brak rzeczy', well: SHOP, fine: (n) => plural(n, 'spakowaną', 'spakowane', 'spakowanych'),
    groups: [
      { id: '1042', name: 'Zamówienie 1042', about: 'Jan Kos', things: things('a', [['Kubek emaliowany', '2', 'A-04'], ['Czajnik', '1', 'A-11'], ['Ręcznik kuchenny', '6', 'C-02']], SHOP) },
      { id: '1043', name: 'Zamówienie 1043', about: 'Ewa Sowa', things: things('b', [
        ['Lampa biurkowa', '1', 'B-07', { tone: 'bad', text: 'Brak' }], ['Żarówka E27', '4', 'B-09', { tone: 'warn', text: 'Tylko 2' }],
        ['Koc wełniany', '1', 'D-01'], ['Poduszka', '2', 'D-03'], ['Świeca', '6', 'C-14'], ['Taca drewniana', '1', 'A-08'], ['Miska', '4', 'A-02'], ['Talerz płytki', '6', 'A-01'],
        ['Talerz głęboki', '6', 'A-01'], ['Sztućce, komplet', '1', 'A-05'], ['Obrus', '1', 'C-03'], ['Wazon', '1', 'B-02'],
      ], SHOP) },
      { id: '1044', name: 'Zamówienie 1044', about: 'Marek Dudek', things: things('c', [['Drabina, 3 stopnie', '1', 'E-01', { tone: 'bad', text: 'Brak' }]], SHOP) },
      { id: '1045', name: 'Zamówienie 1045', about: 'Zofia Kruk', things: [] },
      { id: '1046', name: 'Zamówienie 1046', about: 'Piotr Wrona', things: things('e', [['Młotek', '1', 'E-05'], ['Taśma miernicza', '1', 'E-06']], SHOP) },
    ],
  },
}
const bad = (t: Thing) => t.state.tone === 'bad' || t.state.tone === 'warn'
/** What a folded group says about what it hides: the worst tone and how many. */
const stateOf = (g: Group, kit: Kit): CellState | undefined => {
  const wrong = g.things.filter(bad)
  if (!g.things.length) return undefined
  return wrong.length ? { tone: wrong.some((t) => t.state.tone === 'bad') ? 'bad' : 'warn', text: problems(wrong.length) } : ok(kit.well)
}

/** Arrows move over groups and rows alike. Right opens a group and left closes it, as in every tree. */
function useKeys(isOpen: (id: string) => boolean, flip: (id: string) => void) {
  return (e: KeyboardEvent<HTMLElement>) => {
    const all = [...e.currentTarget.querySelectorAll<HTMLElement>('[data-stop]')]
    const at = all.indexOf(document.activeElement as HTMLElement)
    const id = all[at]?.dataset.group
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); all[at + (e.key === 'ArrowDown' ? 1 : -1)]?.focus() }
    else if (id && ((e.key === 'ArrowRight' && !isOpen(id)) || (e.key === 'ArrowLeft' && isOpen(id)))) { e.preventDefault(); flip(id) }
  }
}

export function Groups({ v, p }: Props) {
  const kit = KITS[p === 'b' ? 'b' : 'a']
  const phone = usePhone()
  const [text, setText] = useState('')
  const [open, setOpen] = useState<ReadonlySet<string>>(new Set(v === 3 ? [] : [kit.groups[0].id]))
  const [picked, pick] = useState<string>()
  const [said, say] = useSaid()

  const wanted = text.trim().toLowerCase()
  const groups = wanted ? kit.groups.map((g) => ({ ...g, things: g.things.filter((t) => t.name.toLowerCase().includes(wanted)) })).filter((g) => g.things.length) : kit.groups
  // A search opens what it finds, and the groups go back to how they were after it.
  const isOpen = (id: string) => !!wanted || open.has(id)
  const flip = (id: string) => { if (wanted) return; const next = new Set(open); if (!next.delete(id)) next.add(id); setOpen(next) }
  const folds = kit.groups.filter((g) => (v === 3 ? g.things.some((t) => !bad(t)) : g.things.length))
  const none = open.size === 0
  const keys = useKeys(isOpen, flip)

  const thing = kit.groups.flatMap((g) => g.things.map((t) => ({ t, g }))).find(({ t }) => t.id === picked)
  const total = kit.groups.reduce((n, g) => n + g.things.length, 0)

  const row = (t: Thing) => (
    <tr key={t.id} data-selected={t.id === picked || undefined} onClick={() => pick(t.id)}>
      <td className="in">
        <button type="button" data-stop aria-current={t.id === picked || undefined}>{t.name}</button>
        {phone && <small>{[t.end, t.extra].filter((x) => x && x !== '–').join(' · ')}</small>}
      </td>
      <td data-state><Status tone={t.state.tone}>{t.state.text}</Status></td>
      {!phone && <><td data-end>{t.end}</td><td data-end>{t.extra || <span className="croft-none">–</span>}</td></>}
    </tr>
  )
  const head = (g: Group) => {
    const shown = isOpen(g.id), n = g.things.length
    const name = <span className="g-text" data-two={(phone && !!g.about) || undefined}><strong>{g.name}</strong><small>{[g.about, n > 0 && (v === 3 || !phone || g.about ? kit.many(n) : String(n))].filter(Boolean).join(', ')}</small></span>
    if (v === 3) {
      const rest = g.things.filter((t) => !bad(t)).length
      return (
        <tr className="g" data-fixed={!rest || !!wanted || undefined} onClick={() => rest && flip(g.id)}>
          <th scope="rowgroup" colSpan={phone ? 2 : 4}>
            <div>
              <span className="g-name">{name}</span>
              {n === 0 ? <span className="g-none">{kit.none}</span>
                : rest > 0 && !wanted && <button type="button" className="g-more" data-stop data-group={g.id} aria-expanded={shown} aria-label={`${g.name}: ${shown ? 'schowaj' : 'pokaż'} ${kit.fine(rest)}`} onClick={(e) => { e.stopPropagation(); flip(g.id) }}>{shown ? 'Schowaj' : 'Pokaż'} {kit.fine(rest)}</button>}
            </div>
          </th>
        </tr>
      )
    }
    const state = stateOf(g, kit)
    // No header stands above all the boxes of version 2, so an open one names its columns itself.
    const named = v === 2 && !phone && shown && n > 0
    return (
      <tr className="g" data-fixed={!n || undefined} data-open={(shown && n > 0) || undefined} onClick={() => n && flip(g.id)}>
        <th scope="rowgroup">
          {n ? <button type="button" className="g-name" data-stop data-group={g.id} aria-expanded={shown} onClick={(e) => { e.stopPropagation(); flip(g.id) }}><ChevronRight size={16} aria-hidden />{name}</button> : <span className="g-name" data-empty>{name}</span>}
        </th>
        <td data-state>{!n ? <span className="g-none">{kit.none}</span> : shown ? named && <small>{kit.heads[1]}</small> : state && <Status tone={state.tone}>{state.text}</Status>}</td>
        {!phone && [2, 3].map((i) => <td key={i} data-end>{named && <small>{kit.heads[i]}</small>}</td>)}
      </tr>
    )
  }
  const rows = (g: Group): ReactNode => (v === 3 ? [...g.things.filter(bad), ...(isOpen(g.id) ? g.things.filter((t) => !bad(t)) : [])] : isOpen(g.id) ? g.things : []).map(row)
  const cols = <colgroup><col className="c-name" /><col className="c-state" />{!phone && <><col className="c-end" /><col className="c-end" /></>}</colgroup>
  const heads = !phone && <thead><tr>{kit.heads.map((h, i) => <th key={h} scope="col" className={i ? undefined : 'in'} data-end={i > 1 || undefined}>{h}</th>)}</tr></thead>
  const look = `croft-grid groups${phone ? ' croft-lines' : ''}`

  return (
    <Win kind={kit.kind} here={1}>
      <Workbench title={kit.title} count={String(total)} search={{ label: kit.find, value: text, onChange: setText }}
        tools={phone ? undefined : <Button label={v === 3 ? (none ? `Pokaż ${p === 'b' ? 'spakowane' : 'działające'}` : `Schowaj ${p === 'b' ? 'spakowane' : 'działające'}`) : none ? 'Rozwiń wszystkie' : 'Zwiń wszystkie'} disabled={!!wanted && 'Szukanie pokazuje wszystko, co znalazło.'} onPress={() => setOpen(new Set(none ? folds.map((g) => g.id) : []))} />}
        detail={thing && (
          <Pane title={thing.t.name} status={<Status tone={thing.t.state.tone}>{thing.t.state.text}</Status>} onClose={() => pick(undefined)} actions={[{ label: kit.act, onPress: () => say(`${kit.act}: ${thing.t.name}.`) }]}>
            <div className="pane-facts"><Facts items={[[p === 'b' ? 'Zamówienie' : 'Pokój', thing.g.name], [kit.heads[2], thing.t.end], [kit.heads[3], thing.t.extra || '–']]} /></div>
          </Pane>
        )}>
        {groups.length === 0 ? <NoMatch onClear={() => setText('')} /> : v === 2 ? (
          <div className="boxes" onKeyDown={keys}>
            {groups.map((g) => <table key={g.id} className={look} aria-label={g.name}>{cols}<tbody>{head(g)}{rows(g)}</tbody></table>)}
          </div>
        ) : (
          <table className={look} aria-label={kit.title} onKeyDown={keys}>{cols}{heads}{groups.map((g) => <Fragment key={g.id}><tbody>{head(g)}{rows(g)}</tbody></Fragment>)}</table>
        )}
      </Workbench>
      {said}
    </Win>
  )
}
