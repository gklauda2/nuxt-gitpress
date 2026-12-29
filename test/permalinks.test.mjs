// node --test test/
import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  DEFAULT_PERMALINKS,
  buildPermalink,
  cleanBase,
  detectPermalink,
  matchesPermalink,
  patternOfSample,
  permalinkProblem,
  permalinkRoute,
  redirectTarget,
  resolvePermalinks,
  sharesPageRoute
} from '../layers/core/shared/utils/permalinks.ts'

const post = { postId: 374, stem: 'posts/2014-03-28-my-post', date: '2019-01-01' }

test('the default pattern is the address the software always had', () => {
  assert.equal(buildPermalink(DEFAULT_PERMALINKS.post, post), '/374/my-post/')
})

test('a redirect names its target in letters a header may carry', () => {
  assert.equal(redirectTarget('/category/日本/#ä'), '/category/%E6%97%A5%E6%9C%AC/#%C3%A4')
  for (const path of ['/a/b/', '/category/%E6%97%A5/', '/a%2Fb/', '/100%/']) assert.equal(redirectTarget(path), path)
})

test('date parts come from the file name, not from the date of the post', () => {
  assert.equal(buildPermalink('/%year%/%monthnum%/%day%/%postname%/', post), '/2014/03/28/my-post/')
})

test('a file without a date in its name falls back to the date of the post', () => {
  assert.equal(buildPermalink('/%year%/%postname%/', { postId: 1, stem: 'posts/hello', date: '2020-07-09' }), '/2020/hello/')
})

test('every address ends in a slash, whatever the pattern says', () => {
  assert.equal(buildPermalink('/archives/%post_id%', post), '/archives/374/')
})

test('literal text next to a part stays', () => {
  assert.equal(buildPermalink('/blog/%year%-%monthnum%/%postname%/', post), '/blog/2014-03/my-post/')
})

test('usable patterns', () => {
  for (const pattern of ['/%postname%/', '/%post_id%/%postname%/', '/%year%/%monthnum%/%day%/%postname%/', '/archives/%post_id%', '/blog/%year%-%monthnum%/%postname%/']) {
    assert.equal(permalinkProblem(pattern), undefined, pattern)
  }
})

test('unusable patterns say why', () => {
  assert.match(permalinkProblem('%postname%/'), /slash/)
  assert.match(permalinkProblem('/%category%/%postname%/'), /%category%/)
  assert.match(permalinkProblem('/%year%/%monthnum%/'), /neither/)
  assert.match(permalinkProblem('/%year%/%year%/%postname%/'), /twice/)
  assert.match(permalinkProblem('/%postname%.html'), /characters/)
  assert.match(permalinkProblem('/%year%%postname%/'), /next to each other/)
  assert.match(permalinkProblem('/'), /empty/)
})

test('settings: missing values are the defaults', () => {
  assert.deepEqual(resolvePermalinks(undefined), { permalinks: DEFAULT_PERMALINKS, problems: [] })
  assert.deepEqual(resolvePermalinks({}).permalinks, DEFAULT_PERMALINKS)
})

test('settings: values are cleaned up', () => {
  const { permalinks, problems } = resolvePermalinks({ post: ' /%year%/%postname% ', categoryBase: '/Kategorie/', tagBase: 'schlagwort' })
  assert.deepEqual(permalinks, { post: '/%year%/%postname%/', categoryBase: 'kategorie', tagBase: 'schlagwort' })
  assert.deepEqual(problems, [])
})

test('settings: an unusable value falls back and is reported', () => {
  const { permalinks, problems } = resolvePermalinks({ post: '/%author%/%postname%/', categoryBase: 'a b' })
  assert.deepEqual(permalinks, DEFAULT_PERMALINKS)
  assert.equal(problems.length, 2)
})

test('settings: category and tag cannot share a base', () => {
  const { permalinks, problems } = resolvePermalinks({ categoryBase: 'thema', tagBase: 'thema' })
  assert.equal(permalinks.categoryBase, 'category')
  assert.equal(permalinks.tagBase, 'tag')
  assert.equal(problems.length, 1)
})

test('bases', () => {
  assert.equal(cleanBase('/topics/all/'), 'topics/all')
  assert.equal(cleanBase(''), undefined)
  assert.equal(cleanBase('a//b'), undefined)
  assert.equal(cleanBase(5), undefined)
})

test('routes', () => {
  assert.equal(permalinkRoute('/%post_id%/%postname%/'), '/:post_id(\\d+)/:postname([^/]+)')
  assert.equal(permalinkRoute('/%year%/%monthnum%/%postname%/'), '/:year(\\d{4})/:monthnum(\\d{2})/:postname([^/]+)')
  assert.equal(permalinkRoute('/archives/%post_id%'), '/archives/:post_id(\\d+)')
})

test('only /%postname%/ shares the route of the pages', () => {
  assert.equal(sharesPageRoute('/%postname%/'), true)
  assert.equal(sharesPageRoute('/%postname%'), true)
  assert.equal(sharesPageRoute('/%post_id%/'), false)
  assert.equal(sharesPageRoute('/blog/%postname%/'), false)
})

test('matching: with a number the number alone decides', () => {
  assert.equal(matchesPermalink('/%post_id%/%postname%/', { post_id: '374', postname: 'something-else' }, post), true)
  assert.equal(matchesPermalink('/%post_id%/%postname%/', { post_id: '375', postname: 'my-post' }, post), false)
})

test('matching: without a number every part has to fit', () => {
  const pattern = '/%year%/%monthnum%/%postname%/'
  assert.equal(matchesPermalink(pattern, { year: '2014', monthnum: '03', postname: 'My-Post' }, post), true)
  assert.equal(matchesPermalink(pattern, { year: '2015', monthnum: '03', postname: 'my-post' }, post), false)
  assert.equal(matchesPermalink(pattern, { year: '2014', monthnum: '03', postname: 'other' }, post), false)
})

const sample = (path, id, name, date) => ({ path, id, names: [name], date })

test('one address read part by part', () => {
  assert.equal(patternOfSample(sample('/2014/05/28/my-post/', '12', 'my-post', '2014-05-28 10:00:00')), '/%year%/%monthnum%/%day%/%postname%/')
  assert.equal(patternOfSample(sample('/12/my-post/', '12', 'my-post', '2014-05-28 10:00:00')), '/%post_id%/%postname%/')
  assert.equal(patternOfSample(sample('/archives/12', '12', 'my-post', '2014-05-28 10:00:00')), '/archives/%post_id%/')
  assert.equal(patternOfSample(sample('/my-post/', '12', 'my-post', '2014-05-28 10:00:00')), '/%postname%/')
  assert.equal(patternOfSample(sample('/', '12', 'my-post', '2014-05-28 10:00:00')), undefined)
  assert.equal(patternOfSample(sample('/2014/05/', '12', 'my-post', '2014-05-28 10:00:00')), undefined)
})

test('of two equal numbers the first is the month', () => {
  assert.equal(patternOfSample(sample('/2014/03/03/my-post/', '12', 'my-post', '2014-03-03 10:00:00')), '/%year%/%monthnum%/%day%/%postname%/')
})

test('percent-encoded and upper-case names are recognised', () => {
  assert.equal(patternOfSample({ path: '/2014/M%C3%BChsam/', id: '1', names: ['mühsam', 'muehsam'], date: '2014-01-01' }), '/%year%/%postname%/')
})

test('detection: the most frequent reading wins', () => {
  const samples = [
    sample('/2014/05/first/', '1', 'first', '2014-05-01'),
    sample('/2015/06/second/', '2', 'second', '2015-06-01'),
    // The number of this post equals its year.
    sample('/2016/07/third/', '2016', 'third', '2016-07-01'),
    // An address that follows nothing.
    sample('/special/landing/', '4', 'fourth', '2017-08-01')
  ]
  assert.deepEqual(detectPermalink(samples), { pattern: '/%year%/%monthnum%/%postname%/', matched: 3, total: 4 })
})

test('detection: nothing to go on', () => {
  assert.match(detectPermalink([]).reason, /no published post/)
  assert.match(detectPermalink([sample('/?p=12', '12', 'a', '2014-01-01')]).reason, /neither/)
})

test('detection: a pattern that cannot be used is named', () => {
  const samples = [sample('/news/a.html', '1', 'a', '2014-01-01'), sample('/news/b.html', '2', 'b', '2014-01-01')]
  const found = detectPermalink(samples)
  assert.equal(found.pattern, undefined)
  assert.equal(found.reason, 'the addresses name neither the name nor the number of their post')
})

test('detection: a minority is not a scheme', () => {
  const samples = [
    sample('/a/', '1', 'a', '2014-01-01'),
    sample('/x/y/', '2', 'b', '2014-01-01'),
    sample('/x/z/', '3', 'c', '2014-01-01')
  ]
  assert.match(detectPermalink(samples).reason, /no pattern fits most/)
})

test('what the importer builds is what the site serves', () => {
  for (const pattern of ['/%postname%/', '/%post_id%/%postname%/', '/%year%/%monthnum%/%day%/%postname%/', '/archives/%post_id%']) {
    const path = buildPermalink(pattern, post)
    const again = patternOfSample({ path, id: '374', names: ['my-post'], date: '2014-03-28' })
    assert.equal(again, pattern.replace(/\/*$/, '/'), pattern)
  }
})

// The importer has its own copy of the logic (`scripts/permalinks.mjs`): both
// have to give the same answers.
test('the copy of the importer agrees with the site', async () => {
  const copy = await import('../scripts/permalinks.mjs')
  assert.deepEqual(copy.DEFAULT_PERMALINKS, DEFAULT_PERMALINKS)

  const patterns = ['/%postname%/', '/%post_id%/%postname%/', '/%year%/%monthnum%/%day%/%postname%/', '/archives/%post_id%', '/blog/%year%-%monthnum%/%postname%/', '%postname%/', '/%category%/%postname%/', '/%year%/', '/%year%/%year%/%postname%/', '/%postname%.html', '/%year%%postname%/', '/']
  for (const pattern of patterns) {
    assert.equal(copy.permalinkProblem(pattern), permalinkProblem(pattern), pattern)
    if (!permalinkProblem(pattern)) {
      for (const entry of [post, { postId: 1, stem: 'posts/hello', date: '2020-07-09' }, { postId: 2, stem: 'hello' }]) {
        assert.equal(copy.buildPermalink(pattern, entry), buildPermalink(pattern, entry), pattern)
      }
    }
  }

  for (const base of ['/topics/all/', '', 'a//b', 5, 'Kategorie']) assert.equal(copy.cleanBase(base), cleanBase(base))

  const samples = [
    sample('/2014/05/first/', '1', 'first', '2014-05-01'),
    sample('/2016/07/third/', '2016', 'third', '2016-07-01'),
    sample('/special/landing/', '4', 'fourth', '2017-08-01'),
    sample('/12/my-post/', '12', 'my-post', '2014-05-28'),
    sample('/2014/03/03/my-post/', '12', 'my-post', '2014-03-03'),
    sample('/', '12', 'my-post', '2014-05-28')
  ]
  for (const entry of samples) assert.equal(copy.patternOfSample(entry), patternOfSample(entry), entry.path)
  for (const set of [[], samples, samples.slice(0, 2), samples.slice(2, 4)]) assert.deepEqual(copy.detectPermalink(set), detectPermalink(set))
})

test('a name of its own: the file says how the post is called in its address', () => {
  const translated = { ...post, stem: 'en/posts/2014-03-28-my-post', slug: 'mein-beitrag' }
  assert.equal(buildPermalink('/%post_id%/%postname%/', translated), '/374/mein-beitrag/')
  assert.equal(buildPermalink('/%year%/%postname%/', translated), '/2014/mein-beitrag/')
  assert.equal(buildPermalink('/%postname%/', { ...post, slug: '' }), '/my-post/')
})

test('a name of its own: the address is found under it, not under the file name', () => {
  const translated = { ...post, slug: 'mein-beitrag' }
  assert.equal(matchesPermalink('/%postname%/', { postname: 'mein-beitrag' }, translated), true)
  assert.equal(matchesPermalink('/%postname%/', { postname: 'my-post' }, translated), false)
})
