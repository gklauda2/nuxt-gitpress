// What an import remembers about the files of the old blog, and how it tells
// whether a file that lies here already is one of them.
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import sharp from 'sharp'

/**
 * The record of an import: for every upload of the old blog where it lies
 * here (`target`), or why it does not (`missing`), or how often it was tried
 * in vain (`tries`). `texts` are the files no entry of the media library
 * names, `searched` that all texts were looked through for them.
 */
export function openRecord(file, blog) {
  const empty = { blog, files: {}, texts: [], searched: false, good: [] }
  let record = empty
  try {
    const found = JSON.parse(readFileSync(file, 'utf8'))
    // Another old blog has other files under the same names.
    if (found.blog === blog && found.files && Array.isArray(found.texts) && Array.isArray(found.good)) record = found
  }
  catch {
    // The first run, or a file that was cut off: what is there is then recognized by its content.
  }
  return {
    ...record,
    save() {
      mkdirSync(dirname(file), { recursive: true })
      writeFileSync(`${file}.part`, JSON.stringify({ blog, files: this.files, texts: this.texts, searched: this.searched, good: this.good, plain: this.plain, paused: this.paused }))
      renameSync(`${file}.part`, file)
    }
  }
}

// Enough to tell two pages of text from each other.
const SMALL = 256
async function smallCopy(image) {
  const { info, data } = await sharp(image).rotate().toBuffer({ resolveWithObject: true })
  const pixels = await sharp(data).flatten({ background: '#fff' }).toColourspace('srgb').greyscale().resize(Math.min(SMALL, info.width), Math.min(SMALL, info.height), { fit: 'fill' }).raw().toBuffer()
  return { width: info.width, height: info.height, pixels }
}

/** Whether two files are the same one; `asImage`: one of them was converted. */
export async function isSameFile(file, other, asImage) {
  if (!existsSync(file) || !existsSync(other)) return false
  const [one, two] = [readFileSync(file), readFileSync(other)]
  if (one.equals(two)) return true
  if (!asImage) return false
  try {
    const [a, b] = [await smallCopy(one), await smallCopy(two)]
    if (a.width !== b.width || a.height !== b.height || a.pixels.length !== b.pixels.length) return false
    // The conversion changes every pixel a little; another picture some of them a lot.
    let sum = 0
    let far = 0
    for (let index = 0; index < a.pixels.length; index++) {
      const difference = Math.abs(a.pixels[index] - b.pixels[index])
      sum += difference
      if (difference > 48) far++
    }
    return sum / a.pixels.length < 4 && far / a.pixels.length < 0.002
  }
  catch {
    return false
  }
}

// What a browser would run or show as a page. The administration can lie
// under the same address as the uploads, and a script there could act for
// whoever is signed in.
const ACTIVE = /\.(?:[xs]?html?|xht|xml|xslt?|xsd|rdf|rss|atom|mml|svgz|m?js|cjs|swf|mht(?:ml)?|hta|htc|wasm|php\d?|phtml)$/i

export const isActiveName = name => ACTIVE.test(name)

/** An SVG file that does more than draw. */
export function isActiveDrawing(file) {
  const text = readFileSync(file).toString('latin1').replaceAll('\0', '')
    .replace(/&#(?:x([\da-f]+)|(\d+));/gi, (_, hex, number) => String.fromCharCode(hex ? parseInt(hex, 16) : Number(number)))
  if (/(?:java|vb)script:/i.test(text.replace(/[\s\u0000-\u001f]/g, ''))) return true
  return /<\s*(?:[^\s<>/]+:)?(?:script|foreignObject|iframe|embed|object|handler|listener)\b|[\s"'/]on\w+\s*=|data:text\/html|<!ENTITY|<\?xml-stylesheet|<(?:animate|set)\b[^>]*\bhref/i.test(text)
}
