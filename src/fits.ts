// Whether the names of a choice stand in one row, without React, so that Node runs it in the tests.

/** Joined fields hold up to four names, and their characters, with 3 more for each name, make at most 39. That is what a
 *  phone of 390 px has room for. Counted in characters, not measured, so that a field looks the same on every screen. */
export const fitsRow = (names: readonly string[]) => names.length <= 4 && names.reduce((sum, name) => sum + [...name].length + 3, 0) <= 39
