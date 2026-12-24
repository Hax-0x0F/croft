// What scripts/packed-pages.mjs must report in the pages of a package and what it must leave alone. Run by `pnpm check`.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { packedPageProblems, refProblem, relink } from '../scripts/packed-pages.mjs'

const HOME = 'https://example.com/croft'

function check(page, ref = 'v1.2.3') {
  const root = mkdtempSync(join(tmpdir(), 'croft-pages-'))
  const put = (path, text) => { mkdirSync(dirname(join(root, path)), { recursive: true }); writeFileSync(join(root, path), text) }
  try {
    put('package/page.md', page)
    put('package/docs/forms.md', '# Forms\n\n## A file\n')
    put('repo/demo/screens.tsx', '')
    put('repo/docs/adr/0001.md', '# One\n')
    put('secret.md', '')
    return packedPageProblems(join(root, 'package'), join(root, 'repo'), ref, HOME)
  } finally { rmSync(root, { recursive: true }) }
}

const BAD = {
  'a link to a file that is not packed': ['[a](docs/roadmap.md)', /leads out of the package/],
  'a link out of the folder of the package': ['[a](../secret.md)', /leads out of the package/],
  'a heading that is not there': ['[a](docs/forms.md#a-key)', /no such heading/],
  'a heading of the page itself': ['[a](#nothing)', /no such heading/],
  'a file of the repo at a branch': [`[a](${HOME}/blob/main/demo/screens.tsx)`, /does not name v1.2.3/],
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

test('before a release the pages name main, and not a tag', () => {
  assert.deepEqual(check(`[a](${HOME}/blob/main/demo/screens.tsx)`, 'main'), [])
  assert.match(check(`[a](${HOME}/blob/v1.2.3/demo/screens.tsx)`, 'main').join('\n'), /does not name main/)
})

/** A repo of git in a folder of its own, away from the one that the test may run in. */
function repository(run) {
  const root = mkdtempSync(join(tmpdir(), 'croft-repo-'))
  const env = Object.fromEntries(Object.entries(process.env).filter(([name]) => !name.startsWith('GIT_')))
  const git = (...args) => execFileSync('git', ['-C', root, '-c', 'user.name=a', '-c', 'user.email=a@example.com', '-c', 'commit.gpgsign=false', '-c', 'tag.gpgsign=false', '-c', 'core.hooksPath=/dev/null', ...args], { env, stdio: 'pipe' })
  try {
    git('init', '-q')
    git('commit', '-q', '--allow-empty', '-m', 'a')
    run(root, git)
  } finally { rmSync(root, { recursive: true }) }
}

test('main passes while the clone has no tag of the version, and not after', () => repository((root, git) => {
  assert.equal(refProblem(root, '1.2.3', 'main'), undefined)
  git('tag', 'v1.2.2')
  assert.equal(refProblem(root, '1.2.3', 'main'), undefined)
  git('tag', 'v1.2.3')
  assert.match(refProblem(root, '1.2.3', 'main'), /has its tag/)
  assert.equal(refProblem(root, '1.2.3', 'v1.2.3'), undefined)
}))

test('a release passes without tags, and the tag of an older version does not pass', () => repository((root) => {
  assert.equal(refProblem(root, '1.2.3', 'v1.2.3'), undefined)
  assert.match(refProblem(root, '1.3.0', 'v1.2.3'), /--main/)
}))

test('one command moves the links of the packed pages to the tag and back, and no others', () => repository((root) => {
  const put = (path, text) => { mkdirSync(dirname(join(root, path)), { recursive: true }); writeFileSync(join(root, path), text) }
  const read = (path) => readFileSync(join(root, path), 'utf8')
  const links = (ref) => `[a](${HOME}/blob/${ref}/a.md) [b](${HOME}/tree/${ref}/docs/) [c](https://example.com/blob/main/c)`
  put('package.json', JSON.stringify({ version: '1.2.3', docsRef: 'main', repository: { url: `git+${HOME}.git` }, files: ['dist', 'skill', 'HIG.md'] }, null, 2))
  for (const page of ['README.md', 'HIG.md', 'skill/SKILL.md', 'docs/own.md']) put(page, links('main'))

  assert.equal(relink(root, 'v1.2.3'), 6)
  for (const page of ['README.md', 'HIG.md', 'skill/SKILL.md']) assert.equal(read(page), links('v1.2.3'))
  assert.equal(read('docs/own.md'), links('main'))
  assert.equal(JSON.parse(read('package.json')).docsRef, 'v1.2.3')

  assert.equal(relink(root, 'main'), 6)
  assert.equal(read('HIG.md'), links('main'))
}))
