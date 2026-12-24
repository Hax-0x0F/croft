# Browsers

## WebKit keeps the old column widths of a table inside a query container

A table whose columns are sized by a data attribute, as `data-tight` of `DataTable` is, keeps the widths from before the
attribute changed when an element above it is a query container of its own. Drawing the table again gives the right
widths, and so does no container. A change of style on the table or its cells does not. So the cover of a row's link is
not one wide box sized by `cqw`: each cell holds its part.

- Evidence: headless WebKit of Playwright 1.66.1 on macOS, `/index.html#/catalog/long` at 1200 px, 2026-12-25. With
  `container-type: inline-size` on the box of the table or on the section around it, the columns of the first table were
  585, 76, 118 and 51 px. Without it, and after `display: none` and back, they were 359, 140, 280 and 51. Chromium and Firefox did
  not differ. The `main` container of the panel did not do this. Not seen in a real Safari.
- Confidence: confirmed for the widths (2026-12-25). Why `main` is different is unknown.
