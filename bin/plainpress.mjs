#!/usr/bin/env node
// The command of the software.
//
//   plainpress dev [--admin]         development server
//   plainpress generate              public site, static, into .output/public
//   plainpress build --admin         administration with a server, into .output
//   plainpress build --one-project   both for one project at Vercel, into .vercel/output
//   plainpress build … --demo        administration to try out: it saves nothing
//   plainpress typecheck [--admin]
//   plainpress new <folder>          start a new blog
//   plainpress import <export.xml> [--uploads <folder>] [--fetch] [--keep-originals] [--dry-run]
//   plainpress skills                give this blog the skills for coding agents
//   plainpress deploy [--project <name>] [--domain <name>] [--dry-run]
//
// All but `new` act on the blog in the current folder; `--dir <folder>`
// names another one. `--admin` adds the editor; without it the public site
// is meant.
import { spawnSync } from 'node:child_process'
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildOneProject } from '../scripts/one-project.mjs'

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const argv = process.argv.slice(2)
const USAGE = `Usage:
  plainpress dev [--admin] [--demo]
  plainpress generate
  plainpress build --admin [--demo]
  plainpress build --one-project [--demo]
  plainpress typecheck [--admin]
  plainpress new <folder>
  plainpress import <export.xml> [--uploads <folder>] [--fetch] [--keep-originals] [--dry-run]
  plainpress skills
  plainpress deploy [--project <name>] [--domain <name>] [--dry-run]

All but "new" act on the blog in the current folder (--dir <folder> for another).`

// Nuxt Content keeps what it read from the files of a blog and reads a file
// again only when the file changes. What this software adds while reading
// (the mark where an excerpt ends, for one) would be missing from everything
// read by an older version: with a new version the store starts empty.
function forgetContentOfOtherVersion(site) {
  const folder = join(site, '.data', 'content')
  const stamp = join(folder, 'version')
  const version = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).version
  try {
    if (existsSync(stamp) && readFileSync(stamp, 'utf8').trim() === version) return
    if (existsSync(folder)) {
      for (const name of readdirSync(folder)) {
        if (name.includes('.sqlite')) rmSync(join(folder, name), { force: true })
      }
    }
    mkdirSync(folder, { recursive: true })
    writeFileSync(stamp, version + '\n')
  }
  catch {
    // A store that cannot be emptied (a running server holds it) is no reason
    // not to start; the next start tries again.
  }
}

function fail(message) {
  console.error(message)
  process.exit(1)
}

// `--dir <folder>` is taken out; everything else goes on as it came.
let dir = '.'
const rest = []
for (let index = 0; index < argv.length; index++) {
  if (argv[index] === '--dir') dir = argv[++index] ?? fail('--dir needs a folder.')
  else rest.push(argv[index])
}
const [command, ...options] = rest
// Only the command itself makes a demo, no variable that lies around.
const demo = options.includes('--demo')
const args = options.filter(option => option !== '--demo')
delete process.env.BLOG_DEMO
if (demo) {
  if (!['dev', 'build'].includes(command) || !args.some(arg => ['--admin', '--one-project'].includes(arg))) fail('--demo goes with dev or build, and with --admin or --one-project.')
  process.env.BLOG_DEMO = '1'
}

function newBlog(folder) {
  if (!folder) fail('Usage: plainpress new <folder>')
  const target = resolve(folder)
  if (existsSync(target) && readdirSync(target).length) fail(`${folder} exists already and is not empty.`)

  cpSync(join(root, 'template'), target, { recursive: true })
  // Stored without the dot, so that they do not act on the software itself
  // (and because npm leaves a `.gitignore` out of a package).
  for (const file of ['gitignore', 'gitattributes']) renameSync(join(target, file), join(target, `.${file}`))
  renameSync(join(target, 'env.example'), join(target, '.env.example'))
  // The content and images of the example, to be replaced by your own.
  for (const part of ['content', 'public']) cpSync(join(root, 'sites', 'demo', part), join(target, part), { recursive: true })

  // The address of the example is not that of the blog: links and the search
  // of the administration would lead there. Empty, they stay on the blog.
  const settings = join(target, 'content', 'settings.yml')
  writeFileSync(settings, readFileSync(settings, 'utf8').replace(/^url:.*$/m, 'url: \'\''))

  const own = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))
  const file = join(target, 'package.json')
  const manifest = JSON.parse(readFileSync(file, 'utf8'))
  manifest.name = target.split(/[\\/]/).pop().toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '') || 'my-blog'
  manifest.dependencies[own.name] = `^${own.version}`
  writeFileSync(file, `${JSON.stringify(manifest, null, 2)}\n`)

  console.log(`Created ${folder}.

Next:
  cd ${folder}
  npm install
  npm run dev

The folder becomes a repository of its own (git init); the setup guide of
the software (docs/setup.md) goes on from there.`)
}

if (command === 'new') {
  newBlog(args[0])
}
else if (command === 'skills') {
  // For a blog from before they were part of the template.
  const site = resolve(dir)
  if (!existsSync(join(site, 'nuxt.config.ts'))) fail(`No blog in ${site}: nuxt.config.ts is missing.`)
  // Claude Code looks in `.claude`, Codex and others in `.agents`.
  for (const folder of ['.claude', '.agents']) {
    for (const name of readdirSync(join(root, 'template', folder, 'skills'))) {
      const target = join(site, folder, 'skills', name)
      if (existsSync(target)) console.log(`${folder}/skills/${name} exists already and stays as it is.`)
      else cpSync(join(root, 'template', folder, 'skills', name), target, { recursive: true })
    }
  }
  console.log('The skills are in .claude/skills and .agents/skills; commit both folders with the blog.')
}
else if (command === 'import') {
  const tool = spawnSync(process.execPath, [join(root, 'scripts', 'import-wordpress.mjs'), resolve(dir), ...args], { stdio: 'inherit' })
  process.exit(tool.status ?? 1)
}
else if (command === 'deploy') {
  // Sets the blog up at Vercel: project, domain and variables.
  const tool = spawnSync(process.execPath, [join(root, 'scripts', 'deploy.mjs'), resolve(dir), ...args], { stdio: 'inherit' })
  process.exit(tool.status ?? 1)
}
else if (command === 'build' && args.includes('--one-project')) {
  const site = resolve(dir)
  if (!existsSync(join(site, 'nuxt.config.ts'))) fail(`No blog in ${site}: nuxt.config.ts is missing.`)
  forgetContentOfOtherVersion(site)
  try {
    buildOneProject({
      site,
      version: JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).version,
      nuxi(step, extra) {
        const env = { ...process.env, ...extra }
        if (!extra.BLOG_ADMIN) delete env.BLOG_ADMIN
        const result = spawnSync(`npx nuxi ${step}`, { cwd: site, stdio: 'inherit', shell: true, env })
        if (result.status !== 0) process.exit(result.status ?? 1)
      }
    })
  }
  catch (error) {
    fail(error.message)
  }
}
else if (['dev', 'generate', 'build', 'typecheck'].includes(command ?? '')) {
  const site = resolve(dir)
  if (!existsSync(join(site, 'nuxt.config.ts'))) fail(`No blog in ${site}: nuxt.config.ts is missing.`)
  const admin = args.includes('--admin')
  const passed = args.filter(arg => arg !== '--admin')
  const env = { ...process.env }
  if (admin) env.BLOG_ADMIN = '1'
  else delete env.BLOG_ADMIN
  // The public site is static files everywhere, so that the rules of a host
  // for addresses apply; without this Nuxt picks the own format of a host.
  if (command === 'generate') env.NITRO_PRESET = 'static'
  if (command !== 'typecheck') forgetContentOfOtherVersion(site)
  const result = spawnSync(['npx', 'nuxi', command, ...passed].join(' '), { cwd: site, stdio: 'inherit', shell: true, env })
  process.exit(result.status ?? 1)
}
else {
  if (command && command !== 'help' && command !== '--help') console.error(`Unknown command: ${command}\n`)
  console.log(USAGE)
  process.exit(command && command !== 'help' && command !== '--help' ? 1 : 0)
}
