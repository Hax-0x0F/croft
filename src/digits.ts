// Numbers as people type them, without React, so that Node runs it in the tests.

/** "12", "12,5", "12.5", "-3" or "12 000": a comma and a point both mark the decimals, and spaces only group. In
 *  English "1,000" is a thousand, so it is not read as one: a comma before the last three digits of a number that does
 *  not begin with 0 cannot be read. */
export function readNumber(text: string, lang: 'pl' | 'en' = 'pl'): number | undefined {
  const plain = text.replace(/\s/g, '').replace('\u2212', '-')
  if (lang === 'en' && /^-?[1-9]\d*,\d{3}$/.test(plain)) return undefined
  return /^-?(\d+([.,]\d*)?|[.,]\d+)$/.test(plain) ? Number(plain.replace(',', '.')) : undefined
}
