import assert from 'node:assert/strict'
import test from 'node:test'
import { createJiti } from 'jiti'

const { arrangeTiles } = await createJiti(import.meta.url).import('../layers/core/app/utils/tiles.ts')

const tile = height => ({ style: {}, getBoundingClientRect: () => ({ height }) })

function grid(columns, tiles, run = arrangeTiles) {
  const element = { style: {}, children: tiles }
  globalThis.getComputedStyle = () => ({ gridTemplateColumns: columns, columnGap: '36px' })
  run(element)
  delete globalThis.getComputedStyle
  return element
}

test('every tile spans its own height and the gap below it', () => {
  const tiles = [tile(300), tile(120.4)]
  const { style } = grid('350px 350px', tiles)
  assert.deepEqual(style, { gridAutoRows: '1px', rowGap: '0', alignItems: 'start' })
  assert.deepEqual(tiles.map(item => item.style.gridRowEnd), ['span 336', 'span 157'])
})

// Firefox knows no more than 10,000 rows in a grid.
test('a very long list stays below the number of rows a browser allows', () => {
  const tiles = Array.from({ length: 10 }, () => tile(4000))
  const { style } = grid('350px 350px', tiles)
  assert.equal(style.gridAutoRows, '5px')
  const spans = tiles.map(item => Number(item.style.gridRowEnd.slice(5)))
  assert.ok(spans.reduce((sum, span) => sum + span) < 10000)
  assert.ok(spans.every(span => span * 5 >= 4036))
})

test('a single column keeps the plain grid, also after the window became narrow', () => {
  const tiles = [tile(300), tile(120)]
  grid('350px 350px', tiles)
  assert.deepEqual(grid('350px', tiles).style, { gridAutoRows: '', rowGap: '', alignItems: '' })
  assert.deepEqual(tiles.map(item => item.style.gridRowEnd), ['', ''])
})

test('a list without posts is left alone', () => {
  assert.doesNotThrow(() => arrangeTiles(null))
})

// The page carries the source of the function: it must work without its file.
test('the function runs on its own', () => {
  const alone = new Function(`return ${arrangeTiles.toString()}`)()
  const tiles = [tile(100)]
  grid('1px 1px', tiles, alone)
  assert.equal(tiles[0].style.gridRowEnd, 'span 136')
})
