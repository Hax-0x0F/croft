import type { ReactNode } from 'react'

/** An outside provider that signs people in, such as a company account. The panel knows no password. */
export type Provider = {
  /** Its name, as it stands after the word "account", such as "Klon". */
  name: string
  icon?: ReactNode
  /** Whom to ask for access, as it can end a sentence, such as "Anna Lis". Said after a refusal. */
  ask?: string
  /** Leads to the provider. `back` is the address of this page from its path on, for the way back. `other`: ask the
   *  provider to let the person choose another account. */
  onPress: (to: { back: string; other: boolean }) => void
}

/** Internal: the address of this page, without its origin. */
export const here = () => location.pathname + location.search + location.hash

/** The address to go to after signing in, from a text that the panel cannot trust, such as one that came back from a
 *  provider or stands in the address. It gives a path of this origin, with its query and hash, and `start` for anything
 *  else. The server checks it again wherever it redirects. @beta */
export function returnAddress(from: string | null | undefined, start = '/'): string {
  if (!from) return start
  let url: URL
  try { url = new URL(from, location.href) } catch { return start }
  const path = url.pathname + url.search + url.hash
  // A path that begins with two slashes is read as another host when the browser goes there. An address of another
  // kind, such as `blob:`, can carry this origin without being a page of it.
  return url.protocol === location.protocol && url.origin === location.origin && !path.startsWith('//') ? path : start
}
