// node --test test/
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { mergeDrafts } from '../layers/editor/shared/utils/mergeDrafts.ts'

const draft = (markdown, more = {}) => ({ title: 'T', description: '', tags: ['a', 'b'], isDraft: false, markdown, ...more })
const texts = (base, mine, theirs, choices = []) => {
  const merge = mergeDrafts(base === undefined ? undefined : draft(base), draft(mine), draft(theirs))
  return { conflicts: merge.conflicts, text: merge.result(choices).markdown }
}

test('changes in different places are joined without a question', () => {
  const { conflicts, text } = texts('One.\n\nTwo.\n\nThree.', 'One, mine.\n\nTwo.\n\nThree.', 'One.\n\nTwo.\n\nThree, theirs.\n\nFour.')
  assert.deepEqual(conflicts, [])
  assert.equal(text, 'One, mine.\n\nTwo.\n\nThree, theirs.\n\nFour.')
})

test('so are changes in different sentences of one paragraph', () => {
  const { conflicts, text } = texts('It rains. We stay. The sun sets.', 'It snows. We stay. The sun sets.', 'It rains. We stay. The sun rises.')
  assert.deepEqual(conflicts, [])
  assert.equal(text, 'It snows. We stay. The sun rises.')
})

test('the same change on both sides is no question', () => {
  assert.deepEqual(texts('One.\n\nTwo.', 'One!\n\nTwo.', 'One!\n\nTwo.'), { conflicts: [], text: 'One!\n\nTwo.' })
})

test('where both changed the same place, the choice decides', () => {
  const versions = ['Start.\n\nOld.\n\nEnd.', 'Start.\n\nMine.\n\nEnd.', 'Start.\n\nTheirs.\n\nEnd.']
  const { conflicts } = texts(...versions)
  assert.deepEqual(conflicts, [{ field: 'markdown', base: 'Old.\n', mine: 'Mine.\n', theirs: 'Theirs.\n', both: true }])
  assert.equal(texts(...versions, ['mine']).text, versions[1])
  assert.equal(texts(...versions, ['theirs']).text, versions[2])
  assert.equal(texts(...versions, ['both']).text, 'Start.\n\nTheirs.\n\nMine.\n\nEnd.')
})

test('two new paragraphs at the end can both stay', () => {
  assert.equal(texts('One.', 'One.\n\nMine.', 'One.\n\nTheirs.', ['both']).text, 'One.\n\nTheirs.\n\nMine.')
})

test('items of a list stay one list, and code is never put in twice', () => {
  assert.equal(texts('- a', '- a\n- mine', '- a\n- theirs', ['both']).text, '- a\n- theirs\n- mine')
  const fence = '`'.repeat(3)
  const code = (kind, line) => `Text.\n\n${fence}${kind}\n${line}\n${fence}\n\nEnd.`
  assert.deepEqual(texts(code('js', 'a'), code('ts', 'a'), code('py', 'a')).conflicts.map(place => place.both), [false])
  assert.deepEqual(texts(code('js', 'a'), code('js', 'b'), code('js', 'c')).conflicts.map(place => place.both), [false])
  assert.deepEqual(texts(`${code('js', 'a')}\n\nOld.`, `${code('js', 'a')}\n\nMine.`, `${code('js', 'a')}\n\nTheirs.`).conflicts.map(place => place.both), [true])
})

test('the order of a list is a change as well', () => {
  const merge = (base, mine, theirs) => mergeDrafts(draft('x', { tags: base }), draft('x', { tags: mine }), draft('x', { tags: theirs })).result([]).tags
  assert.deepEqual(merge(['a', 'b'], ['a', 'b'], ['b', 'a']), ['b', 'a'])
  assert.deepEqual(merge(['a', 'b'], ['b', 'a'], ['a', 'b']), ['b', 'a'])
})

test('a switch that was restored stays where the version before is not known', () => {
  assert.equal(mergeDrafts(undefined, draft('x', { pinned: true }), draft('x', { pinned: false })).result([]).pinned, true)
})

test('a passage one removed and the other changed is a question', () => {
  const versions = ['One.\n\nTwo.\n\nThree.', 'One.\n\nThree.', 'One.\n\nTwo, theirs.\n\nThree.']
  assert.equal(texts(...versions).conflicts.length, 1)
  assert.equal(texts(...versions, ['theirs']).text, versions[2])
  assert.equal(texts(...versions, ['mine']).text, versions[1])
})

test('whichever side is chosen everywhere, its text comes out', () => {
  let seed = 7
  const random = most => (seed = (seed * 48271) % 2147483647) % most
  for (let round = 0; round < 400; round++) {
    const base = Array.from({ length: random(7) }, () => `${'ABCD'[random(4)]} says it. Then ${random(3)}.`)
    const edited = () => {
      const copy = [...base]
      for (let times = random(4); times--;) {
        const at = random(copy.length + 1)
        if (random(2)) copy.splice(at, 1)
        else copy.splice(at, random(2), `New ${random(4)}. More ${random(3)}.`)
      }
      return copy.join('\n\n')
    }
    const [mine, theirs, before] = [edited(), edited(), base.join('\n\n')]
    // Only one side changed something: that side it is.
    assert.equal(texts(before, mine, before).text, mine)
    assert.equal(texts(before, before, theirs).text, theirs)
    // Nobody's side is preferred: seen from the other one the same comes out.
    const one = texts(before, mine, theirs)
    const two = texts(before, theirs, mine)
    assert.equal(one.conflicts.length, two.conflicts.length)
    assert.equal(texts(before, mine, theirs, one.conflicts.map(() => 'mine')).text, texts(before, theirs, mine, two.conflicts.map(() => 'theirs')).text)
  }
})

test('without the version before, nothing of either side is lost', () => {
  const { conflicts, text } = texts(undefined, 'One.\n\nMine.\n\nEnd.', 'One.\n\nEnd.\n\nTheirs.')
  assert.deepEqual(conflicts, [])
  assert.equal(text, 'One.\n\nMine.\n\nEnd.\n\nTheirs.')
})

test('details are joined one by one, lists name by name', () => {
  const base = draft('x', { title: 'Old', tags: ['a', 'b'] })
  const mine = draft('x', { title: 'Mine', description: 'Short', tags: ['a', 'b', 'c'] })
  const theirs = draft('x', { title: 'Theirs', tags: ['b', 'd'], isDraft: true })
  const merge = mergeDrafts(base, mine, theirs, ['isDraft'])
  assert.deepEqual(merge.conflicts, [{ field: 'title', base: 'Old', mine: 'Mine', theirs: 'Theirs', both: false }])
  assert.deepEqual(merge.result(['theirs']), draft('x', { title: 'Theirs', description: 'Short', tags: ['b', 'c', 'd'], isDraft: true }))
})
