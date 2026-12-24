// What scripts/packed-pages.mjs must report in the pages of a package and what it must leave alone. Run by `pnpm check`.
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { packedPageProblems } from '../scripts/packed-pages.mjs'

const HOME = 'https://example.com/croft'

function check(page) {
  const root = mkdtempSync(join(tmpdir(), 'croft-pages-'))
  const put = (path, text) => { mkdirSync(dirname(join(root, path)), { recursive: true }); writeFileSync(join(root, path), text) }
  try {
    put('package/page.md', page)
    put('package/docs/forms.md', '# Forms\n\n## A file\n')
    put('repo/demo/screens.tsx', '')
    put('repo/docs/adr/0001.md', '# One\n')
    put('secret.md', '')
    return packedPageProblems(join(root, 'package'), join(root, 'repo'), '1.2.3', HOME)
  } finally { rmSync(root, { recursive: true }) }
}

const BAD = {
  'a link to a file that is not packed': ['[a](docs/roadmap.md)', /leads out of the package/],
  'a link out of the folder of the package': ['[a](../secret.md)', /leads out of the package/],
  'a heading that is not there': ['[a](docs/forms.md#a-key)', /no such heading/],
  'a heading of the page itself': ['[a](#nothing)', /no such heading/],
  'a file of the repo at a branch': [`[a](${HOME}/blob/main/demo/screens.tsx)`, /not the tag of this version/],
  'a file of the repo that is gone': [`[a](${HOME}/blob/v1.2.3/demo/gone.tsx)`, /not in the repo/],
  'a heading of a page of the repo': [`[a](${HOME}/blob/v1.2.3/docs/adr/0001.md#two)`, /no such heading/],
  'a path of the repo without a link': ['The example is `demo/screens.tsx`.', /names a path/],
  'a way out in code': ['```sh\npnpm add link:../croft\n```', /names a path/],
  'a file of the installed package that is not there': ['Read `node_modules/croft/docs/gone.md`.', /names a file/],
}
for (const [name, [page, message]] of Object.entries(BAD)) test(`reports: ${name}`, () => {
  assert.match(check(page).join('\n'), message)
})

const GOOD = {
  'a packed page and its heading': '[a](docs/forms.md#a-file) and `docs/forms.md`',
  'a file of the repo at the tag, named by its path': `[\`demo/screens.tsx\`](${HOME}/blob/v1.2.3/demo/screens.tsx)`,
  'a folder of the repo': `[docs/adr/](${HOME}/tree/v1.2.3/docs/adr/)`,
  'another address': '[a](https://example.com/src/a.md)',
  'the installed package': 'Read `node_modules/croft/docs/forms.md`, and `node_modules/croft`.',
}
for (const [name, page] of Object.entries(GOOD)) test(`accepts: ${name}`, () => {
  assert.deepEqual(check(page), [])
})
