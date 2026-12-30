import { FONT_SUBSETS } from '../../../../../theme-format.mjs'

// A browser of today, so that the answer names the small font files.
const BROWSER = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36'
const FILES_LIMIT = 32

/**
 * The web fonts of a theme that is only being tried: a stylesheet with the
 * files in it, and the names Google does not have. The finished blog gets its
 * fonts while it is built and serves them itself.
 */
export default defineEventHandler(async (event): Promise<{ css: string, missing: string[] }> => {
  await requireEditor(event)
  const query = getQuery(event)
  const asked = [query.family ?? []].flat().map(name => String(name).slice(0, 60)).slice(0, 4)
  const families = asked.filter(name => /^[A-Za-z0-9][A-Za-z0-9 ]{1,40}$/.test(name))
  const weights = [...new Set([query.weight ?? []].flat().map(String).filter(weight => /^[1-9]00$/.test(weight)))].slice(0, 6)

  const missing = asked.filter(name => !families.includes(name))
  const styles = (weights.length ? weights : ['400', '700']).flatMap(weight => [weight, `${weight}italic`])
  const faces: Array<{ face: string, rank: number }> = []
  await Promise.all(families.map(async (family) => {
    // The older of the two addresses: it gives the weights there are and
    // leaves out the others, instead of refusing all of them.
    const answer = await askOutside(`https://fonts.googleapis.com/css?family=${encodeURIComponent(family)}:${styles.join(',')}&display=swap`, { 'User-Agent': BROWSER })
    if (!answer) return missing.push(family)
    const css = await answer.text()
    for (const [, subset, face] of css.matchAll(/\/\*\s*([\w-]+)\s*\*\/\s*(@font-face\s*\{[^}]*\})/g)) {
      if (face && subset && FONT_SUBSETS.includes(subset)) faces.push({ face, rank: FONT_SUBSETS.indexOf(subset) + (/font-style:\s*italic/.test(face) ? 0.5 : 0) })
    }
  }))

  // If there are too many files, the rarer letters go without.
  faces.sort((one, other) => one.rank - other.rank)
  // One file often serves several weights: it is fetched once.
  const files = new Map<string, Promise<string>>()
  const embedded = await Promise.all(faces.map(async ({ face }) => {
    const address = /url\((https:\/\/fonts\.gstatic\.com\/[^)\s]+\.woff2)\)/.exec(face)?.[1]
    if (!address || (!files.has(address) && files.size >= FILES_LIMIT)) return ''
    if (!files.has(address)) {
      files.set(address, askOutside(address).then(async response => (response ? Buffer.from(await response.arrayBuffer()).toString('base64') : '')))
    }
    const data = await files.get(address)
    return data ? face.replace(address, `data:font/woff2;base64,${data}`) : ''
  }))
  setResponseHeader(event, 'Cache-Control', 'private, max-age=86400')
  return { css: embedded.filter(Boolean).join('\n'), missing }
})
