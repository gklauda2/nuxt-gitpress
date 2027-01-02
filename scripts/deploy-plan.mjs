// What `plainpress deploy` does, as a list of steps: kept apart from running
// them, so that it can be shown (`--dry-run`) and tested.

/** Whether `npm run build` of the blog builds site and administration for one project; `gitpress` is the command of blogs from before the software was renamed. */
export function isOneProject(manifest) {
  return /\b(?:plain|git)press build\b.*--one-project\b/.test(manifest?.scripts?.build ?? '')
}

/**
 * `owner/name` of a GitHub repository from the address of a remote, in any
 * of the forms git accepts; `undefined` for another host.
 */
export function repositoryOfRemote(address) {
  const text = String(address ?? '').trim()
  // An SSH alias (`git@github-work:owner/name.git`) stands for github.com.
  const match = /^(?:https?:\/\/(?:[^@/]+@)?github\.com\/|ssh:\/\/git@github[^/]*\/|git@github[^:]*:)([^/\s]+)\/([^/\s]+?)(?:\.git)?\/?$/i.exec(text)
  return match ? `${match[1]}/${match[2]}` : undefined
}

/** A project name Vercel accepts, or `undefined`. */
export function projectName(raw) {
  const name = String(raw ?? '').trim().toLowerCase()
  return /^[a-z0-9](?:[a-z0-9-]{0,98}[a-z0-9])?$/.test(name) && !name.includes('--') ? name : undefined
}

/**
 * The domain as given, split into the address the blog is reached at and the
 * one that leads there: `example.org` gets `www.example.org` led to it, and
 * the other way round. A deeper name (`blog.example.org`) stands alone.
 */
export function domainPlan(raw) {
  const main = String(raw ?? '').trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/.*$/, '')
  if (!/^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/.test(main)) return undefined
  const labels = main.split('.')
  if (labels[0] === 'www') return { main, other: labels.slice(1).join('.') }
  if (labels.length === 2) return { main, other: `www.${main}` }
  return { main, other: undefined }
}

/** The rule for `vercel.json` that leads the second address to the first. */
export function hostRedirect({ main, other }) {
  return {
    source: '/(.*)',
    has: [{ type: 'host', value: other }],
    destination: `https://${main}/$1`,
    permanent: true
  }
}

/** `vercel.json` with that rule; a rule for the same host is replaced. */
export function withHostRedirect(config, domain) {
  if (!domain?.other) return config
  const rule = hostRedirect(domain)
  const kept = (config.redirects ?? []).filter(entry => !(entry.has ?? []).some(part => part.type === 'host' && part.value === domain.other))
  return { ...config, redirects: [...kept, rule] }
}

/**
 * The calls of the Vercel CLI, in order. How to build is in the `vercel.json`
 * of the blog. A step with `value` gets it on standard input, never as an
 * argument; what is `secret` cannot be read at Vercel afterwards either.
 */
export function deployPlan({ project, repository, domain }) {
  const steps = [
    { label: `Project ${project}`, args: ['project', 'create', project], mayExist: true },
    { label: `Repository ${repository} for ${project}`, connect: project, args: ['git', 'connect', `https://github.com/${repository}`, '--yes'], mayExist: true }
  ]
  for (const name of [domain?.main, domain?.other].filter(Boolean)) {
    steps.push({ label: `Domain ${name}`, args: ['domains', 'add', name, project], mayExist: true })
  }
  const variable = (name, value, secret = false) => ({
    label: `Variable ${name}`,
    args: ['env', 'add', name, '--environment', 'production', '--project', project, '--force', ...(secret ? ['--sensitive'] : [])],
    value
  })
  steps.push(
    variable('NUXT_APP_SECRET', 'random', true),
    variable('NUXT_OAUTH_GITHUB_CLIENT_ID', 'clientId'),
    variable('NUXT_EDITOR_APP_NAME', 'appName')
  )
  return steps
}

/** One argument for a command line run through a shell, on any system. */
export function quoteArg(arg) {
  const text = String(arg)
  if (/^[A-Za-z0-9_./:=@-]+$/.test(text)) return text
  if (/["%!$`\\\r\n]/.test(text)) throw new Error(`Cannot be passed safely: ${text}`)
  return `"${text}"`
}
