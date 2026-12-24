import { createContext, useCallback, useContext, useMemo, useSyncExternalStore, type ReactNode } from 'react'

/** Where the view of a list is kept: its filters, order, search and open entry, as one query string without "?".
 *  `searchAddress` and `hashAddress` are ready. An app with a router gives these functions of its own. */
export type Address = {
  read: () => string
  /** Calls `changed` whenever `read` can say something else, and returns the way to stop. */
  subscribe: (changed: () => void) => () => void
  /** Changes the current step of the history. */
  replace: (query: string) => void
  /** Adds a step, so that Back undoes it. */
  push: (query: string) => void
  /** Goes back, when `push` added the current step over exactly `under`, and says whether it did. Without it, closing
   *  the open entry changes the current step. */
  back?: (under: string) => boolean
}

const tidy = (query: string) => new URLSearchParams(query).toString()

function browserAddress(raw: () => string, href: (query: string) => string): Address {
  const listeners = new Set<() => void>()
  // What the browser refused to write, as Safari does after many changes in a few seconds. It counts until a write passes.
  let held: string | undefined
  let later: ReturnType<typeof setTimeout> | undefined
  const read = () => held ?? raw()
  const write = (how: 'pushState' | 'replaceState', query: string, state: unknown) => {
    clearTimeout(later)
    try {
      history[how](state, '', href(query))
      held = undefined
    } catch {
      held = query
      later = setTimeout(() => write('replaceState', query, state), 1000)
    }
    for (const changed of listeners) changed()
  }
  return {
    read,
    subscribe(changed) {
      const moved = () => { held = undefined; clearTimeout(later); changed() }
      listeners.add(changed)
      addEventListener('popstate', moved)
      addEventListener('hashchange', moved)
      return () => {
        listeners.delete(changed)
        removeEventListener('popstate', moved)
        removeEventListener('hashchange', moved)
      }
    },
    replace: (query) => write('replaceState', query, history.state),
    push: (query) => write('pushState', query, { ...(history.state as object | null), croftUnder: tidy(read()) }),
    back(under) {
      if ((history.state as { croftUnder?: string } | null)?.croftUnder !== under) return false
      history.back()
      return true
    },
  }
}

/** The part after "?" of the address: `/tasks?who=anna`. The default. @beta */
export const searchAddress = browserAddress(
  () => location.search.slice(1),
  (query) => `${location.pathname}${query && `?${query}`}${location.hash}`,
)

/** For an app that routes with the part after "#": `#/tasks?who=anna`. @beta */
export const hashAddress = browserAddress(
  () => location.hash.split('?').slice(1).join('?'),
  (query) => `${location.pathname}${location.search}${location.hash.split('?')[0] || '#/'}${query && `?${query}`}`,
)

const AddressContext = createContext<Address>(searchAddress)
/** Once, around the app, when its address is not `searchAddress`. @beta */
export function AddressProvider({ address, children }: { address: Address; children: ReactNode }) {
  return <AddressContext value={address}>{children}</AddressContext>
}

const never = () => () => {}

/** Internal: the values that the address holds under `name`, or undefined when it does not say. Without a name there
 *  is nothing to read or write. A change replaces the step of the history, so that typing does not fill it. */
export function useParam(name: string | undefined) {
  const address = useContext(AddressContext)
  const subscribe = useCallback((changed: () => void) => address.subscribe(changed), [address])
  // One string, so that it changes with the values of this name only, and not with the rest of the address.
  const raw = useSyncExternalStore(name ? subscribe : never, () => {
    if (!name) return undefined
    const query = new URLSearchParams(address.read())
    return query.has(name) ? JSON.stringify(query.getAll(name)) : undefined
  })
  const values = useMemo(() => (raw === undefined ? undefined : (JSON.parse(raw) as readonly string[])), [raw])
  const set = useCallback((next: readonly string[] | undefined) => {
    if (!name) return
    const query = new URLSearchParams(address.read())
    if (next?.length === 1) query.set(name, next[0])
    else {
      query.delete(name)
      for (const value of next ?? []) query.append(name, value)
    }
    address.replace(query.toString())
  }, [address, name])
  return [values, set] as const
}

/** A value of the view that the address holds under a short `name`, such as the search or which list is shown. `first`
 *  is what the first view has, and it is not written. With `values`, anything else in the address reads as `first`.
 *  Never a secret: an address is copied, sent and kept in the history of the browser. @beta */
export function useAddress(name: string, first: string): [string, (next: string) => void]
export function useAddress<V extends string>(name: string, first: NoInfer<V>, values: readonly V[]): [V, (next: V) => void]
export function useAddress(name: string, first: string, values?: readonly string[]): [string, (next: string) => void] {
  const [held, hold] = useParam(name)
  const said = held?.[0]
  const value = said === undefined || (values && !values.includes(said)) ? first : said
  return [value, useCallback((next: string) => hold(next === first ? undefined : [next]), [hold, first])]
}

/** The open entry of a list, under `name` in the address. Opening one adds a step to the history, so that Back closes
 *  it. Moving on to another one changes that step, and closing goes back over it. An id that no entry has stays for the
 *  app to leave out. @beta */
export function useOpenEntry(name: string): [string | undefined, (id: string | undefined) => void] {
  const address = useContext(AddressContext)
  const [held] = useParam(name)
  const open = useCallback((id: string | undefined) => {
    const query = new URLSearchParams(address.read())
    const was = query.get(name) ?? undefined
    if (id === was) return
    if (id === undefined) {
      query.delete(name)
      const under = query.toString()
      if (!address.back?.(under)) address.replace(under)
      return
    }
    query.set(name, id)
    if (was === undefined) address.push(query.toString())
    else address.replace(query.toString())
  }, [address, name])
  return [held?.[0] || undefined, open]
}
