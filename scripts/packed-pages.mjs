// What the pages of the packed package may name. Used by check-package.mjs, tried by tests/packed-pages.mjs.
// A link leads to a file of the package or to a full public address. An address of a file in the repo of Croft names
// `docsRef` of package.json, and the file is in this repo. No page names a file of the repo without such a link.
// `docsRef` is `main` until the version is released, and then its tag. At a release, `pnpm release:links` moves the
// links and `docsRef` to the tag, and `--main` moves them back once the next version has its number:
//   node scripts/packed-pages.mjs --release | --main
import { execFileSync } from 'node:child_process'
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join, relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const LINK = /\[((?:[^[\]]|\[[^\]]*\])*)\]\(<?([^)\s>]+)>?\)/g
/** A folder of the repo at the start of a path, or a way out of the folder. */
const PATH = /(?<![\w/.-])(?:\.\.\/|(?:demo|src|tests|scripts|skill|skills|docs|\.github|\.baseline)\/)[\w./-]*/g
const INSTALLED = /node_modules\/croft\/([\w./-]*)/g

/** The anchors of a page, as GitHub makes them from its headings. */
function anchors(text) {
  const seen = new Map()
  const found = new Set()
  let fence = false
  for (const line of text.split('\n')) {
    if (line.trimStart().startsWith('```')) fence = !fence
    const heading = !fence && line.match(/^#{1,6}\s+(.*?)\s*$/)
    if (!heading) continue
    const slug = heading[1].replace(/`/g, '').replace(LINK, '$1').toLowerCase().replace(/[^\p{L}\p{N}_\- ]/gu, '').replace(/ /g, '-')
    const n = seen.get(slug) ?? 0
    seen.set(slug, n + 1)
    found.add(n ? `${slug}-${n}` : slug)
  }
  return found
}

const pages = (dir) => readdirSync(dir, { recursive: true }).filter((p) => p.endsWith('.md') && !p.split(sep).includes('node_modules'))

/** The address of the repo of Croft, as package.json gives it. */
export const homeOf = (manifest) => manifest.repository.url.replace(/^git\+|\.git$/g, '')

/** Whether this clone has the tag. A hook sets `GIT_DIR` and the like, which would answer for another repo. */
function tagged(repo, tag) {
  const env = Object.fromEntries(Object.entries(process.env).filter(([name]) => !name.startsWith('GIT_')))
  try {
    return execFileSync('git', ['-C', repo, 'tag', '--list', tag], { env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim() !== ''
  } catch { return false }
}

/** Why the links may not name `ref`, or nothing. Whether the version is released is written in package.json and not
 *  asked of the tags: it is in the commit, so it needs no network and every clone answers alike, also one that has
 *  fetched no tags. Where the tag is there, it is a second guard against a release that left the links at `main`. */
export function refProblem(repo, version, ref) {
  if (ref === `v${version}`) return
  if (ref !== 'main') return `docsRef is ${ref} and the version is ${version}: run node scripts/packed-pages.mjs --main`
  if (tagged(repo, `v${version}`)) return `v${version} has its tag and docsRef is main: run pnpm release:links`
}

/** Moves every link of the packed pages to the repo onto `ref`, writes it as `docsRef` and says how many there were. */
export function relink(repo, ref) {
  const path = join(repo, 'package.json')
  const text = readFileSync(path, 'utf8')
  const manifest = JSON.parse(text)
  const escaped = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const old = new RegExp(`(${escaped(homeOf(manifest))}/(?:blob|tree)/)${escaped(manifest.docsRef)}(?=/)`, 'g')
  // What package.json packs, and README.md, which is always packed.
  const packed = ['README.md', ...manifest.files].filter((name) => existsSync(join(repo, name)))
    .flatMap((name) => (statSync(join(repo, name)).isDirectory() ? pages(join(repo, name)).map((page) => join(name, page)) : [name]))
    .filter((name) => name.endsWith('.md'))
  let links = 0
  for (const page of new Set(packed)) {
    const before = readFileSync(join(repo, page), 'utf8')
    writeFileSync(join(repo, page), before.replace(old, (_, start) => { links++; return start + ref }))
  }
  writeFileSync(path, text.replace(/("docsRef": )"[^"]*"/, `$1"${ref}"`))
  return links
}

/** `dir` is the unpacked package, `repo` the folder it was packed from, `home` the address of the repo of Croft. */
export function packedPageProblems(dir, repo, ref, home) {
  const problems = []
  const files = `${home}/`
  for (const page of pages(dir)) {
    const text = readFileSync(join(dir, page), 'utf8')
    const say = (what) => problems.push(`${page}: ${what}`)
    const anchored = (file, anchor, target) => {
      if (anchor && file.endsWith('.md') && !anchors(readFileSync(file, 'utf8')).has(anchor)) say(`no such heading: ${target}`)
    }
    const inside = (from, path) => {
      const file = resolve(from, path)
      return !relative(dir, file).startsWith('..') && existsSync(file) ? file : undefined
    }

    // Links, outside of code.
    for (const [, , target] of text.replace(/```[\s\S]*?```/g, '').replace(/`[^`\n]*`/g, 'code').matchAll(LINK)) {
      const [path, anchor] = target.split('#')
      const own = path.startsWith(files) && path.slice(files.length).match(/^(?:blob|tree)\/([^/]+)\/(.*)$/)
      if (own) {
        const [, tag, file] = own
        if (tag !== ref) say(`does not name ${ref}: ${target}`)
        else if (!existsSync(join(repo, file))) say(`not in the repo: ${target}`)
        else if (statSync(join(repo, file)).isFile()) anchored(join(repo, file), anchor, target)
      } else if (!/^[a-z][a-z0-9+.-]*:/i.test(target)) {
        const file = path ? inside(dirname(join(dir, page)), path) : join(dir, page)
        if (!file) say(`leads out of the package: ${target}`)
        else anchored(file, anchor, target)
      }
    }

    // Paths in words and in code. A link with a full address may name what it leads to.
    const words = text.replace(LINK, (link, _name, target) => (/^https?:/.test(target) ? '' : link.slice(0, link.lastIndexOf('](')))).replace(/https?:\/\/[^\s)`>]+/g, '')
    for (const [path] of words.matchAll(PATH)) {
      const named = path.replace(/[./]+$/, '')
      if (path.startsWith('../') || !inside(dir, named)) say(`names a path that the package does not hold: ${path}`)
    }
    for (const [whole, path] of words.matchAll(INSTALLED)) if (!inside(dir, path.replace(/[./]+$/, ''))) say(`names a file that the package does not hold: ${whole}`)
  }
  return problems
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const root = fileURLToPath(new URL('..', import.meta.url))
  const { version } = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))
  const ref = { '--release': `v${version}`, '--main': 'main' }[process.argv[2]]
  if (!ref) { console.error('usage: node scripts/packed-pages.mjs --release | --main'); process.exit(2) }
  console.log(`${relink(root, ref)} link(s) moved: they name ${ref}`)
}
