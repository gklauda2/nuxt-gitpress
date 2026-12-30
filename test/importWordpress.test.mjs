// node --test test/
//
// A small old blog on this machine, its export, and the whole way from there:
// what the browser passes on, what the importer makes of it, and the run at
// GitHub against a repository in a folder and a stand-in for the API.
import assert from 'node:assert/strict'
import { execFile, execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, before, describe, test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { gunzipSync, gzipSync } from 'node:zlib'
import sharp from 'sharp'
import { isActiveDrawing, isSameFile } from '../scripts/import-files.mjs'
import { ExportReader, readExport } from '../layers/editor/shared/utils/wordpressExport.ts'

const parent = mkdtempSync(join(tmpdir(), 'gitpress-import-test-'))
const script = name => fileURLToPath(new URL(`../scripts/${name}`, import.meta.url))
const drawings = { 'plain.svg': '<svg xmlns="http://www.w3.org/2000/svg"><path d="M0 0"/></svg>', 'evil.svg': '<svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)"/>' }
const frames = Buffer.concat([Buffer.alloc(300, 0), Buffer.alloc(300, 200)])
const animation = await sharp(frames, { raw: { width: 10, height: 20, channels: 3, pageHeight: 10 } }).webp({ loop: 0 }).toBuffer()

const asked = []
// What the old blog does with a request besides; `true` if it has answered.
// Only for tests that run alone: the ones at the same time share the server.
let instead
let blog
let base

const cdata = value => `<![CDATA[${value}]]>`
const item = ({ id, type = 'post', status = 'publish', title = `Post ${id}`, name = `post-${id}`, date = '2015-03-02 10:00:00', link = `${base}/2015/03/${name}/`, content = 'Text', password = '', more = '' }) => `<item>
<title>${cdata(title)}</title><link>${link}</link><dc:creator>${cdata('secret-account')}</dc:creator>
<content:encoded>${cdata(content)}</content:encoded><excerpt:encoded>${cdata('')}</excerpt:encoded>
<wp:post_id>${id}</wp:post_id><wp:post_date>${cdata(date)}</wp:post_date><wp:post_name>${cdata(name)}</wp:post_name>
<wp:status>${cdata(status)}</wp:status><wp:post_parent>0</wp:post_parent><wp:menu_order>0</wp:menu_order>
<wp:post_type>${cdata(type)}</wp:post_type><wp:post_password>${cdata(password)}</wp:post_password><wp:is_sticky>0</wp:is_sticky>
${more}</item>`
const file = (id, path, address = `${base}/wp-content/uploads/${path}`) => item({
  id, type: 'attachment', status: 'inherit', title: path, name: `file-${id}`,
  more: `<wp:attachment_url>${cdata(address)}</wp:attachment_url><wp:postmeta><wp:meta_key>${cdata('_wp_attached_file')}</wp:meta_key><wp:meta_value>${cdata(path)}</wp:meta_value></wp:postmeta>`
})
const wxr = (items, head = '') => `<?xml version="1.0" encoding="UTF-8" ?>
<!-- This is a WordPress eXtended RSS file -->
<rss version="2.0"><channel><title>Old Blog</title><link>${base}</link><wp:wxr_version>1.2</wp:wxr_version>
<wp:base_site_url>${base}</wp:base_site_url><wp:base_blog_url>${base}</wp:base_blog_url>
<wp:author><wp:author_email>${cdata('mail@example.org')}</wp:author_email></wp:author>
<wp:category><wp:category_nicename>${cdata('news')}</wp:category_nicename><wp:cat_name>${cdata('News')}</wp:cat_name></wp:category>${head}
${items.join('\n')}
</channel></rss>
`

const comment = `<wp:comment><wp:comment_author_email>${cdata('reader@example.org')}</wp:comment_author_email><wp:comment_content>${cdata('Hello </item>')}</wp:comment_content></wp:comment>`

function wholeExport() {
  const uploads = `${base}/wp-content/uploads`
  return wxr([
    item({ id: 1, title: 'Hello', name: 'hello', content: `A tag in a text: </item> and <item>.\n\n<a href="${uploads}/2015/03/photo.jpg"><img src="${uploads}/2015/03/photo-300x200.jpg" alt="Lake"></a>`, more: comment }),
    item({ id: 7, title: 'Second', name: 'second', content: `<img src="${uploads}/2015/03/gone.jpg" alt=""> <img src="${uploads}/2015/03/lost-300x200.jpg" alt=""> <a href="${base}/2015/03/hello/">first</a> <a href="${uploads}/2015/03/paper.pdf">Paper</a>` }),
    item({ id: 8, title: 'With password', name: 'locked', password: 'swordfish' }),
    item({ id: 9, title: 'Draft', name: 'draft', status: 'draft' }),
    item({ id: 10, type: 'page', title: 'About', name: 'about', link: `${base}/about/` }),
    item({ id: 11, type: 'revision', status: 'inherit' }),
    item({ id: 12, status: 'trash' }),
    file(20, '2015/03/photo.jpg'), file(21, '2015/03/gone.jpg'), file(22, '2015/03/lost.jpg'), file(23, '2015/03/paper.pdf'), file(24, '2015/03/soft404.jpg')
  ])
}

function newSite(name) {
  const site = join(parent, name)
  for (const folder of ['content/posts', 'content/pages', 'public']) mkdirSync(join(site, folder), { recursive: true })
  writeFileSync(join(site, 'nuxt.config.ts'), 'export default {}\n')
  writeFileSync(join(site, 'content', 'settings.yml'), 'title: New\nurl: \'\'\n')
  // The example a new blog begins with has the number 1 as well.
  writeFileSync(join(site, 'content', 'posts', '2026-01-01-welcome.md'), '---\npostId: 1\ntitle: "Welcome"\ndate: 2026-01-01\n---\n\nHello\n')
  return site
}

function run(command, args, options = {}) {
  return new Promise((done) => {
    execFile(command, args, { encoding: 'utf8', ...options }, (error, stdout, stderr) => done({ code: error ? error.code ?? 1 : 0, out: stdout + stderr }))
  })
}
const pack = (parts, length = 7) => {
  const reader = new ExportReader()
  let out = ''
  for (const [index, text] of parts.entries()) {
    for (let at = 0; at < text.length; at += length) out += reader.read(text.slice(at, at + length))
    out += reader.finish(index === parts.length - 1)
  }
  return { out, summary: reader.summary }
}

before(async () => {
  const photo = await sharp({ create: { width: 1000, height: 600, channels: 3, background: '#3a7' } }).jpeg().toBuffer()
  const small = await sharp({ create: { width: 300, height: 200, channels: 3, background: '#a37' } }).jpeg().toBuffer()
  blog = createServer((request, response) => {
    asked.push(request.url)
    if (instead?.(request, response)) return
    const name = request.url.split('?')[0].split('/').pop()
    if (request.url === '/') return response.writeHead(200, { 'Content-Type': 'text/html' }).end('<h1>Old Blog</h1>')
    if (drawings[name]) return response.writeHead(200, { 'Content-Type': 'image/svg+xml' }).end(drawings[name])
    if (name === 'moving.webp') return response.writeHead(200, { 'Content-Type': 'image/webp' }).end(animation)
    if (name === 'photo.jpg') return response.writeHead(200, { 'Content-Type': 'image/jpeg' }).end(photo)
    if (name === 'lost-300x200.jpg') return response.writeHead(200, { 'Content-Type': 'image/jpeg' }).end(small)
    if (name === 'paper.pdf') return response.writeHead(200, { 'Content-Type': 'application/pdf' }).end('%PDF-1.4')
    if (name === 'soft404.jpg') return response.writeHead(200, { 'Content-Type': 'text/html' }).end('<h1>Not found</h1>')
    response.writeHead(404).end()
  })
  await new Promise(resolve => blog.listen(0, '127.0.0.1', resolve))
  base = `http://127.0.0.1:${blog.address().port}`
})
after(() => {
  blog.close()
  rmSync(parent, { recursive: true, force: true })
})

test('the browser passes on what the import needs, and no more', () => {
  const { out, summary } = pack([wholeExport()])
  assert.deepEqual(summary, { title: 'Old Blog', address: base, posts: 4, pages: 1, drafts: 2, locked: 1, files: 5, comments: 1 })
  for (const secret of ['secret-account', 'mail@example.org', 'reader@example.org', 'swordfish']) assert.ok(!out.includes(secret), secret)
  assert.ok(out.includes('A tag in a text: </item> and <item>.'))
  assert.equal(out.match(/<item>\n/g).length, 10)
  assert.ok(out.endsWith('</channel></rss>\n'))
})

test('the pieces a file arrives in make no difference', () => {
  const text = wholeExport()
  const whole = pack([text], text.length).out
  for (const length of [1, 2, 13, 100]) assert.equal(pack([text], length).out, whole)
})

test('a blog split into several files becomes one export without doubles', () => {
  const { out, summary } = pack([wxr([item({ id: 1 }), item({ id: 2 })]), wxr([item({ id: 2 }), item({ id: 3 })])])
  assert.equal(summary.posts, 3)
  assert.equal(out.match(/<channel>/g).length, 1)
  assert.equal(out.match(/<\/rss>/g).length, 1)
})

test('other files and halves of an export are refused by name', () => {
  const refused = (text, problem) => assert.throws(() => pack([text]), { problem })
  refused(wholeExport().slice(0, 2500), 'incomplete')
  refused(wxr([item({ id: 1 })]).replace('</rss>', ''), 'incomplete')
  assert.throws(() => pack([wxr([item({ id: 1 })]), wxr([item({ id: 1 })]).replaceAll(base, 'https://other.example')]), { problem: 'mixed' })
  assert.equal(pack([`${wxr([item({ id: 1 })])}\n\n\n\n\n<!-- Performance optimized by a plugin -->\n`]).summary.posts, 1)
  refused('PK\u0003\u0004 something', 'zip')
  refused('<?xml version="1.0"?><feed xmlns="http://www.w3.org/2005/Atom"><entry/></feed>', 'blogger')
  refused('<html><body>No</body></html>', 'foreign')
})

test('what the browser packs can be unpacked', async () => {
  const text = wholeExport()
  const { packed, summary } = await readExport([new File([text], 'export.xml')])
  assert.equal(summary.posts, 4)
  assert.equal(gunzipSync(Buffer.from(await packed.arrayBuffer())).toString(), pack([text]).out)
  await assert.rejects(readExport([new File([text.slice(0, 2500)], 'half.xml')]), { problem: 'incomplete' })
})

function checkSite(site) {
  const read = path => readFileSync(join(site, ...path.split('/')), 'utf8')
  const uploads = readdirSync(join(site, 'public/uploads/2015/03')).sort()
  assert.deepEqual(uploads, ['lost-300x200.avif', 'paper.pdf', 'photo.480.avif', 'photo.960.avif', 'photo.avif'])

  // The number 1 belongs to another post here; the old address leads on.
  const hello = read('content/posts/2015-03-02-hello.md')
  assert.match(hello, /^postId: 10$/m)
  assert.match(hello, /!\[Lake\]\(\/uploads\/2015\/03\/photo\.avif\)/)
  assert.match(read('content/posts/2026-01-01-welcome.md'), /postId: 1\n/)

  const second = read('content/posts/2015-03-02-second.md')
  assert.match(second, /^postId: 7$/m)
  // The original of one image is gone, the copy the text shows is not; the other keeps its old address.
  assert.ok(second.includes('](/uploads/2015/03/lost-300x200.avif)'), second)
  assert.ok(second.includes(`${base}/wp-content/uploads/2015/03/gone.jpg`), second)
  assert.ok(second.includes('](/uploads/2015/03/paper.pdf)'), second)

  assert.match(read('content/posts/2015-03-02-locked.md'), /^draft: true$/m)
  assert.match(read('content/posts/2015-03-02-draft.md'), /^draft: true$/m)
  assert.ok(existsSync(join(site, 'content/pages/about.md')))
}

test('the importer fetches the files from the old blog', async () => {
  const site = newSite('direct')
  const source = join(parent, 'export.xml')
  writeFileSync(source, pack([wholeExport()]).out)
  const first = await run(process.execPath, [script('import-wordpress.mjs'), site, source, '--fetch', '--patience', '0'])
  assert.equal(first.code, 0, first.out)
  checkSite(site)

  // Once more: nothing is written twice, and nothing fetched that is there.
  const before = asked.filter(url => url.endsWith('/photo.jpg')).length
  const again = await run(process.execPath, [script('import-wordpress.mjs'), site, source, '--fetch', '--patience', '0'])
  assert.match(again.out, /posts: 0, pages: 0 .*already there and skipped: 5/)
  assert.match(readFileSync(join(site, '.data/import-report.txt'), 'utf8'), /SKIPPED page 10 "About"/)
  assert.equal(asked.filter(url => url.endsWith('/photo.jpg')).length, before)
  assert.equal(readdirSync(join(site, 'content/posts')).length, 5)

  // Without the record the files are recognized by what is in them.
  rmSync(join(site, '.data'), { recursive: true })
  await run(process.execPath, [script('import-wordpress.mjs'), site, source, '--fetch', '--patience', '0'])
  assert.equal(readdirSync(join(site, 'public/uploads/2015/03')).length, 5)
})

async function importInto(name, xml, { prepare, args = [] } = {}) {
  const site = newSite(name)
  prepare?.(site)
  const source = join(parent, `${name}.xml`)
  writeFileSync(source, pack([xml]).out)
  const start = () => run(process.execPath, [script('import-wordpress.mjs'), site, source, '--fetch', '--patience', '0', ...args])
  const read = path => readFileSync(join(site, ...path.split('/')), 'utf8')
  return { site, start, read, ...await start() }
}

test('a server that has had enough stops the import instead of losing the rest', async () => {
  let handedOut = 0
  instead = (request, response) => /photo\d+/.test(request.url) && (handedOut++ < 3
    ? response.writeHead(200, { 'Content-Type': 'application/pdf' }).end(request.url)
    : response.writeHead(403).end())
  try {
    const files = Array.from({ length: 8 }, (_, index) => file(50 + index, `2015/03/photo${index}.pdf`))
    const { code, out, site, start } = await importInto('refused', wxr([item({ id: 3 }), ...files]))
    assert.equal(code, 1, out)
    assert.equal(readdirSync(join(site, 'content/posts')).length, 1)
    assert.equal(readdirSync(join(site, 'public/uploads/2015/03')).length, 3)
    handedOut = -1000
    const again = await start()
    assert.equal(again.code, 0, again.out)
    assert.equal(readdirSync(join(site, 'public/uploads/2015/03')).length, 8)
  }
  finally {
    instead = undefined
  }
})

test('a server that knows nothing any more does not make the rest count as gone', async () => {
  let handedOut = 0
  instead = (request, response) => /photo\d+/.test(request.url) && (handedOut++ < 3
    ? response.writeHead(200, { 'Content-Type': 'application/pdf' }).end(request.url)
    : response.writeHead(404).end())
  try {
    const { code, out, start, site } = await importInto('forgetful', wxr([item({ id: 3 }), ...Array.from({ length: 9 }, (_, index) => file(50 + index, `2015/03/photo${index}.pdf`))]), { args: ['--record', join(parent, 'forgetful.json')] })
    assert.equal(code, 1, out)
    handedOut = -1000
    const again = await start()
    assert.equal(again.code, 0, again.out)
    assert.equal(readdirSync(join(site, 'public/uploads/2015/03')).length, 9)
  }
  finally {
    instead = undefined
  }
})

// --- The run at GitHub -------------------------------------------------------

const git = (cwd, ...args) => execFileSync('git', ['-c', 'user.name=Test', '-c', 'user.email=test@example.org', '-c', 'core.autocrlf=false', ...args], { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim()

async function atGithub(name, { between, onStatus, xml = wholeExport() } = {}) {
  const origin = join(parent, `${name}.git`)
  const site = newSite(name)
  git(parent, 'init', '--quiet', '--bare', '-b', 'main', origin)
  git(site, 'init', '--quiet', '-b', 'main')
  git(site, 'remote', 'add', 'origin', origin)
  git(site, 'add', '.')
  git(site, 'commit', '--quiet', '-m', 'Blog')
  git(site, 'push', '--quiet', 'origin', 'main')

  git(site, 'checkout', '--quiet', '-b', 'gitpress-import')
  mkdirSync(join(site, 'gitpress-import'))
  const packed = gzipSync(pack([xml]).out)
  writeFileSync(join(site, 'gitpress-import', 'part-000'), packed.subarray(0, 300))
  writeFileSync(join(site, 'gitpress-import', 'part-001'), packed.subarray(300))
  writeFileSync(join(site, 'gitpress-import', 'start.json'), JSON.stringify({ branch: 'main', dir: '', message: 'Blog imported' }))
  git(site, 'add', '.')
  git(site, 'commit', '--quiet', '-m', 'Import')
  git(site, 'push', '--quiet', 'origin', 'gitpress-import')
  const start = git(site, 'rev-parse', 'HEAD')

  between?.({ origin, site })

  const statuses = []
  const once = async () => {
  const api = createServer((request, response) => {
    let body = ''
    request.on('data', (chunk) => { body += chunk })
    request.on('end', () => {
      onStatus?.(JSON.parse(body).description, { origin })
      statuses.push({ url: request.url, access: request.headers.authorization, ...JSON.parse(body) })
      response.writeHead(201).end('{}')
    })
  })
  await new Promise(resolve => api.listen(0, '127.0.0.1', resolve))
  const temp = mkdtempSync(join(parent, 'runner-'))
  const result = await run(process.execPath, [script('import-github.mjs')], {
    cwd: site,
    env: {
      ...process.env,
      IMPORT_PATIENCE: '0', GH_TOKEN: 'test-token', GITHUB_API_URL: `http://127.0.0.1:${api.address().port}`, GITHUB_SERVER_URL: 'https://github.example', GITHUB_REPOSITORY: 'somebody/blog',
      GITHUB_REPOSITORY_OWNER: 'somebody', GITHUB_REPOSITORY_OWNER_ID: '42', GITHUB_RUN_ID: '1', GITHUB_SHA: start, RUNNER_TEMP: temp,
      GITHUB_OUTPUT: join(temp, 'output'), GITHUB_STEP_SUMMARY: join(temp, 'summary')
    }
  })
  api.close()
  return { ...result, origin, site, start, statuses, temp }
  }
  const again = async () => {
    git(site, 'checkout', '--quiet', '--force', start)
    return once()
  }
  return { ...await once(), again }
}

test('files that are not to be had do not end the import, however many they are', async () => {
  const many = Array.from({ length: 45 }, (_, index) => file(50 + index, `2015/03/photo${index}.pdf`))
  const answerTo = status => (request, response) => {
    // This server does not like additions to an address.
    if (request.url.includes('?')) return response.writeHead(400).end() || true
    return /photo[012]\.pdf/.test(request.url)
      ? response.writeHead(200, { 'Content-Type': 'application/pdf' }).end(request.url)
      : /photo\d+/.test(request.url) && response.writeHead(status, { 'Content-Type': 'text/html' }).end('<h1>Home</h1>')
  }
  try {
    instead = answerTo(200)
    const home = await importInto('home', wxr([item({ id: 3 }), ...many]))
    assert.equal(home.code, 0, home.out)
    // Refusals could be a limit: one stop, and the next go comes to the end.
    instead = answerTo(403)
    const refused = await importInto('forbidden', wxr([item({ id: 3 }), ...many]), { args: ['--record', join(parent, 'forbidden.json')] })
    assert.equal(refused.code, 1)
    const again = await refused.start()
    assert.equal(again.code, 0, again.out)
  }
  finally {
    instead = undefined
  }
})

test('each go at a server that refuses after some files gets further', async () => {
  let handedOut = 0
  instead = (request, response) => /photo\d+/.test(request.url) && (handedOut++ < 4
    ? response.writeHead(200, { 'Content-Type': 'application/pdf' }).end(request.url)
    : response.writeHead(429).end())
  try {
    const xml = wxr([item({ id: 3 }), ...Array.from({ length: 6 }, (_, index) => file(50 + index, `2015/03/photo${index}.pdf`))])
    const first = await atGithub('limited', { xml })
    assert.equal(first.statuses.at(-1).description, 'failed reason=offline')
    assert.equal(git(first.origin, 'ls-tree', '-r', '--name-only', 'gitpress-import-files', 'public/uploads').split('\n').length, 4)
    handedOut = 0
    const second = await first.again()
    assert.equal(second.code, 0, second.out)
    assert.equal(git(first.origin, 'ls-tree', '-r', '--name-only', 'main', 'public/uploads').split('\n').length, 6)
  }
  finally {
    instead = undefined
  }
})

test('two pictures are the same only if they show the same', async () => {
  const page = async (words, name, format) => {
    const lines = words.map((word, index) => `<text x="60" y="${100 + index * 60}" font-size="36">${word}</text>`).join('')
    const path = join(parent, name)
    await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800"><rect width="1200" height="800" fill="#fff"/>${lines}</svg>`))[format]({ quality: 60 }).toFile(path)
    return path
  }
  const invoice = ['Invoice 2015', 'Paper, 20 sheets', 'Total 14.20', 'Thank you']
  const one = await page(invoice, 'one.jpg', 'jpeg')
  assert.ok(await isSameFile(one, await page(invoice, 'one.avif', 'avif'), true))
  assert.ok(!await isSameFile(one, await page(['Apple pie', 'Six apples and flour', 'Bake for an hour', 'Let it cool'], 'two.avif', 'avif'), true))
})

test('a drawing with a script is found, however it is hidden', () => {
  const check = (body) => {
    writeFileSync(join(parent, 'drawing.svg'), `<svg xmlns="http://www.w3.org/2000/svg">${body}</svg>`)
    return isActiveDrawing(join(parent, 'drawing.svg'))
  }
  for (const body of ['<script/>', '<a.b:script xmlns:a.b="x"/>', '<a href="java&#115;cript:alert(1)"/>', '<a href="java\nscript:alert(1)"/>', '<g/onload="x"/>']) assert.ok(check(body), body)
  assert.ok(!check('<title>Description: on site</title><path d="M0 0h9"/><style>.a{fill:red}</style>'))
})

describe('at the same time', { concurrency: 5 }, () => {
test('one file that cannot be reached does not hold up the others', async () => {
  const { code, out, read } = await importInto('dead', wxr([item({ id: 3 }), file(20, '2015/03/photo.jpg'), file(21, '2015/03/dead.jpg', 'http://127.0.0.1:9/wp-content/uploads/2015/03/dead.jpg')]))
  assert.equal(code, 0, out)
  assert.match(read('.data/import-report.txt'), /NOT FETCHED 2015\/03\/dead\.jpg/)
})

test('another file of the same name stays, and is not taken for the imported one', async () => {
  const { read, site } = await importInto('foreign', wholeExport(), {
    prepare(site) {
      mkdirSync(join(site, 'public/uploads/2015/03'), { recursive: true })
      writeFileSync(join(site, 'public/uploads/2015/03/photo.avif'), 'another picture')
    }
  })
  assert.equal(read('public/uploads/2015/03/photo.avif'), 'another picture')
  assert.match(read('content/posts/2015-03-02-hello.md'), /photo-2\.avif/)
  assert.ok(existsSync(join(site, 'public/uploads/2015/03/photo-2.480.avif')))
})

test('an untouched example page makes way, one of the blog does not', async () => {
  const page = text => site => writeFileSync(join(site, 'content/pages/about.md'), `---\ntitle: "About"\ndescription: "Who writes here"\n---\n\n${text}\n`)
  const export_ = wxr([item({ id: 10, type: 'page', title: 'About', name: 'about', content: 'Old page' })])
  const example = await importInto('example', export_, { prepare: page('Here is room for a few words about you and your blog.') })
  assert.match(example.read('content/pages/about.md'), /Old page/)
  const written = await importInto('written', export_, { prepare: page('We are us.') })
  assert.match(written.read('content/pages/about.md'), /We are us\./)
  assert.match(written.read('.data/import-report.txt'), /SKIPPED page 10 "About"/)
})

test('categories and tags in other scripts have the addresses the site gives them', async () => {
  const category = (name, slug) => `<wp:category><wp:category_nicename>${cdata(slug)}</wp:category_nicename><wp:cat_name>${cdata(name)}</wp:cat_name></wp:category>`
  const head = category('日本', encodeURIComponent('日本').toLowerCase()) + category('東京', 'tokyo') + category('Новости', 'novosti') + category('★', 'star')
  const terms = `<category domain="category" nicename="${encodeURIComponent('日本').toLowerCase()}">${cdata('日本')}</category><category domain="category" nicename="tokyo">${cdata('東京')}</category><category domain="category" nicename="novosti">${cdata('Новости')}</category><category domain="post_tag" nicename="guide">${cdata('ガイド')}</category>`
  const { code, out, read } = await importInto('scripts', wxr([item({ id: 3, content: `<a href="${base}/category/tokyo/">Tokyo</a> <a href="${base}/category/${encodeURIComponent('日本').toLowerCase()}/">Japan</a>`, more: terms })], head))
  assert.equal(code, 0, out)
  assert.match(read('content/categories.yml'), /日本[\s\S]*東京[\s\S]*Новости/)
  assert.match(read('content/posts/2015-03-02-post-3.md'), /\]\(\/category\/東京\/\).*\]\(\/category\/日本\/\)/)
  assert.match(read('.data/import-report.txt') + out, /category "★" has no letter/)
  const redirects = read('content/redirects.yml')
  assert.match(redirects, /from: \/category\/tokyo\/\s+to: \/category\/東京\//)
  assert.match(redirects, /from: \/tag\/guide\/\s+to: \/tag\/ガイド\//)
  assert.doesNotMatch(redirects, /\/\/$|from: \/category\/日本/m)
})

test('with --keep-originals images that differ only in their format do not share narrower versions', async () => {
  const { site } = await importInto('kept', wxr([item({ id: 3 }), file(20, '2015/03/photo.jpg'), file(21, '2015/03/photo.png', `${base}/lost-300x200.jpg`)]), { args: ['--keep-originals'] })
  assert.deepEqual(readdirSync(join(site, 'public/uploads/2015/03')).sort(), ['photo-2.png', 'photo.480.avif', 'photo.960.avif', 'photo.jpg'])
})

test('an animation is kept as it is', async () => {
  const { code, out, site } = await importInto('moving', wxr([item({ id: 3 }), file(20, '2015/03/moving.webp')]))
  assert.equal(code, 0, out)
  assert.deepEqual(readdirSync(join(site, 'public/uploads/2015/03')), ['moving.webp'])
})

test('files on another host, scaled originals and image services are recognized', async () => {
  const host = base.replace('127.0.0.1', 'localhost')
  const { read } = await importInto('hosts', wxr([
    item({ id: 3, name: 'hosts', content: `<img src="${host}/2015/03/photo.jpg?w=300" alt="one"> <img src="${base}/wp-content/uploads/2016/01/photo-1024x683.jpg" alt="two"> <img src="https://i0.wp.com/${base.slice(7)}/wp-content/uploads/2016/01/photo-scaled.jpg?fit=1" alt="three">` }),
    // As WordPress.com writes it: no path, only the address.
    item({ id: 20, type: 'attachment', status: 'inherit', more: `<wp:attachment_url>${cdata(`${host}/2015/03/photo.jpg`)}</wp:attachment_url>` }),
    file(21, '2016/01/photo-scaled.jpg', `${base}/wp-content/uploads/2015/03/photo.jpg`)
  ]))
  const text = read('content/posts/2015-03-02-hosts.md')
  assert.ok(text.includes('![one](/uploads/2015/03/photo.avif)'), text)
  assert.ok(text.includes('![two](/uploads/2016/01/photo-scaled.avif)'), text)
  assert.ok(text.includes('![three](/uploads/2016/01/photo-scaled.avif)'), text)
})

test('nothing comes in that a browser would run', async () => {
  const { site, read } = await importInto('active', wxr([item({ id: 3 }), file(20, '2015/03/plain.svg'), file(21, '2015/03/evil.svg'), file(22, '2015/03/page.html')]))
  assert.deepEqual(readdirSync(join(site, 'public/uploads/2015/03')), ['plain.svg'])
  assert.match(read('.data/import-report.txt'), /NOT TAKEN OVER 2015\/03\/evil\.svg[\s\S]*|NOT TAKEN OVER 2015\/03\/page\.html/)
})

test('an old blog that is offline stops the import before a text is written', async () => {
  const site = newSite('offline')
  const source = join(parent, 'offline.xml')
  writeFileSync(source, pack([wxr([item({ id: 5 }), file(6, '2015/03/a.jpg')]).replaceAll(base, 'http://127.0.0.1:9')]).out)
  const { code, out } = await run(process.execPath, [script('import-wordpress.mjs'), site, source, '--fetch', '--patience', '0'])
  assert.equal(code, 1)
  assert.match(out, /does not answer/)
  assert.equal(readdirSync(join(site, 'content/posts')).length, 1)
})

test('the run at GitHub brings everything in by one commit and cleans up', async () => {
  const { code, out, origin, start, statuses, temp } = await atGithub('run')
  assert.equal(code, 0, out)
  assert.equal(git(origin, 'branch', '--format=%(refname:short)'), 'main')
  assert.equal(git(origin, 'log', '--format=%s|%an|%ae', 'main'), 'Blog imported|somebody|42+somebody@users.noreply.github.com\nBlog|Test|test@example.org')

  const copy = join(parent, 'run-copy')
  git(parent, 'clone', '--quiet', origin, copy)
  checkSite(copy)
  assert.ok(!existsSync(join(copy, 'gitpress-import')))

  assert.ok(statuses.every(status => status.url === `/repos/somebody/blog/statuses/${start}` && status.access === 'Bearer test-token'))
  assert.equal(statuses.at(-1).state, 'success')
  assert.equal(statuses.at(-1).description, `done posts=4 pages=1 files=3 missing=3 skipped=0 commit=${git(origin, 'rev-parse', 'main')}`)
  assert.match(readFileSync(join(temp, 'summary'), 'utf8'), /MISSING 2015\/03\/gone\.jpg/)
})

test('a post saved during the import is kept, an earlier run is gone on from', async () => {
  const { code, out, origin } = await atGithub('late', {
    between({ origin, site }) {
      // Written by somebody while the import was waiting.
      const other = join(parent, 'late-other')
      git(parent, 'clone', '--quiet', origin, other)
      writeFileSync(join(other, 'content/posts/2026-02-02-new.md'), '---\npostId: 2\ntitle: "New"\ndate: 2026-02-02\n---\n\nNew\n')
      git(other, 'add', '.')
      git(other, 'commit', '--quiet', '-m', 'New post')
      git(other, 'push', '--quiet', 'origin', 'main')
      // What a run before this one had got as far as.
      git(site, 'checkout', '--quiet', '-b', 'earlier')
      mkdirSync(join(site, 'public/uploads/2015/03'), { recursive: true })
      writeFileSync(join(site, 'public/uploads/2015/03/paper.pdf'), 'from the earlier run')
      writeFileSync(join(site, 'gitpress-import/record.json'), JSON.stringify({ blog: base.slice(7), good: [], files: { '2015/03/paper.pdf': { target: '2015/03/paper.pdf' } }, texts: [], searched: false }))
      git(site, 'add', '.')
      git(site, 'commit', '--quiet', '-m', 'Files')
      git(site, 'push', '--quiet', 'origin', 'HEAD:gitpress-import-files')
      git(site, 'checkout', '--quiet', 'gitpress-import')
    }
  })
  assert.equal(code, 0, out)
  assert.equal(git(origin, 'show', 'main:public/uploads/2015/03/paper.pdf'), 'from the earlier run')
  assert.match(git(origin, 'show', 'main:content/posts/2026-02-02-new.md'), /New/)
  assert.equal(git(origin, 'log', '--format=%s', 'main'), 'Blog imported\nNew post\nBlog')
})

test('a file saved during the import keeps its name', async () => {
  let saved = false
  const { code, out, origin } = await atGithub('clash', {
    onStatus(description, { origin }) {
      if (!description.startsWith('texts') || saved) return
      saved = true
      const other = join(parent, 'clash-other')
      git(parent, 'clone', '--quiet', origin, other)
      mkdirSync(join(other, 'public/uploads/2015/03'), { recursive: true })
      writeFileSync(join(other, 'public/uploads/2015/03/paper.pdf'), 'another paper')
      git(other, 'add', '.')
      git(other, 'commit', '--quiet', '-m', 'Upload')
      git(other, 'push', '--quiet', 'origin', 'main')
    }
  })
  assert.equal(code, 0, out)
  assert.equal(git(origin, 'show', 'main:public/uploads/2015/03/paper.pdf'), 'another paper')
  assert.equal(git(origin, 'show', 'main:public/uploads/2015/03/paper-2.pdf'), '%PDF-1.4')
  assert.match(git(origin, 'show', 'main:content/posts/2015-03-02-second.md'), /\/uploads\/2015\/03\/paper-2\.pdf/)
})

test('an import discarded in the middle leaves nothing behind', async () => {
  const { origin, statuses } = await atGithub('midway', {
    onStatus(description, { origin }) {
      if (description.startsWith('files')) git(origin, 'branch', '-D', 'gitpress-import')
    }
  })
  assert.equal(statuses.at(-1).description, 'failed reason=cancelled')
  assert.equal(git(origin, 'branch', '--format=%(refname:short)'), 'main')
  assert.equal(git(origin, 'log', '--format=%s', 'main'), 'Blog')
})

test('a discarded import leaves the blog alone', async () => {
  const { code, origin, statuses } = await atGithub('discarded', { between: ({ origin }) => git(origin, 'branch', '-D', 'gitpress-import') })
  assert.equal(code, 1)
  assert.equal(git(origin, 'log', '--format=%s', 'main'), 'Blog')
  assert.equal(statuses.at(-1).description, 'failed reason=cancelled')
})
})
