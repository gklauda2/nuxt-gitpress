#!/usr/bin/env node
// Sets a blog up at Vercel: `plainpress deploy`.
//
//   plainpress deploy [--project <name>] [--domain <name>] [--dry-run]
//
// Does by hand of the Vercel CLI what the setup guide describes for the
// dashboard:
// - one project from the repository of the blog, for the public site and the
//   administration under /admin/; how to build is in `vercel.json`,
// - the domain of the blog, with `www` leading to it (or the other way
//   round), written into `vercel.json`,
// - the variables: client ID and name of the GitHub App, which are asked for,
//   and a session secret made up here (one that is there already is kept).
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
import { deployPlan, domainPlan, isOneProject, projectName, quoteArg, repositoryOfRemote, withHostRedirect } from './deploy-plan.mjs'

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
if (!isOneProject(JSON.parse(readFileSync(join(siteDir, 'package.json'), 'utf8')))) {
  fail('This blog is set up as two projects (its "build" script does not say --one-project). It goes on working as it is; this command sets up new blogs only.')
}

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
function ask(question, fallback) {
  return new Promise(done => terminal.question(fallback ? `${question} [${fallback}]: ` : `${question}: `, answer => done(answer.trim() || fallback || '')))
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
const project = await named('--project', 'Name of the project', folder)

const domainGiven = valueOf('--domain') ?? await ask('Domain of the blog, empty for none yet')
const domain = domainGiven ? domainPlan(domainGiven) : undefined
if (domainGiven && !domain) fail(`${domainGiven} is not a domain name.`)

const steps = deployPlan({ project, repository, domain })

if (dryRun) {
  console.log('\nNothing is changed (--dry-run). The steps:\n')
  for (const step of steps) console.log(`- ${step.label}\n    vercel ${step.args.map(quoteArg).join(' ')}${step.value ? '   < value on standard input' : ''}`)
  if (domain?.other) console.log(`- vercel.json: ${domain.other} leads to ${domain.main}`)
  terminal.close()
  process.exit(0)
}

console.log('\nThe GitHub App of the administration (see docs/setup.md, "The GitHub App"):')
const clientId = await ask('Client ID, empty to enter it at Vercel later')
const appName = clientId ? (await ask('Name of the App, as in github.com/apps/<name>')).replace(/^.*\/apps\//, '').replace(/\/.*$/, '') : ''
terminal.close()

const values = {
  random: randomBytes(36).toString('base64url'),
  clientId,
  appName
}

// --- Doing it -----------------------------------------------------------

/** A folder linked to the project: `vercel git connect` acts on the linked one. */
function linked(project) {
  const dir = mkdtempSync(join(tmpdir(), 'plainpress-deploy-'))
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

// The variables the project has already, by name: a session secret
// that is there stays, since a new one would sign everybody out.
const listed = shell('vercel', ['env', 'ls', 'production', '--project', project])
const present = new Set(`${listed.stdout ?? ''}`.match(/\bNUXT_[A-Z_]+\b/g) ?? [])

const skipped = []
let failed = 0
for (const step of steps) {
  const input = step.value ? values[step.value] : undefined
  const name = step.value ? step.args[2] : undefined
  if (name && present.has(name) && (step.value === 'random' || !input)) {
    console.log(`✓ ${step.label} (kept as it is)`)
    continue
  }
  if (step.value && !input) {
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
- In the GitHub App, switch on "Enable Device Flow" if that is not done yet.${skipped.length
  ? `
- At Vercel, in the project ${project}, set ${skipped.join(' and ')}.`
  : ''}${domain
  ? `
- Point the domain to Vercel at your registrar (Vercel shows how under
  Settings → Domains), and set "url" in content/settings.yml to
  https://${domain.main}.`
  : ''}
- Push a commit: Vercel builds the blog, from then on with every push. The
  administration is at /admin/ of its address.`)
process.exit(failed ? 1 : 0)
