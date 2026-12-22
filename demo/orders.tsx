import { Pencil } from 'lucide-react'
import { useState } from 'react'
import { CheckboxField, DataGrid, Form, Page, SelectField, useFilter, useSorted, Workbench, type CellState, type GridColumn } from '../src'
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
