// node compare.mjs original.json blog.json
// Lists what differs between two results of `measure.js`, part by part.
import { readFileSync } from 'node:fs'

const [original, blog] = process.argv.slice(2).map((file) => {
  const result = JSON.parse(readFileSync(file, 'utf8'))
  // Some browser tools hand the text back once more in quotes.
  return typeof result === 'string' ? JSON.parse(result) : result
})
if (!original || !blog) {
  console.error('Usage: node compare.mjs original.json blog.json')
  process.exit(1)
}
if (original.window !== blog.window) console.log(`Different windows: ${original.window}, ${blog.window}`)

const names = [...new Set([...Object.keys(original.parts), ...Object.keys(blog.parts)])]
for (const name of names) {
  const [here, there] = [original.parts[name], blog.parts[name]]
  if (!here || !there) {
    console.log(`${name}: only in the ${here ? 'original' : 'blog'}`)
    continue
  }
  const properties = [...new Set([...Object.keys(here), ...Object.keys(there)])]
    // They follow from the others.
    .filter(property => !['selector', 'contrast'].includes(property) && here[property] !== there[property])
  if (!properties.length) continue
  console.log(name)
  for (const property of properties) console.log(`  ${property}: ${here[property] ?? 'none'}  ->  ${there[property] ?? 'none'}`)
}
