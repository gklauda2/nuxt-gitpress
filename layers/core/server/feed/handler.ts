import { queryCollection } from '@nuxt/content/server'
import { feedBase, languages, mainLanguage, onlyLanguage, postPattern } from '#blog-feed'
import { languageFolder, pageLanguage } from '../../../../languages.mjs'
import { FEED_LENGTH, feedHtml, feedXml } from '../../shared/utils/feed'
import { feedPath } from '../../shared/utils/filePath'
import { buildPermalink } from '../../shared/utils/permalinks'

// The feed of the blog in one language: `/feed.xml`, `/en/feed.xml`. The
// static build asks for each once and writes it as a file
// (`modules/feed.ts`). Like the pages, it names no authors.
export default defineEventHandler(async (event) => {
  const path = getRequestURL(event).pathname
  const code = languages.find(language => path === feedPath(language)) ?? mainLanguage
  const folder = code === mainLanguage ? '' : code
  const base = feedBase || getRequestURL(event).origin

  const [settings, posts] = await Promise.all([
    queryCollection(event, 'settings').first(),
    queryCollection(event, 'posts')
      .where('stem', 'LIKE', `${languageFolder(folder, 'posts')}/%`)
      .where('draft', '=', false)
      .select('postId', 'stem', 'slug', 'title', 'description', 'date', 'image', 'categories', 'tags', 'body')
      .order('date', 'DESC')
      .order('postId', 'DESC')
      .limit(FEED_LENGTH)
      .all()
  ])
  const own = Object.entries(settings?.translations ?? {}).find(([language]) => language.toLowerCase() === code)?.[1]
  const inFolder = (to: string) => `${base}${folder ? `/${folder}` : ''}${to}`

  setHeader(event, 'Content-Type', 'application/xml; charset=utf-8')
  return feedXml({
    title: own?.title ?? settings?.title ?? 'Blog',
    description: own?.tagline ?? settings?.tagline,
    url: inFolder('/'),
    feedUrl: `${base}${feedPath(folder)}`,
    language: pageLanguage(code || onlyLanguage),
    items: posts.map((post) => {
      const url = new URL(inFolder(buildPermalink(postPattern, post))).href
      // The thumbnail of the post stands before its text, as on the site.
      const nodes = [...(post.image ? [['p', {}, ['img', { src: post.image, alt: '' }]]] : []), ...((post.body as { value?: unknown[] } | undefined)?.value ?? [])]
      return {
        title: post.title,
        url,
        date: post.date,
        description: post.description || undefined,
        html: feedHtml(nodes, base, url),
        terms: [...new Set([...post.categories, ...post.tags])]
      }
    })
  })
})
