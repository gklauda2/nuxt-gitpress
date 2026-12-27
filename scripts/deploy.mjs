#!/usr/bin/env node
// Sets a blog up at Vercel: `gitpress deploy`.
//
//   gitpress deploy [--public <name>] [--admin <name>] [--domain <name>] [--dry-run]
//
// Does by hand of the Vercel CLI what the setup guide describes for the
// dashboard:
// - two projects from the repository of the blog, the public site and the
//   administration, with their build settings,
// - the domain of the blog, with `www` leading to it (or the other way
//   round), written into `vercel.json`,
// - the variables of the administration: the repository, a session secret
//   made up here (one that is there already is kept), and client ID and
//   client secret of the GitHub App, which are asked for.
//
// Needs the Vercel CLI, signed in (`npm i -g vercel`, `vercel login`), and
// the repository of the blog at GitHub as the remote `origin`. Nothing is
// deleted; what exists already is left as it is or set again. Secrets go to
// Vercel on standard input: they are not printed and are in no argument.
//
// `--dry-run` shows the steps and changes nothing.
import { spawnSync } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, join } from 'node:path'
import { createInterface } from 'node:readline'
import { deployPlan, domainPlan, projectName, quoteArg, repositoryOfRemote, withHostRedirect } from './deploy-plan.mjs'

const [siteDir, ...argv] = process.argv.slice(2)
const flag = name => argv.includes(name)
const valueOf = (name) => {
  const index = argv.indexOf(name)
  return index >= 0 ? argv[index + 1] : undefined
}
const dryRun = flag('--dry-run')

function fail(message) {
  console.error(message)
  process.exit(1)
}

if (!siteDir || !existsSync(join(siteDir, 'nuxt.config.ts'))) fail('No blog here: nuxt.config.ts is missing.')

function shell(command, args, options = {}) {
  const line = [command, ...args.map(quoteArg)].join(' ')
  return spawnSync(line, { shell: true, encoding: 'utf8', ...options })
}

// --- What is there ------------------------------------------------------

const remote = shell('git', ['remote', 'get-url', 'origin'], { cwd: siteDir })
const repository = repositoryOfRemote(remote.stdout)
if (!repository) fail('The blog needs its repository at GitHub as the remote "origin" (git remote add origin ...).')

const who = shell('vercel', ['whoami'])
if (who.error || who.status !== 0) fail('The Vercel CLI is missing or not signed in: npm i -g vercel, then vercel login.')
const account = who.stdout.trim().split(/\r?\n/).pop()

// --- What to ask --------------------------------------------------------

const terminal = createInterface({ input: process.stdin, output: process.stdout, terminal: true })
let hidden = false
// While a secret is typed, nothing of it is echoed.
const writeOutput = terminal._writeToOutput.bind(terminal)
terminal._writeToOutput = text => (hidden ? undefined : writeOutput(text))

function ask(question, fallback) {
  return new Promise(done => terminal.question(fallback ? `${question} [${fallback}]: ` : `${question}: `, answer => done(answer.trim() || fallback || '')))
}
async function askHidden(question) {
  process.stdout.write(`${question}: `)
  hidden = true
  const answer = await new Promise(done => terminal.question('', done))
  hidden = false
  process.stdout.write('\n')
  return answer.trim()
}

async function named(flagName, question, fallback) {
  const given = valueOf(flagName)
  for (;;) {
    const name = projectName(given ?? await ask(question, fallback))
    if (name) return name
    if (given) fail(`${flagName} is not a name Vercel accepts: lower-case letters, digits and hyphens.`)
    console.log('Lower-case letters, digits and hyphens only.')
  }
}

console.log(`Vercel account: ${account}
Repository:     ${repository}
`)

const folder = projectName(basename(siteDir).toLowerCase().replace(/[^a-z0-9-]+/g, '-')) ?? 'blog'
const publicProject = await named('--public', 'Name of the project for the public site', folder)
// The name becomes part of the address of the administration, which is
// linked nowhere: it should not tell which blog it belongs to.
const adminProject = await named('--admin', 'Name of the project for the administration (unobtrusive)', `${folder.slice(0, 2)}admin`)
if (adminProject === publicProject) fail('The two projects need different names.')

const domainGiven = valueOf('--domain') ?? await ask('Domain of the blog, empty for none yet')
const domain = domainGiven ? domainPlan(domainGiven) : undefined
if (domainGiven && !domain) fail(`${domainGiven} is not a domain name.`)

const steps = deployPlan({ publicProject, adminProject, repository, domain })

if (dryRun) {
  console.log('\nNothing is changed (--dry-run). The steps:\n')
  for (const step of steps) console.log(`- ${step.label}\n    vercel ${step.args.map(quoteArg).join(' ')}${step.secret ? '   < value on standard input' : ''}`)
  if (domain?.other) console.log(`- vercel.json: ${domain.other} leads to ${domain.main}`)
  terminal.close()
  process.exit(0)
}

console.log('\nThe GitHub App of the editor (see docs/setup.md, "The GitHub App"):')
const clientId = await ask('Client ID, empty to enter it at Vercel later')
const clientSecret = clientId ? await askHidden('Client secret (not shown while typing)') : ''
terminal.close()

const values = {
  repository,
  random: randomBytes(36).toString('base64url'),
  clientId,
  clientSecret
}

// --- Doing it -----------------------------------------------------------

/** A folder linked to the project: `vercel git connect` acts on the linked one. */
function linked(project) {
  const dir = mkdtempSync(join(tmpdir(), 'gitpress-deploy-'))
  const link = shell('vercel', ['link', '--project', project, '--yes'], { cwd: dir })
  if (link.status !== 0) {
    discard(dir)
    return undefined
  }
  return dir
}

/** Windows may hold such a folder for a moment: it is left to the system then. */
function discard(dir) {
  try {
    rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 })
  }
  catch {}
}

// The variables the administration has already, by name: a session secret
// that is there stays, since a new one would sign everybody out.
const listed = shell('vercel', ['env', 'ls', 'production', '--project', adminProject])
const present = new Set(`${listed.stdout ?? ''}`.match(/\bNUXT_[A-Z_]+\b/g) ?? [])

const skipped = []
let failed = 0
for (const step of steps) {
  const input = step.secret ? values[step.secret] : undefined
  const name = step.secret ? step.args[2] : undefined
  if (name && present.has(name) && (step.secret === 'random' || !input)) {
    console.log(`✓ ${step.label} (kept as it is)`)
    continue
  }
  if (step.secret && !input) {
    skipped.push(name)
    console.log(`– ${step.label}: left out`)
    continue
  }
  const cwd = step.connect ? linked(step.connect) : undefined
  const result = step.connect && !cwd
    ? { status: 1, stdout: '', stderr: 'could not link the project' }
    : shell('vercel', step.args, { cwd, input })
  if (cwd) discard(cwd)
  const output = `${result.stdout ?? ''}${result.stderr ?? ''}`
  const exists = step.mayExist && /already (exists|connected|assigned|in use by this)|is already/i.test(output)
  if (result.status === 0 || exists) {
    console.log(`✓ ${step.label}${exists ? ' (was there already)' : ''}`)
    continue
  }
  failed++
  // A secret is never part of the output of the CLI; its last lines say why.
  console.log(`✗ ${step.label}\n    ${output.trim().split(/\r?\n/).slice(-3).join('\n    ')}`)
}

if (domain?.other) {
  const file = join(siteDir, 'vercel.json')
  const before = existsSync(file) ? readFileSync(file, 'utf8') : '{}\n'
  const after = `${JSON.stringify(withHostRedirect(JSON.parse(before), domain), null, 2)}\n`
  if (after !== before) {
    writeFileSync(file, after)
    console.log(`✓ vercel.json: ${domain.other} leads to ${domain.main} (commit and push it)`)
  }
}

console.log(`
${failed ? `${failed} step(s) failed; run the command again once that is solved.` : 'Vercel is set up.'}

Left to you:
- In the GitHub App, add the callback URL of the administration:
    https://${adminProject}.vercel.app/auth/github
  (Vercel shows the address of the project if that name was taken), and
  install the app for ${repository}.${skipped.length
  ? `
- At Vercel, in the project ${adminProject}, set ${skipped.join(' and ')}.`
  : ''}${domain
  ? `
- Point the domain to Vercel at your registrar (Vercel shows how under
  Settings → Domains), and set "url" in content/settings.yml to
  https://${domain.main}.`
  : ''}
- Push a commit: Vercel builds both projects from then on.`)
process.exit(failed ? 1 : 0)
