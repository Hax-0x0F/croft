import { Pencil } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { CheckboxField, DataGrid, Form, NumberField, Page, RowsField, SelectField, TextField, useFilter, useSorted, Workbench, type CellState, type GridColumn, type RowErrors } from '../src'
import { go, NOW, upper, when } from './shared'

const FIRST = ['Anna', 'Jan', 'Łukasz', 'Żaneta', 'Katarzyna', 'Piotr', 'Małgorzata', 'Krzysztof', 'Agnieszka', 'Tomasz', 'Józef', 'Elżbieta', 'Paweł', 'Zofia', 'Michał', 'Wojciech', 'Grażyna', 'Stanisław', 'Dorota', 'Rafał']
// Surnames with one form for everybody, so that every pair reads well.
const LAST = ['Nowak', 'Kowalczyk', 'Wójcik', 'Woźniak', 'Mazur', 'Krawczyk', 'Kaczmarek', 'Król', 'Wieczorek', 'Wróbel', 'Dudek', 'Adamczyk', 'Pawlak', 'Sikora', 'Baran', 'Michalak', 'Szewczyk', 'Pietrzak', 'Marciniak', 'Bąk', 'Duda', 'Zając', 'Kubiak', 'Kołodziej', 'Włodarczyk']
/** 500 made-up customers, each name once. */
export const CUSTOMERS = LAST.flatMap((last) => FIRST.map((first) => `${first} ${last}`)).map((label, i) => ({ value: `c${i}`, label }))

const THINGS = ['Śruba', 'Nakrętka', 'Podkładka', 'Wkręt do drewna', 'Kołek rozporowy', 'Nit', 'Zawias', 'Uchwyt', 'Łożysko', 'Uszczelka', 'Opaska zaciskowa', 'Kątownik', 'Haczyk', 'Zatrzask', 'Sprężyna', 'Kółko meblowe', 'Kłódka', 'Żarówka', 'Gniazdko', 'Przełącznik']
const SIZES = ['4 mm', '5 mm', '6 mm', '8 mm', '10 mm', '12 mm', '14 mm', '16 mm', '18 mm', '20 mm', '22 mm', '25 mm', '30 mm', '35 mm', '40 mm', '45 mm', '50 mm', '60 mm', '70 mm', '80 mm', '90 mm', '100 mm', '120 mm', '150 mm', '200 mm']
/** 500 made-up products. */
export const PRODUCTS = THINGS.flatMap((thing) => SIZES.map((size) => `${thing} ${size}`)).map((label, i) => ({ value: `p${i}`, label }))

const DELIVERY = [{ value: 'post', label: 'Paczka' }, { value: 'locker', label: 'Automat' }, { value: 'self', label: 'Odbiór własny' }] as const
const STATES = { new: { tone: 'warn', label: 'Nowe', rank: 0 }, packed: { tone: 'busy', label: 'Pakowane', rank: 1 }, sent: { tone: 'ok', label: 'Wysłane', rank: 2 } } as const

type Order = { id: string; customer: string; state: keyof typeof STATES; at: Date; sum: number }
/** The customers of the filter: the first hundred. */
const BUYERS = CUSTOMERS.slice(0, 100)
const ORDERS: readonly Order[] = Array.from({ length: 240 }, (_, i) => ({
  id: `Z-${1240 - i}`, customer: BUYERS[(i * 37) % 100].value, state: (['new', 'packed', 'sent', 'sent'] as const)[i % 4],
  at: new Date(NOW.getTime() - i * 5_400_000), sum: 24 + ((i * 131) % 900),
}))
const nameOf = (id: string) => CUSTOMERS.find((c) => c.value === id)!.label
const COLUMNS: readonly GridColumn<Order>[] = [
  { header: 'Zamówienie', cell: (o) => o.id, code: true, phone: 'hide', sort: (o) => o.id },
  { header: 'Klient', cell: (o) => nameOf(o.customer), fill: true, phone: 'name', sort: (o) => nameOf(o.customer) },
  { header: 'Stan', cell: (o): CellState => ({ tone: STATES[o.state].tone, text: STATES[o.state].label }), phone: 'end', sort: (o) => STATES[o.state].rank },
  { header: 'Kiedy', cell: (o) => upper(when(o.at)), numeric: true, sort: (o) => o.at.getTime() },
  { header: 'Kwota', cell: (o) => `${o.sum} zł`, numeric: true, sort: (o) => o.sum },
]

/** A list with a filter of 100 values, which has a search, beside one of three. */
export function Orders() {
  const customer = useFilter({ label: 'Klient', all: 'Wszyscy klienci', options: BUYERS })
  const state = useFilter({ label: 'Stan', all: 'Każdy stan', options: (['new', 'packed', 'sent'] as const).map((value) => ({ value, label: STATES[value].label })) })
  const sorted = useSorted(ORDERS.filter((o) => customer.has(o.customer) && state.has(o.state)), COLUMNS, { by: 'Kiedy', down: true })
  return (
    <Workbench title="Zamówienia" count={String(sorted.rows.length)} back={{ href: '#/catalog', label: 'Komponenty' }} filters={[customer, state]}
      add={{ label: 'Zmień ostatnie', icon: <Pencil size={16} aria-hidden />, href: '#/catalog/order' }}>
      <DataGrid label="Zamówienia" {...sorted} columns={COLUMNS} rowKey={(o) => o.id} onSelect={() => go('#/catalog/order')} empty="Żadne zamówienie nie pasuje do filtrów." />
    </Workbench>
  )
}

/** A form with one value of 500, several of 500 and a short list, which looks as it did. */
export function OrderForm() {
  const [first] = useState({ customer: 'c2', products: ['p0', 'p26', 'p203'] as readonly string[], delivery: 'post' as (typeof DELIVERY)[number]['value'] })
  const [draft, setDraft] = useState(first)
  const [gifts, setGifts] = useState<readonly string[]>([])
  // A customer who owes money cannot order, so that a list of one value has an error too.
  const owes = draft.customer === 'c4'
  const none = !draft.products.length
  return (
    <Page title="Zamówienie Z-1240" back={{ href: '#/catalog/orders', label: 'Zamówienia' }}>
      <Form submit="Zapisz" cancelHref="#/catalog/orders" changed={gifts.length > 0 || JSON.stringify(draft) !== JSON.stringify(first)}
        onSubmit={() => { if (!owes && !none) { setDraft(first); setGifts([]); go('#/catalog/orders') } }}>
        <SelectField label="Klient" value={draft.customer} onChange={(customer) => setDraft({ ...draft, customer })} options={CUSTOMERS} error={owes ? 'Ten klient ma niezapłaconą fakturę. Wybierz innego.' : undefined} />
        <CheckboxField label="Produkty" values={draft.products} onChange={(products) => setDraft({ ...draft, products })} options={PRODUCTS} error={none ? 'Wybierz co najmniej jeden produkt.' : undefined} />
        <CheckboxField label="Gratisy" optional values={gifts} onChange={setGifts} options={PRODUCTS} />
        <SelectField label="Dostawa" value={draft.delivery} onChange={(delivery) => setDraft({ ...draft, delivery })} options={DELIVERY} />
      </Form>
    </Page>
  )
}

type Item = { id: string; name: string; qty: number | undefined; price: number | undefined }
/** Made-up things for a village fair. */
const ITEMS: readonly Item[] = ([
  ['Namiot 3 × 6 m', 2, 450], ['Stół składany', 8, 35], ['Ławka', 16, 20], ['Obrus papierowy, rolka', 4, 28], ['Przedłużacz 25 m', 3, 40], ['Lampki, 10 m', 6, 32],
  ['Głośnik', 2, 120], ['Mikrofon', 1, 60], ['Kosz na śmieci', 5, 18], ['Termos 5 l', 4, 45], ['Kubki papierowe, 100 sztuk', 3, 22.5], ['Worki 120 l', 2, 15],
] as const).map(([name, qty, price], i) => ({ id: `i${i}`, name, qty, price }))
const money = (n: number) => `${n.toLocaleString('pl-PL', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 })}\u00a0zł`
const cost = (i: Item) => (i.qty ?? 0) * (i.price ?? 0)
let added = 0
const wrongIn = (i: Item): RowErrors<Item> => ({
  name: i.name.trim() ? undefined : 'Wpisz rzecz.',
  qty: i.qty === undefined ? 'Wpisz ilość.' : undefined,
  price: i.price === undefined ? 'Wpisz cenę.' : undefined,
})

/** An order with rows that repeat: none, one, three or twelve of them at the start. The store has 12 benches, which
 *  only the server knows: it says so a moment after "Zapisz". */
export function FestOrder({ count = '3' }: { count?: string }) {
  const [first] = useState<readonly Item[]>(() => ITEMS.slice(0, Number(count)))
  const [items, setItems] = useState(first)
  const [delivery, setDelivery] = useState<'fri' | 'sat'>('fri')
  const [busy, setBusy] = useState(false)
  // The answer belongs to the row as it was sent: a changed row is a new object.
  const [refused, setRefused] = useState<Item>()
  const answer = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(answer.current), [])
  const send = () => {
    if (!items.length) return
    setBusy(true)
    answer.current = setTimeout(() => {
      setBusy(false)
      const many = items.find((i) => i.name.trim() === 'Ławka' && (i.qty ?? 0) > 12)
      setRefused(many)
      if (!many) go('#/catalog')
    }, 600)
  }
  return (
    <Page title="Zamówienie na festyn" back={{ href: '#/catalog', label: 'Komponenty' }}>
      <Form submit="Zapisz zamówienie" cancelHref="#/catalog" changed={delivery !== 'fri' || JSON.stringify(items) !== JSON.stringify(first)} busy={busy} onSubmit={send}>
        <SelectField label="Dostawa" value={delivery} onChange={setDelivery} options={[{ value: 'fri', label: 'Piątek, 25 grudnia, rano' }, { value: 'sat', label: 'Sobota, 26 grudnia, rano' }]} />
        <RowsField
          label="Pozycje" add="Dodaj pozycję" rows={items} onChange={setItems} rowKey={(i) => i.id}
          blank={() => ({ id: `new${added++}`, name: '', qty: undefined, price: undefined })}
          text={(i) => ({ name: i.name, about: `${i.qty ?? '–'} × ${i.price === undefined ? '–' : money(i.price)}`, value: money(cost(i)) })}
          sum={(all) => money(all.reduce((sum, i) => sum + cost(i), 0))}
          check={(i) => ({ ...wrongIn(i), ...(i === refused && { qty: 'W magazynie jest 12 ławek.' }) })}
          error={items.length ? undefined : 'Dodaj co najmniej jedną pozycję.'}
          fields={(i, set, error) => (
            <>
              <TextField label="Rzecz" value={i.name} onChange={(name) => set({ name })} error={error.name} />
              <NumberField label="Ilość" unit="szt." min={1} whole value={i.qty} onChange={(qty) => set({ qty })} error={error.qty} />
              <NumberField label="Cena" unit="zł" min={0} value={i.price} onChange={(price) => set({ price })} error={error.price} />
            </>
          )}
        />
      </Form>
    </Page>
  )
}
