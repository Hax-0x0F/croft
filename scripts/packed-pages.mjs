// What the pages of the packed package may name. Used by check-package.mjs, tried by tests/packed-pages.mjs.
// A link leads to a file of the package or to a full public address. An address of a file in the repo of Croft has the
// tag of the version, and the file is in this repo. No page names a file of the repo without such a link.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, join, relative, resolve, sep } from 'node:path'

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

/** `dir` is the unpacked package, `repo` the folder it was packed from, `home` the address of the repo of Croft. */
export function packedPageProblems(dir, repo, version, home) {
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
        if (tag !== `v${version}`) say(`not the tag of this version, v${version}: ${target}`)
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
