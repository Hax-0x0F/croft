// Compiled by `pnpm typecheck`, never run: each line below must stay a type error.
import { formats } from '../src'
import { Button, CheckboxField, ChoiceField, Code, Comments, Conflict, ConfirmButton, CroftProvider, DataGrid, DataTable, DateTimeField, DateTimeRangeField, EditPane, Empty, FileField, Form, MapDevice, MapLink, MapNode, Message, Meter, NumberField, Page, Pane, Row, RowsField, Select, SelectField, Shell, SignIn, Switch, TimeField, Timeline, Workbench, useFilter, useParts, useSorted, type Edit, type TableColumns } from '../src'

const c = { header: 'A', cell: (r: string) => r }
const n = { href: '#', label: 'A', icon: null }
const big = { label: 'A', value: '1' }
const provider = { name: 'A', onPress: () => {} }
const user = { id: 'a', name: 'A' }
const pane = { title: 'A', onClose: () => {}, children: null }
const note = { title: 'A', field: 'A', confirm: 'A', onConfirm: () => {} }
const question = { title: 'A', detail: 'A', confirm: 'A', onConfirm: () => {} }
const save = { changes: 1, onSave: () => {}, onDiscard: () => {} }
const search = { label: 'A', value: '', onChange: () => {} }
const node = { at: [0, 0], label: 'A', icon: null, state: 'A', selected: false, onSelect: () => {} } as const
const table = { label: 'T', rows: ['a'], rowKey: (r: string) => r }
const fields = { draft: { a: '', b: '' }, changes: {}, changed: false, set: () => {}, clashes: {}, settle: () => {}, discard: () => {} }
/** A thing with a field that may be missing, and the names that `Conflict` needs for it. */
declare const both: Edit<{ a: string; due?: Date }>
const by = { who: 'A', at: new Date() }
const name = { label: 'A', text: (a: string) => a }
const day = { label: 'B', text: (due: Date | undefined) => String(due) }
/** All that a list of rows needs. Each case below leaves one of them out or gets it wrong. */
const list = {
  label: 'A', add: 'A', rows: [{ id: 'a', name: 'A' }], onChange: () => {}, rowKey: (r: { id: string }) => r.id, blank: () => ({ id: 'b', name: '' }),
  text: (r: { name: string }) => ({ name: r.name }), sum: false as const, check: () => ({}), fields: () => null,
}
const { text: _text, ...noText } = list
const { sum: _sum, ...noSum } = list
const { check: _check, ...noCheck } = list
const { fields: _fields, ...noFields } = list
const { add: _add, ...noAdd } = list

// Not an error: each thing that a session can be.
export const sessions = [{ user }, { user, ends: new Date(), onStay: () => {} }, { user, ended: { onNotMe: () => {}, onSubmit: () => {}, onPasskey: () => {} } }, { user, ended: { onNotMe: () => {}, provider } }]
  .map((session) => <Shell name="A" current="#" nav={[n]} session={session}>A</Shell>)

// Not an error: every field has a name and writes its value, also one that may be missing.
export const clash = <Conflict edit={both} by={by} fields={{ a: name, due: day }} />

// Not an error: the two ways to sign in.
export const doors = [<SignIn name="A" provider={provider} />, <SignIn name="A" onSubmit={() => {}} onPasskey={() => {}} />]

// Not an error: the base of the cases below is complete.
export const whole = <RowsField {...list} />

// Not an error: a table with a search and a download of its own, and one that the page narrows.
export const narrowed = [
  <DataTable {...table} columns={[c]} empty={{ title: 'A' }} search={search} download={{ all: 1, shown: 1, onDownload: () => {} }} />,
  <DataTable {...table} columns={[c]} empty={{ title: 'A' }} onClearFilters={() => {}} />,
]

// Not an error: columns that stand on their own, with the name of their type, also in `useSorted`.
const columns: TableColumns<string> = [{ header: 'A', cell: (r) => r, sort: (r) => r }, { header: 'B', cell: (r) => r.length, href: (r) => `#/${r}` }]
export function Sorted() {
  const sorted = useSorted(['a'], columns, { by: 'A' })
  return <DataTable {...table} {...sorted} columns={columns} empty={{ title: 'A' }} />
}
// @ts-expect-error six columns that stand on their own
export const six: TableColumns<string> = [c, c, c, c, c, c]
// @ts-expect-error the link of the first column is rowHref, also in columns that stand on their own
export const linked: TableColumns<string> = [{ ...c, href: () => '#' }]

// Not an error: a list in parts, also with an order that stays in the address, and its bar of ticked rows.
export function InParts() {
  const order = useSorted(undefined, [c], { by: 'A' })
  const list = useParts({ view: { by: order.sort.by }, failed: 'A', load: async () => ({ rows: ['a'] }) })
  // "All that match" has no keys, so an action handles both.
  const keys = list.picked.all ? list.picked.except : list.picked.keys
  return (
    <Workbench title="A" count={list.count} selection={{ of: list, actions: keys.size }}>
      <DataGrid label="A" columns={[c]} parts={list} rowKey={table.rowKey} onSelect={() => {}} empty="A" checkable sort={order.sort} onSort={order.onSort} />
      <DataTable label="A" columns={[c]} parts={list} rowKey={table.rowKey} empty={{ title: 'A' }} sort={order.sort} onSort={order.onSort} />
    </Workbench>
  )
}
export function BrokenParts() {
  const list = useParts({ view: 'a', failed: 'A', load: async () => ({ rows: ['a'] }) })
  const sorted = useSorted(['a'], [c], { by: 'A' })
  return [
    // @ts-expect-error what is ticked may be all that match, which has no keys
    list.picked.keys,
    // @ts-expect-error a list in parts is sorted by the server, not by `useSorted`
    <DataGrid label="A" columns={[c]} {...sorted} parts={list} rowKey={table.rowKey} onSelect={() => {}} empty="A" />,
    // @ts-expect-error the same for a table
    <DataTable {...table} columns={[c]} parts={list} empty={{ title: 'A' }} />,
    // @ts-expect-error what is ticked in a list in parts is in `parts.picked`
    <DataGrid label="A" columns={[c]} parts={list} rowKey={table.rowKey} onSelect={() => {}} empty="A" checked={new Set<string>()} />,
    // @ts-expect-error a list in parts counts its ticked rows itself
    <Workbench title="A" selection={{ of: list, count: 1, onClear: () => {}, actions: null }}>A</Workbench>,
    // @ts-expect-error a list in parts comes from useParts
    <DataGrid label="A" columns={[c]} parts={{ rows: ['a'] }} rowKey={table.rowKey} onSelect={() => {}} empty="A" />,
    // @ts-expect-error a view is made of values that can be written down
    useParts({ view: new Set(['a']), failed: 'A', load: async () => ({ rows: ['a'] }) }),
  ]
}

export const broken = [
  // @ts-expect-error every field that a person can change has a name, or the dialog could not ask about it
  <Conflict edit={both} by={by} fields={{ a: name }} />,
  // @ts-expect-error the text of a value of a field that may be missing handles that
  <Conflict edit={both} by={by} fields={{ a: name, due: { label: 'B', text: (due: Date) => due.toISOString() } }} />,
  // @ts-expect-error a value is written by the app, and not guessed from a key such as "c2"
  <Conflict edit={both} by={by} fields={{ a: { label: 'A' }, due: day }} />,
  // @ts-expect-error a field that the thing does not have
  <Conflict edit={both} by={by} fields={{ a: name, due: day, b: name }} />,
  // @ts-expect-error the dialog says when the other person saved
  <Conflict edit={both} by={{ who: 'A' }} fields={{ a: name, due: day }} />,
  // @ts-expect-error and who
  <Conflict edit={both} fields={{ a: name, due: day }} />,
  // @ts-expect-error no className
  <Button label="A" onPress={() => {}} className="x" />,
  // @ts-expect-error a button cannot claim to be primary
  <Button label="A" onPress={() => {}} kind="primary" />,
  // @ts-expect-error a button that cannot be used says why
  <Button label="A" onPress={() => {}} disabled />,
  // @ts-expect-error the same when a condition switches it off
  <Button label="A" onPress={() => {}} disabled={Math.random() > 0.5} />,
  // @ts-expect-error the same for a switch
  <Switch label="A" checked onChange={() => {}} disabled />,
  // @ts-expect-error the same for an action beside an entry
  <Pane {...pane} actions={[{ label: 'A', disabled: true, note }]} />,
  // @ts-expect-error a table needs an empty state
  <DataTable {...table} columns={[c]} />,
  // @ts-expect-error six columns
  <DataTable {...table} columns={[c, c, c, c, c, c]} empty={{ title: 'A' }} />,
  // @ts-expect-error six destinations
  <Shell name="A" current="#" nav={[n, n, n, n, n, n]}>A</Shell>,
  // @ts-expect-error what the search finds leads somewhere
  <Shell name="A" current="#" nav={[n]} search={[{ kind: 'A', name: 'A' }]}>A</Shell>,
  // @ts-expect-error a grid that shows an order must also let the person change it
  <DataGrid {...table} columns={[c]} onSelect={() => {}} empty="A" sort={{ by: 'A' }} />,
  // @ts-expect-error a value or a control, not both
  <Row label="A" value="1" control={null} />,
  // @ts-expect-error a row that opens something has no tip: a button cannot lie in a link
  <Row label="A" href="#" tip="A" />,
  // @ts-expect-error the first sentence says whether it is about a state
  <Page state={{ title: 'A' }}>A</Page>,
  // @ts-expect-error a title or a state, not both
  <Page title="A" state={{ tone: 'ok', title: 'A' }}>A</Page>,
  // @ts-expect-error four numbers
  <Page title="A" highlights={[big, big, big, big]}>A</Page>,
  // @ts-expect-error the width of a page follows from its content
  <Page title="A" width="wide">A</Page>,
  // @ts-expect-error actions are data, so that the library can keep them in one row
  <Pane {...pane} actions={<Button label="A" onPress={() => {}} />} />,
  // @ts-expect-error an action runs or first asks for a reason, not both
  <Pane {...pane} actions={[{ label: 'A', onPress: () => {}, note }]} />,
  // @ts-expect-error a question says whether its answer destroys something
  <ConfirmButton label="A" {...question} />,
  // @ts-expect-error the same beside an entry
  <Pane {...pane} actions={[{ label: 'A', question }]} />,
  // @ts-expect-error the place decides whether a choice is a filter
  <Select label="A" value="a" onChange={() => {}} options={[]} kind="filter" />,
  // @ts-expect-error the app says from what share a meter is a problem, or that it never is
  <Meter label="A" value={97} max={100} text="97 %" />,
  // @ts-expect-error a map does not say that a device works unless the app said so
  <MapNode {...node} />,
  // @ts-expect-error the same for a connection
  <MapLink from={[0, 0]} to={[1, 1]} />,
  // @ts-expect-error the app says whether the device works now
  <MapDevice at={[0, 0]} heading={0} label="A" />,
  // @ts-expect-error a page of settings is saved from its bar, so it has no other main button
  <Page title="A" save={save} action={{ label: 'A', onPress: () => {} }}>A</Page>,
  // @ts-expect-error a form says whether something would be lost
  <Form submit="A" cancelHref="#" onSubmit={() => {}}>A</Form>,
  // @ts-expect-error the same for fields in the right column
  <EditPane title="A" onSave={() => {}} onClose={() => {}}>A</EditPane>,
  // @ts-expect-error why a send failed is a sentence, which the library draws in its one place
  <Form submit="A" cancelHref="#" changed onSubmit={() => {}} error={<b>A</b>}>A</Form>,
  // @ts-expect-error the same for fields in the right column
  <EditPane title="A" changed onSave={() => {}} onClose={() => {}} error={new Error('A')}>A</EditPane>,
  // @ts-expect-error fields kept by useEdit give only what changed, so a save cannot ask for the whole thing
  <EditPane title="A" edit={fields} onSave={(all: { a: string; b: string }) => all} onClose={() => {}}>A</EditPane>,
  // @ts-expect-error the fields say themselves whether something changed
  <EditPane title="A" edit={fields} changed onSave={() => {}} onClose={() => {}}>A</EditPane>,
  // @ts-expect-error a table that shows an order must also let the person change it
  <DataTable {...table} columns={[c]} empty={{ title: 'A' }} sort={{ by: 'A' }} />,
  // @ts-expect-error a table with filters clears them itself, so all that hides its rows stands in its row
  <DataTable {...table} columns={[c]} empty={{ title: 'A' }} filters={[]} onClearFilters={() => {}} />,
  // @ts-expect-error the same with a search
  <DataTable {...table} columns={[c]} empty={{ title: 'A' }} search={search} onClearFilters={() => {}} />,
  // @ts-expect-error without a search or filters a table has no row, and the export of a page stands in its head
  <DataTable {...table} columns={[c]} empty={{ title: 'A' }} download={{ all: 1, shown: 1, onDownload: () => {} }} />,
  // @ts-expect-error a search shows what it holds and says what changes it, so that it cannot hide rows unseen
  <DataTable {...table} columns={[c]} empty={{ title: 'A' }} search={{ label: 'A', value: 'a' }} />,
  // @ts-expect-error a filter is one that the library draws, not a control of the app
  <DataTable {...table} columns={[c]} empty={{ title: 'A' }} filters={[<Switch label="A" checked onChange={() => {}} />]} />,
  // @ts-expect-error all done is a calm sentence, with nothing to press
  <Empty done title="A" action={{ label: 'A', onPress: () => {} }} />,
  // @ts-expect-error the app says whether what happened was good or bad
  <Timeline items={[{ text: 'A', when: 'A' }]} />,
  // @ts-expect-error an app does not write why signing in failed: it could reveal who has an account
  <SignIn name="A" onSubmit={() => {}} problem="No such email" />,
  // @ts-expect-error a person signs in with an e-mail or a user name
  <SignIn name="A" onSubmit={() => {}} login="phone" />,
  // @ts-expect-error a panel signs people in with a password or through a provider, not a mix that nobody drew
  <SignIn name="A" provider={provider} onSubmit={() => {}} />,
  // @ts-expect-error the same with a passkey
  <SignIn name="A" provider={provider} onPasskey={() => {}} />,
  // @ts-expect-error a password form says what it does with the password
  <SignIn name="A" />,
  // @ts-expect-error a provider has a name, for its button and its sentences
  <SignIn name="A" provider={{ onPress: () => {} }} />,
  // @ts-expect-error a session that is about to end can be made longer (WCAG 2.2.1)
  <Shell name="A" current="#" nav={[n]} session={{ user, ends: new Date() }}>A</Shell>,
  // @ts-expect-error a session is about to end or over, not both
  <Shell name="A" current="#" nav={[n]} session={{ user, ends: new Date(), onStay: () => {}, ended: { onNotMe: () => {}, onSubmit: () => {} } }}>A</Shell>,
  // @ts-expect-error the library has to know who is signed in, to tell another person apart
  <Shell name="A" current="#" nav={[n]} session={{ ended: { onNotMe: () => {}, onSubmit: () => {} } }}>A</Shell>,
  // @ts-expect-error after the end a person can sign in
  <Shell name="A" current="#" nav={[n]} session={{ user, ended: { onNotMe: () => {} } }}>A</Shell>,
  // @ts-expect-error the app says what happens on "This is not me"
  <Shell name="A" current="#" nav={[n]} session={{ user, ended: { onSubmit: () => {} } }}>A</Shell>,
  // @ts-expect-error the same with a provider
  <Shell name="A" current="#" nav={[n]} session={{ user, ended: { provider } }}>A</Shell>,
  // @ts-expect-error the box signs in only the person of the session: no name beside the password
  <Shell name="A" current="#" nav={[n]} session={{ user, ended: { onNotMe: () => {}, onSubmit: (_password: string, _who: string) => {} } }}>A</Shell>,
  // @ts-expect-error the same for a passkey
  <Shell name="A" current="#" nav={[n]} session={{ user, ended: { onNotMe: () => {}, onSubmit: () => {}, onPasskey: (_other: boolean) => {} } }}>A</Shell>,
  // @ts-expect-error with a password or through a provider, not a mix
  <Shell name="A" current="#" nav={[n]} session={{ user, ended: { onNotMe: () => {}, provider, onSubmit: () => {} } }}>A</Shell>,
  // @ts-expect-error the same with a passkey
  <Shell name="A" current="#" nav={[n]} session={{ user, ended: { onNotMe: () => {}, provider, onPasskey: () => {} } }}>A</Shell>,
  // @ts-expect-error on a phone only the icon of this button stays
  <Workbench title="A" add={{ label: 'A', href: '#' }}>A</Workbench>,
  // @ts-expect-error something that failed to load can be tried again
  <DataTable {...table} columns={[c]} empty={{ title: 'A' }} failed={{ text: 'A' }} />,
  // @ts-expect-error the app says in what language it speaks
  <CroftProvider>A</CroftProvider>,
  // @ts-expect-error a cell is a value or a state, not an element
  <DataTable {...table} columns={[{ header: 'A', cell: (r: string) => <b>{r}</b> }]} empty={{ title: 'A' }} />,
  // @ts-expect-error the same in a grid
  <DataGrid {...table} columns={[{ header: 'A', cell: (r: string) => <b>{r}</b> }]} onSelect={() => {}} empty="A" />,
  // @ts-expect-error one value in a cell, not a list
  <DataTable {...table} columns={[{ header: 'A', cell: (r: string) => [r, r] }]} empty={{ title: 'A' }} />,
  // @ts-expect-error the same in a grid
  <DataGrid {...table} columns={[{ header: 'A', cell: (r: string) => [r, r] }]} onSelect={() => {}} empty="A" />,
  // @ts-expect-error a cell has no second line
  <DataTable {...table} columns={[{ ...c, note: (r: string) => r }]} empty={{ title: 'A' }} />,
  // @ts-expect-error the link of the first column is rowHref
  <DataTable {...table} columns={[{ ...c, href: () => '#' }]} empty={{ title: 'A' }} />,
  // @ts-expect-error an hour of the day is text such as "09:30", not a moment
  <TimeField label="A" value={new Date()} onChange={() => {}} />,
  // @ts-expect-error a range has both of its ends
  <DateTimeRangeField label="A" value={{ from: new Date() }} onChange={() => {}} today={new Date()} />,
  // @ts-expect-error each choice says what it means, or it belongs in SelectField
  <ChoiceField label="A" value="a" onChange={() => {}} options={[{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }]} />,
  // @ts-expect-error one choice is no choice
  <ChoiceField label="A" value="a" onChange={() => {}} options={[{ value: 'a', label: 'A', note: 'A' }]} />,
  // @ts-expect-error six choices with sentences are too many to compare
  <ChoiceField label="A" value="a" onChange={() => {}} options={[{ value: 'a', label: 'A', note: 'A' }, { value: 'b', label: 'B', note: 'B' }, { value: 'c', label: 'C', note: 'C' }, { value: 'd', label: 'D', note: 'D' }, { value: 'e', label: 'E', note: 'E' }, { value: 'f', label: 'F', note: 'F' }]} />,
  // @ts-expect-error the library decides by the names whether they are joined fields or a list
  <ChoiceField label="A" value="a" onChange={() => {}} options={[{ value: 'a', label: 'A', note: 'A' }, { value: 'b', label: 'B', note: 'B' }]} list />,
  // @ts-expect-error a number stands with its unit
  <NumberField label="A" value={1} onChange={() => {}} />,
  // @ts-expect-error a list always has a value, so it cannot be empty
  <SelectField label="A" optional value="a" onChange={() => {}} options={[]} />,
  // @ts-expect-error the calendar needs to know what today is
  <DateTimeField label="A" value={undefined} onChange={() => {}} />,
  // @ts-expect-error the library decides by the number of options whether a list has a search
  <SelectField label="A" value="a" onChange={() => {}} options={[]} search />,
  // @ts-expect-error the same for several values
  <CheckboxField label="A" values={[]} onChange={() => {}} options={[]} search={false} />,
  // @ts-expect-error the same for a choice on its own
  <Select label="A" value="a" onChange={() => {}} options={[]} search />,
  // @ts-expect-error the same for a filter
  () => useFilter({ label: 'A', all: 'A', options: [], search: true }),
  // @ts-expect-error the app says how a row reads as text
  <RowsField {...noText} />,
  // @ts-expect-error the app says whether the rows add up, with `false` when they do not
  <RowsField {...noSum} />,
  // @ts-expect-error the app says what is wrong in a row
  <RowsField {...noCheck} />,
  // @ts-expect-error the app gives the fields of a row
  <RowsField {...noFields} />,
  // @ts-expect-error the app gives the word of the button that adds a row
  <RowsField {...noAdd} />,
  // @ts-expect-error a row reads as text, not as an element
  <RowsField {...list} text={() => ({ name: <b>A</b> })} />,
  // @ts-expect-error what is wrong stands under a field of the row
  <RowsField {...list} check={() => ({ nope: 'A' })} />,
  // @ts-expect-error the fields change only what a row holds
  <RowsField {...list} fields={(_row, set) => <Button label="A" onPress={() => set({ nope: 'A' })} />} />,
  // @ts-expect-error a test that worked has nothing to press
  <Message tone="ok" action={{ label: 'A', onPress: () => {} }}>A</Message>,
  // @ts-expect-error people do not carry a number elsewhere, so it has no copy button
  <Code copy="A">{42}</Code>,
  // @ts-expect-error a copy button says what it copies
  <Code copy>A</Code>,
  // @ts-expect-error a key is copied without showing it, so it says what it is
  <Code secret>A</Code>,
  // @ts-expect-error a number is not a key
  <Code secret>{42}</Code>,
  // @ts-expect-error an export says how many rows the list has in all, and shows now
  <Page title="A" download={{ all: 1, onDownload: () => {} }}>A</Page>,
  // @ts-expect-error and the app makes the file
  <Workbench title="A" download={{ all: 1, shown: 1 }}>A</Workbench>,
  // @ts-expect-error a file field says which kinds it takes
  <FileField label="A" maxMB={1} files={[]} onAdd={() => {}} />,
  // @ts-expect-error and how large a file may be
  <FileField label="A" kinds={['.pdf']} files={[]} onAdd={() => {}} />,
  // @ts-expect-error a kind is an ending of a name, with its dot
  <FileField label="A" kinds={['pdf']} maxMB={1} files={[]} onAdd={() => {}} />,
  // @ts-expect-error a file that failed says why, and can be sent again
  <FileField label="A" kinds={['.pdf']} maxMB={1} onAdd={() => {}} files={[{ id: '1', name: 'A', size: 1, onRemove: () => {}, state: 'failed', error: 'A' }]} />,
  // @ts-expect-error the app has no say on how a long text is cut
  <DataTable {...table} columns={[{ header: 'A', cell: (r) => r, wrap: true }]} empty={{ title: 'A' }} />,
  // @ts-expect-error a starting width is a number of pixels
  <DataGrid {...table} columns={[{ header: 'A', cell: (r: string) => r, width: '120px' }]} onSelect={() => {}} empty="A" />,
  // @ts-expect-error the column with `fill` takes what is left, so it has no width
  <DataGrid {...table} columns={[{ header: 'A', cell: (r: string) => r, fill: true, width: 120 }]} onSelect={() => {}} empty="A" />,
  // @ts-expect-error the least width is the library's
  <DataGrid {...table} columns={[{ header: 'A', cell: (r: string) => r, minWidth: 40 }]} onSelect={() => {}} empty="A" />,
  // @ts-expect-error the same for a column of a queue
  <DataGrid label="A" rows={['a']} rowKey={(r) => r} onSelect={() => {}} empty="A" columns={[{ header: 'A', cell: (r) => r, cut: false }]} />,
  // @ts-expect-error a name in the menu is text, which the library can cut and show whole
  <Shell name="A" current="#" nav={[{ href: '#', label: <b>A</b>, icon: null }]}>A</Shell>,
  // @ts-expect-error a time is a moment, which the library writes, not a text of the app
  <Timeline items={[{ text: 'A', when: 'dziś, 09:10', tone: 'ok' }]} />,
  // @ts-expect-error the same for a comment
  <Comments items={[{ who: 'A', when: '5 min temu', text: 'A' }]} draft="" onDraft={() => {}} onAdd={() => {}} />,
  // @ts-expect-error the same for the time of the data on screen
  <Shell name="A" current="#" nav={[n]} lost={{ since: '09:42', onRetry: () => {} }}>A</Shell>,
  // @ts-expect-error a cell takes a moment as a date, not as a text
  <DataTable {...table} columns={[{ header: 'A', cell: () => ({ at: '2026-12-22' }) }]} empty={{ title: 'A' }} />,
  // @ts-expect-error a day alone has no zone to name
  <Timeline items={[{ text: 'A', when: { at: new Date(), day: true, zone: 'Europe/London' }, tone: 'ok' }]} />,
  // @ts-expect-error Polish has a form of its own after 5
  () => formats('pl').count(5, { pl: { one: 'plik', few: 'pliki', other: 'pliku' } }),
  // @ts-expect-error and one for a part, such as 1,5
  () => formats('pl').count(5, { pl: { one: 'plik', few: 'pliki', many: 'plików' } }),
  // @ts-expect-error English has one form for one and one for the rest
  () => formats('en').count(5, { en: { one: 'file' } }),
  // @ts-expect-error forms are those of a language that the library has
  () => formats('pl').count(5, {}),
]
