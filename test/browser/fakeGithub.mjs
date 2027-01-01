// GitHub as far as the administration talks to it, kept in memory: the sign-in,
// the files of one repository and the commits on its branch. The administration
// under test is the real one, server included; only the addresses it calls lead
// here. Checksums are those Git computes, and a write that is not based on the
// present version is refused with the status GitHub uses.
//
// Whatever is not known here is answered with 501 and remembered in `unknown`,
// so that a new kind of request shows up in a test instead of passing by.
import { createHash } from 'node:crypto'
import { createServer } from 'node:http'

export const REPOSITORY = 'test/blog'
const BRANCH = 'main'
// Who can sign in, with their number. The repository belongs to the first one.
const PEOPLE = { writer: 7, colleague: 8 }

const sha1 = value => createHash('sha1').update(value).digest('hex')
const blobSha = content => sha1(Buffer.concat([Buffer.from(`blob ${content.length}\0`), content]))

class Refused extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

export function createFakeGithub() {
  const blobs = new Map()
  // A tree is a map from path to checksum, whatever folders it has.
  const trees = new Map()
  const commits = new Map()
  let head = ''
  let count = 0
  const unknown = []
  let held = Promise.resolve()
  let signingIn = 'writer'

  function store(content) {
    const sha = blobSha(content)
    blobs.set(sha, content)
    return sha
  }

  function storeTree(files) {
    const sha = sha1(JSON.stringify([...files].sort()))
    trees.set(sha, files)
    return sha
  }

  function addCommit(message, tree, parents) {
    const sha = sha1(`commit ${count++} ${tree} ${message}`)
    commits.set(sha, { sha, message, tree, parents, date: new Date(Date.UTC(2026, 0, 1, 0, count)).toISOString() })
    return sha
  }

  const filesOf = commit => trees.get(commits.get(commit).tree)

  /** One commit on the branch, as anyone could make it. `null` takes a file out. */
  function commit(message, changes) {
    const files = new Map(filesOf(head))
    for (const [path, text] of Object.entries(changes)) {
      if (text === null) files.delete(path)
      else files.set(path, store(Buffer.from(text)))
    }
    head = addCommit(message, storeTree(files), [head])
  }

  function reset(texts) {
    for (const kept of [blobs, trees, commits]) kept.clear()
    unknown.length = 0
    held = Promise.resolve()
    count = 0
    head = addCommit('Start', storeTree(new Map(Object.entries(texts).map(([path, text]) => [path, store(Buffer.from(text))]))), [])
  }

  function read(path) {
    const sha = filesOf(head).get(path)
    return sha === undefined ? undefined : blobs.get(sha)
  }

  /** The commits since the start, the oldest first, with the files each one changed. */
  function log() {
    const list = []
    for (let at = commits.get(head); at.parents.length; at = commits.get(at.parents[0])) {
      const before = filesOf(at.parents[0])
      const after = trees.get(at.tree)
      const files = [...new Set([...before.keys(), ...after.keys()])].filter(path => before.get(path) !== after.get(path)).sort()
      list.unshift({ message: at.message, files })
    }
    return list
  }

  /** What a commit changed, as GitHub lists it; a rename is a file that went and one that came. */
  function changesOf(commit) {
    const before = commit.parents.length ? filesOf(commit.parents[0]) : new Map()
    const after = trees.get(commit.tree)
    return [...new Set([...before.keys(), ...after.keys()])]
      .filter(path => before.get(path) !== after.get(path))
      .map(filename => ({ filename, status: !before.has(filename) ? 'added' : after.has(filename) ? 'modified' : 'removed' }))
  }

  // --- the calls of the administration ---------------------------------------

  function graphql({ query, variables }) {
    const answer = repository => ({ data: { repository } })
    // The names of a folder: `main:content/posts`
    if (query.includes('... on Tree')) {
      const [branch, folder] = variables.expression.split(':')
      if (branch !== BRANCH) return answer({ object: null })
      const dir = `${folder}/`
      const entries = [...filesOf(head)]
        .filter(([path]) => path.startsWith(dir) && !path.slice(dir.length).includes('/'))
        .map(([path, oid]) => ({ name: path.slice(dir.length), oid, type: 'blob' }))
      return answer({ object: entries.length ? { entries } : null })
    }
    // The contents of many files at once
    const asked = [...query.matchAll(/(f\d+): object\(oid: "([0-9a-f]+)"\)/g)]
    if (asked.length) {
      return answer(Object.fromEntries(asked.map(([, field, oid]) => [field, blobs.has(oid) ? { text: blobs.get(oid).toString('utf8'), isTruncated: false } : null])))
    }
    // The versions of a file, and how long earlier builds took
    if (query.includes('history(')) {
      const nodes = []
      for (let at = commits.get(variables.from === BRANCH || !variables.from ? head : variables.from); at; at = commits.get(at.parents[0])) {
        const files = changesOf(at)
        const here = files.find(file => file.filename === variables.path)
        if (here) nodes.push({ oid: at.sha, committedDate: at.date, messageHeadline: at.message, changedFilesIfAvailable: files.length, file: here.status === 'removed' ? null : { oid: trees.get(at.tree).get(variables.path) } })
      }
      return answer({ object: { history: { nodes, pageInfo: { hasNextPage: false } } } })
    }
    throw new Refused(501, 'Unknown query')
  }

  function writeFile(path, body) {
    if (body.branch !== BRANCH) throw new Refused(404, 'Branch not found')
    const files = new Map(filesOf(head))
    const present = files.get(path)
    // As GitHub does it: a file that is there is replaced only by naming its version.
    if (present && !body.sha) throw new Refused(422, 'Invalid request. "sha" wasn\'t supplied.')
    if ((present || body.sha) && present !== body.sha) throw new Refused(409, `${path} does not match ${body.sha}`)
    return files
  }

  function handle(method, path, query, body, login) {
    if (path === '/graphql' && method === 'POST') return graphql(body)
    if (path === '/user') return { login, id: PEOPLE[login], name: login, avatar_url: '' }

    const repo = `/repos/${REPOSITORY}`
    if (path === repo) return { private: true, html_url: `https://github.com/${REPOSITORY}`, owner: { login: 'writer', id: 7, type: 'User' }, permissions: { push: true } }
    const rest = path.startsWith(`${repo}/`) ? path.slice(repo.length) : ''

    const file = /^\/contents\/(.+)$/.exec(rest)?.[1]
    if (file && method === 'GET') {
      const sha = filesOf(head).get(file)
      if (!sha || (query.has('ref') && query.get('ref') !== BRANCH)) throw new Refused(404, 'Not Found')
      return { sha, content: blobs.get(sha).toString('base64'), encoding: 'base64' }
    }
    if (file && (method === 'PUT' || method === 'DELETE')) {
      const files = writeFile(file, body)
      if (method === 'PUT') files.set(file, store(Buffer.from(body.content, 'base64')))
      else files.delete(file)
      head = addCommit(body.message, storeTree(files), [head])
      return { content: method === 'PUT' ? { sha: files.get(file) } : null, commit: { sha: head } }
    }

    if (rest === `/git/ref/heads/${BRANCH}`) return { object: { sha: head } }
    if (rest === `/git/refs/heads/${BRANCH}` && method === 'PATCH') {
      const next = commits.get(body.sha)
      if (!next) throw new Refused(422, 'Object does not exist')
      // GitHub would do it, and the work of others would be gone.
      if (body.force) throw new Refused(501, 'The branch only moves forward')
      if (!next.parents.includes(head)) throw new Refused(422, 'Update is not a fast forward')
      head = body.sha
      return { object: { sha: head } }
    }
    if (rest === '/git/blobs' && method === 'POST') return { sha: store(Buffer.from(body.content, body.encoding === 'base64' ? 'base64' : 'utf8')) }
    const blob = /^\/git\/blobs\/([0-9a-f]+)$/.exec(rest)?.[1]
    if (blob && blobs.has(blob)) return { content: blobs.get(blob).toString('base64'), encoding: 'base64' }

    if (rest === '/git/trees' && method === 'POST') {
      if (!trees.has(body.base_tree)) throw new Refused(422, 'base_tree is not a valid tree')
      const files = new Map(trees.get(body.base_tree))
      for (const entry of body.tree) {
        if (entry.sha === null ? !files.has(entry.path) : !blobs.has(entry.sha)) throw new Refused(422, `${entry.path}: no such object`)
        if (entry.sha === null) files.delete(entry.path)
        else files.set(entry.path, entry.sha)
      }
      return { sha: storeTree(files) }
    }
    const tree = /^\/git\/trees\/([^/]+)$/.exec(rest)?.[1]
    if (tree && query.has('recursive')) {
      const files = tree === BRANCH ? filesOf(head) : trees.get(tree)
      if (!files) throw new Refused(404, 'Not Found')
      return { truncated: false, tree: [...files].map(([name, sha]) => ({ path: name, type: 'blob', mode: '100644', sha, size: blobs.get(sha).length })) }
    }

    if (rest === '/git/commits' && method === 'POST') return { sha: addCommit(body.message, body.tree, body.parents) }
    const known = commits.get(/^\/git\/commits\/([0-9a-f]+)$/.exec(rest)?.[1])
    if (known) return { sha: known.sha, tree: { sha: known.tree } }
    const asked = commits.get(/^\/commits\/([0-9a-f]+)$/.exec(rest)?.[1])
    if (asked) return { sha: asked.sha, parents: asked.parents.map(sha => ({ sha })), files: changesOf(asked) }
    // No host reports on a build here.
    if (/^\/commits\/[0-9a-f]+\/status$/.test(rest)) return { statuses: [] }

    throw new Refused(501, 'Unknown request')
  }

  const server = createServer(async (request, response) => {
    const url = new URL(request.url, 'http://localhost')
    const chunks = []
    for await (const chunk of request) chunks.push(chunk)
    const text = Buffer.concat(chunks).toString('utf8')
    const send = (status, value) => {
      response.writeHead(status, { 'Content-Type': 'application/json' })
      response.end(JSON.stringify(value))
    }

    // The way through GitHub when signing in: it leads straight back.
    if (url.pathname === '/login/oauth/authorize') {
      const back = new URL(url.searchParams.get('redirect_uri'))
      back.searchParams.set('code', `code-${signingIn}`)
      back.searchParams.set('state', url.searchParams.get('state') ?? '')
      response.writeHead(302, { Location: back.href })
      return response.end()
    }
    if (url.pathname === '/login/oauth/access_token') return send(200, { access_token: `token-${signingIn}`, token_type: 'bearer', scope: '' })

    const login = /^(?:bearer|token) token-(\w+)$/i.exec(request.headers.authorization ?? '')?.[1]
    if (!login || !PEOPLE[login]) return send(401, { message: 'Bad credentials' })
    if (request.method === 'PUT') await held
    try {
      send(200, handle(request.method, decodeURIComponent(url.pathname), url.searchParams, text ? JSON.parse(text) : undefined, login))
    } catch (error) {
      if (!(error instanceof Refused) || error.status === 501) unknown.push(`${request.method} ${url.pathname}: ${error.message}`)
      send(error.status ?? 500, { message: error.message })
    }
  })

  return {
    reset, commit, log, unknown,
    /** Whose account the next sign-in is. */
    signInAs: (login) => { signingIn = login },
    /** Lets every save wait until the returned function is called. */
    hold() {
      let release
      held = new Promise((resolve) => { release = resolve })
      return release
    },
    /** A text file of the branch as it is now; `undefined` if there is none. */
    text: path => read(path)?.toString('utf8'),
    bytes: read,
    paths: () => [...filesOf(head).keys()],
    listen: () => new Promise((resolve, reject) => {
      server.once('error', reject)
      server.listen(0, '127.0.0.1', () => resolve(`http://127.0.0.1:${server.address().port}`))
    }),
    close: () => new Promise((resolve) => {
      server.close(resolve)
      server.closeAllConnections()
    })
  }
}
