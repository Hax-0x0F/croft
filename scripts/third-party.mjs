// The licences of the code of others, for the two things that get published: the npm package and the demos.
// Both lists come from the modules that are in the bundle: notices.mjs writes the one of the package, and
// demoNotices() puts the one of the demos into each build.
import { existsSync, readdirSync, readFileSync, realpathSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const DEMO_FILE = 'LICENSES.txt'
const ALLOWED = ['MIT', 'ISC', 'BSD-2-Clause', 'BSD-3-Clause', '0BSD', 'Apache-2.0']
const ROOT = fileURLToPath(new URL('..', import.meta.url))

const byName = (a, b) => (a.name < b.name ? -1 : 1)
export const rule = `\n${'-'.repeat(80)}\n`

// One entry per package, and what is wrong with them.
export function entries(packages) {
  const problems = []
  const text = packages.toSorted(byName).map((p) => {
    if (!ALLOWED.includes(p.license)) problems.push(`${p.name}: licence ${p.license} is not on the list in scripts/third-party.mjs`)
    const file = readdirSync(p.dir).find((name) => /^licen[cs]e(\.|$)/i.test(name))
    if (!file) problems.push(`${p.name}: no licence file in the package`)
    let licence = file ? readFileSync(join(p.dir, file), 'utf8') : ''
    // Vite's file goes on with the packages inside its own tools. None of that code reaches a bundle.
    if (p.name === 'vite') licence = licence.split('# Licenses of bundled dependencies')[0]
    // Rolldown's helpers come from other projects, which this second file names, esbuild among them.
    if (p.name === 'rolldown') licence += `\n${readFileSync(join(p.dir, 'THIRD-PARTY-LICENSE'), 'utf8')}`
    return `${rule}${p.name} (${p.license})\n\n${licence.trim()}\n`
  }).join('')
  return { text, problems }
}

export const manifest = (dir) => {
  const { name, license } = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'))
  return { name, license, dir }
}

// Vite and Rolldown put helpers of their own into a bundle, as virtual modules without a path.
function toolDir(name) {
  const vite = realpathSync(join(ROOT, 'node_modules/vite'))
  if (name === 'vite') return vite
  return dirname(createRequire(join(vite, 'package.json')).resolve(`${name}/package.json`))
}

// The folder of the package that a module of the bundle comes from, or undefined for a file of this repo.
export function packageDir(id) {
  if (id.startsWith('\0')) {
    const tool = /^\0(vite|rolldown)\//.exec(id)?.[1]
    if (tool) return toolDir(tool)
  }
  const inside = /^\0?(.*\/node_modules\/(?:@[^/]+\/)?[^/]+)\//.exec(id)?.[1]
  if (inside) return inside
  if (!id.startsWith(ROOT) || !existsSync(id.split('?')[0])) throw new Error(`third-party: no package known for the module ${JSON.stringify(id)}`)
}

/** Puts LICENSES.txt into the built demos and points each page at it. */
export function demoNotices() {
  return {
    name: 'demo-notices',
    apply: 'build',
    generateBundle(_, bundle) {
      const ids = Object.values(bundle).flatMap((out) => (out.type === 'chunk' ? out.moduleIds : out.originalFileNames.map((name) => join(ROOT, name))))
      const dirs = new Set(ids.map(packageDir).filter(Boolean))
      const { text, problems } = entries([...dirs].map(manifest))
      if (problems.length) this.error(problems.join('\n'))
      const croft = `Croft\n\n${readFileSync(join(ROOT, 'LICENSE'), 'utf8').trim()}\n`
      this.emitFile({ type: 'asset', fileName: DEMO_FILE, source: `These demos contain Croft and code of the packages below.\n${rule}${croft}${text}` })
    },
    // The comment is for a person who reads the source of the page, the link is for tools.
    transformIndexHtml: (html) => ({
      html: html.replace('<head>', `<head>\n    <!-- Licences of the code in this page: ./${DEMO_FILE} -->`),
      tags: [{ tag: 'link', attrs: { rel: 'license', href: `./${DEMO_FILE}` }, injectTo: 'head' }],
    }),
  }
}
