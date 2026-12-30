// node --test test/
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createJiti } from 'jiti'

const { imagePlace, imageStyle, placeImage, widthLimit } = await createJiti(import.meta.url).import('../layers/core/shared/utils/imagePlace.ts')

test('only a real width and a known direction count', () => {
  assert.deepEqual(imagePlace({ width: '300', align: 'left' }), { width: 300, align: 'left' })
  assert.deepEqual(imagePlace({ width: '50%', align: 'top' }), {})
  assert.deepEqual(imagePlace({ width: -5 }), {})
})

test('an image the text flows around has a width in any case', () => {
  assert.equal(widthLimit({ align: 'right' }), 300)
  assert.equal(widthLimit({ align: 'center' }), undefined)
  assert.equal(widthLimit({ width: 120, align: 'right' }), 120)
})

test('an image that names nothing has no style', () => {
  assert.equal(imageStyle({}), '')
  assert.equal(imageStyle({ width: 300 }), 'max-width: min(100%, 300px)')
  assert.match(imageStyle({ align: 'left' }, 150), /float: left.*100% - 150px/)
})

test('a caption puts a figure around the image, which takes over its place', () => {
  const props = { src: '/a.avif', width: '300', align: 'left', caption: ' Photo:\n Ann ' }
  const { figure } = placeImage(props, 800)
  assert.equal(figure.caption, 'Photo: Ann')
  assert.match(figure.style, /float: left/)
  assert.deepEqual(props, { src: '/a.avif' })
  assert.equal(placeImage({ src: '/a.avif', caption: '  ' }).figure, undefined)
  assert.equal(placeImage({ src: '/a.mp3', align: 'left', caption: 'x' }).figure.style, 'width: 100%')
})
