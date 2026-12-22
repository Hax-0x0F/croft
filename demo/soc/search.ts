// What the search of the whole panel finds in the mock-up: clients, devices and settings pages.
import type { SearchEntry } from '../../src'
import { BLACKBOXES, CLIENTS, clientName } from './data'
import { DEVICES } from './network'

export const ENTRIES: SearchEntry[] = [
  ...CLIENTS.map((c) => ({ kind: 'Zakłady', name: c.name, note: `${c.group}, ${c.code}`, href: `#/clients/${c.id}` })),
  ...BLACKBOXES.map((b) => ({ kind: 'Urządzenia', name: b.id, note: `${clientName(b.client)}, ${b.address}`, href: `#/blackboxes/${b.id}` })),
  // The network of one client. Its blackbox is in the list above.
  ...DEVICES.filter((d) => d.id !== 'net' && d.id !== 'bb').map((d) => ({ kind: 'Urządzenia', name: d.name, note: `${d.kind}, ${d.address}`, href: `#/map/${d.id}` })),
  { kind: 'Ustawienia', name: 'Wygląd', note: 'Motyw jasny i ciemny', href: '#/look' },
  { kind: 'Ustawienia', name: 'Grupy zakładów', href: '#/groups' },
]
