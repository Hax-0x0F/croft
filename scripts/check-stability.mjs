// Every part that the library exports says whether it is stable: `@stable` or `@beta` in the comment above it, which
// the types of the package keep. docs/changes.md says what the two mean.
import { existsSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const SRC = fileURLToPath(new URL('../src/', import.meta.url))
const read = (name) => readFileSync(SRC + name, 'utf8')
const problems = []
let parts = 0

// An export statement, which may take several lines.
for (const [statement] of read('index.ts').matchAll(/^export (?:\{[^}]*\}|.)*$/gm)) {
  if (statement.startsWith('export type ')) continue
  const [, names, from] = statement.match(/^export \{([^}]*)\} from '\.\/([\w-]+)'$/) ?? []
  // Another form of export would pass unseen.
  if (!from) { problems.push(`src/index.ts: cannot read "${statement}": write export { … } from './file'`); continue }
  const file = existsSync(`${SRC}${from}.tsx`) ? `${from}.tsx` : `${from}.ts`
  const source = read(file)
  for (const name of names.split(',').map((n) => n.trim()).filter((n) => n && !n.startsWith('type '))) {
    parts++
    const at = source.search(new RegExp(`^export (?:async )?(?:function|const|class) ${name}\\b`, 'm'))
    const comment = at < 0 ? undefined : source.slice(0, at).match(/\/\*\*((?:(?!\*\/)[\s\S])*)\*\/\n$/)?.[1]
    if (comment?.match(/@(?:stable|beta)\b/g)?.length !== 1) {
      problems.push(`src/${file}: ${name} does not say whether it is stable: put @stable or @beta in the comment above it`)
    }
  }
}

if (problems.length) { console.error(problems.join('\n')); process.exit(1) }
console.log(`stability: ${parts} parts say whether they are stable`)
