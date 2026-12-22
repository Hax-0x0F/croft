// Numbers as people type them, without React, so that Node runs it in the tests.

/** "12", "12,5", "12.5", "-3" or "12 000": a comma and a point both mark the decimals, and spaces only group. */
export function readNumber(text: string): number | undefined {
  const plain = text.replace(/\s/g, '').replace('\u2212', '-')
  return /^-?(\d+([.,]\d*)?|[.,]\d+)$/.test(plain) ? Number(plain.replace(',', '.')) : undefined
}
