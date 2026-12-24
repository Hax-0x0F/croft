#!/usr/bin/env node
// Links the skill of Croft into .claude/skills/ of the app, so that it moves with the installed version. Run it in the
// folder of the app: croft-skill
// The folder of the package is `skill`, not `skills`: pnpm offers to link the latter itself, and the link that it makes
// leads into its store, holds only for the approved file and goes away at the next one (tried with pnpm 12.30.1).
import { existsSync, lstatSync, mkdirSync, readlinkSync, symlinkSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'

const app = process.cwd()
const skill = join(app, 'node_modules/croft/skill')
const link = join(app, '.claude/skills/croft')
const target = relative(dirname(link), skill)
const fail = (why) => { console.error(`croft-skill: ${why}`); process.exit(1) }

if (!existsSync(join(skill, 'SKILL.md'))) fail('no node_modules/croft here: run it in the folder of the app, after the install')
const there = lstatSync(link, { throwIfNoEntry: false })
if (!there) {
  mkdirSync(dirname(link), { recursive: true })
  // Windows lets everyone make a junction, and not every person a symbolic link.
  symlinkSync(target, link, process.platform === 'win32' ? 'junction' : 'dir')
} else if (!there.isSymbolicLink() || resolve(dirname(link), readlinkSync(link)) !== skill) {
  fail('.claude/skills/croft is there and is something else: remove it first')
}
console.log(`.claude/skills/croft leads to the skill of the installed croft: commit it.
For agents that do not read skills, add this line to AGENTS.md:
Before you build or change a screen, read node_modules/croft/skill/SKILL.md and do what it says.`)
