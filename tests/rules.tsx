// Compiled by `pnpm typecheck`, never run: each line below must stay a type error.
import { Button, DataGrid, DataTable, Page, Row, Shell } from '../src'

const c = { header: 'A', cell: (r: string) => r }
const n = { href: '#', label: 'A', icon: null }
const table = { label: 'T', rows: ['a'], rowKey: (r: string) => r }

export const broken = [
  // @ts-expect-error no className
  <Button label="A" onPress={() => {}} className="x" />,
  // @ts-expect-error a button cannot claim to be primary
  <Button label="A" onPress={() => {}} kind="primary" />,
  // @ts-expect-error a table needs an empty state
  <DataTable {...table} columns={[c]} />,
  // @ts-expect-error six columns
  <DataTable {...table} columns={[c, c, c, c, c, c]} empty={{ title: 'A' }} />,
  // @ts-expect-error six destinations
  <Shell name="A" current="#" nav={[n, n, n, n, n, n]}>A</Shell>,
  // @ts-expect-error a grid that shows an order must also let the person change it
  <DataGrid {...table} columns={[c]} onSelect={() => {}} empty="A" sort={{ by: 'A' }} />,
  // @ts-expect-error a value or a control, not both
  <Row label="A" value="1" control={null} />,
  // @ts-expect-error a title or a state, not both
  <Page title="A" state={{ tone: 'ok', title: 'A' }}>A</Page>,
]
