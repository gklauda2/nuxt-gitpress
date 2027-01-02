import { createHash } from 'node:crypto'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { addServerTemplate, addTypeTemplate, defineNuxtModule } from 'nuxt/kit'
import type { PostIndex } from '../shared/utils/postIndex'
import { postIndexKey } from '../shared/utils/postIndex'
import { draftFromFile, POSTS_DIR } from '../shared/utils/postFile'

/** The checksum Git, and with it GitHub, names this content by. */
export function gitChecksum(content: Buffer): string {
  return createHash('sha1').update(`blob ${content.length}\0`).update(content).digest('hex')
}

/** What the lists show of every post below the content folder, those of the other languages included. */
export function postIndexOf(contentDir: string): PostIndex {
  const index: PostIndex = {}
  if (!existsSync(contentDir)) return index
  const languages = readdirSync(contentDir, { withFileTypes: true }).filter(entry => entry.isDirectory()).map(entry => entry.name)
  for (const folder of [POSTS_DIR, ...languages.map(language => join(language, POSTS_DIR))]) {
    const dir = join(contentDir, folder)
    if (!existsSync(dir)) continue
    for (const name of readdirSync(dir).filter(name => name.endsWith('.md'))) {
      const content = readFileSync(join(dir, name))
      const stem = name.slice(0, -'.md'.length)
      try {
        const { postId, title, date, categories, tags, pinned, featured, isDraft } = draftFromFile(stem, content.toString('utf8'))
        index[postIndexKey(stem, gitChecksum(content))] = { postId, title, date, categories, tags, pinned, featured, isDraft }
      }
      catch {
        // A post that cannot be read here is read from GitHub like a changed one.
      }
    }
  }
  return index
}

// Notes at build time what the lists of the administration show of every
// post, with the checksum of its file. GitHub names the checksums along with
// the files, so only posts that are not in here have to be read there: those
// added or changed since the build (usePostStore.ts). It holds the titles of
// drafts and is handed out to those who signed in only (api/post-index.get.ts).
export default defineNuxtModule({
  meta: { name: 'plainpress-post-index' },
  setup(_options, nuxt) {
    addServerTemplate({
      filename: '#plainpress/post-index',
      getContents: () => `export default ${JSON.stringify(postIndexOf(join(nuxt.options.rootDir, 'content')))}`
    })
    addTypeTemplate({
      filename: 'types/plainpress-post-index.d.ts',
      getContents: () => `declare module '#plainpress/post-index' {\n  const index: Record<string, { postId: number, title: string, date: string, categories: string[], tags: string[], pinned: boolean, featured: boolean, isDraft: boolean }>\n  export default index\n}\n`
    }, { nitro: true, nuxt: true })
  }
})
