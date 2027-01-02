import { existsSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { addTemplate, defineNuxtModule } from 'nuxt/kit'

// The files of the media library in a demo (`plainpress build … --demo`). The
// media library reads its list from the repository; a demo has none, so it
// gets the names of the public files of the blog from the build. Those files
// are published with the blog anyway. Without a demo the list is empty.
function filesBelow(folder: string, prefix = ''): Array<{ path: string, size: number }> {
  if (!existsSync(folder)) return []
  return readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    const path = `${prefix}${entry.name}`
    if (entry.isDirectory()) return filesBelow(join(folder, entry.name), `${path}/`)
    return [{ path, size: statSync(join(folder, entry.name)).size }]
  })
}

export default defineNuxtModule({
  meta: { name: 'plainpress-demo-media' },
  setup(_options, nuxt) {
    const files = process.env.BLOG_DEMO === '1' ? filesBelow(join(nuxt.options.rootDir, 'public')) : []
    addTemplate({
      filename: 'demo-media.ts',
      write: true,
      getContents: () => `export const demoMedia: Array<{ path: string, size: number }> = ${JSON.stringify(files)}\n`
    })
  }
})
