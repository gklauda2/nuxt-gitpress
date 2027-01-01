import { defineCollection } from '@nuxt/content'
import { z } from 'zod'

export const SIDEBAR_KINDS = ['content', 'embed', 'channels', 'search', 'recent', 'categories', 'languages'] as const

/**
 * The collections of a blog site. Every site calls this in its
 * `content.config.ts`; the content itself lives with the site.
 *
 * A blog in several languages keeps the files of each in a folder of its
 * own (`en/posts`); the main language, like a blog with one, lies directly
 * under `content/`.
 * The sources take both; the pages ask for the folder of their language
 * (see `useContentLanguage`).
 */
export function defineBlogCollections() {
  return {
    posts: defineCollection({
      type: 'page',
      source: [{ include: 'posts/*.md' }, { include: '*/posts/*.md' }],
      schema: z.object({
        // Running number; part of the address unless the blog chose another pattern.
        postId: z.number(),
        // The name of the post in its address, where it is not the one of the
        // file: a translation keeps the file name of the main language.
        slug: z.string().optional(),
        // ISO date as text (YYYY-MM-DD), in quotation marks in the front matter.
        date: z.string(),
        // Thumbnail, with the text flowing around it.
        image: z.string().optional(),
        // Narrow version of the thumbnail, if one lies next to it; filled while
        // the file is read (modules/media-steps.ts), not written by hand.
        imageThumb: z.string().optional(),
        // All its versions, for a theme that shows it larger than a thumbnail.
        imageSrcset: z.string().optional(),
        // Size of the thumbnail in pixels, filled the same way.
        imageWidth: z.number().optional(),
        imageHeight: z.number().optional(),
        categories: z.array(z.string()).default([]),
        tags: z.array(z.string()).default([]),
        // Appears in the slider on the home page.
        featured: z.boolean().default(false),
        featuredImage: z.string().optional(),
        // Stays at the top of the list and has a coloured background.
        pinned: z.boolean().default(false),
        // A draft is in the repository and in the editor, but nowhere on the
        // public site: no page, no list, no search.
        draft: z.boolean().default(false),
        // Text up to the excerpt marker (<!--more-->); Nuxt Content fills the field
        // but stores it only if the schema knows it.
        excerpt: z.object({ type: z.string(), children: z.any() }).optional(),
        // Raw text of the file for the editor. The public pages do not query the
        // field (see usePosts), so it does not end up in their data.
        rawbody: z.string().optional()
      })
    }),

    pages: defineCollection({
      type: 'page',
      source: [{ include: 'pages/*.md' }, { include: '*/pages/*.md' }],
      schema: z.object({
        // As for posts: a draft has no address on the public site.
        // The name of the page in its address, where it is not the file name.
        slug: z.string().optional(),
        draft: z.boolean().default(false),
        // Raw text of the file for the editor, as for posts. The public page
        // does not query the field.
        rawbody: z.string().optional()
      })
    }),

    sidebar: defineCollection({
      type: 'page',
      source: [{ include: 'sidebar/*.md' }, { include: '*/sidebar/*.md' }],
      schema: z.object({
        kind: z.enum(SIDEBAR_KINDS).default('content'),
        order: z.number().default(0),
        visible: z.boolean().default(true),
        // Title bar of the box; without it the box has none.
        heading: z.string().optional(),
        // Only for kind: embed.
        url: z.string().optional(),
        // Raw text of the file for the editor; the public sidebar does not query it.
        rawbody: z.string().optional()
      })
    }),

    // Which category belongs to which, and in which order they are shown.
    // A post only names its categories; without the file they all stand
    // next to each other.
    categories: defineCollection({
      type: 'data',
      source: [{ include: 'categories.yml' }, { include: '*/categories.yml' }],
      schema: z.object({
        categories: z.array(z.object({
          name: z.string(),
          parent: z.string().optional()
        })).default([])
      })
    }),

    settings: defineCollection({
      type: 'data',
      source: 'settings.yml',
      schema: z.object({
        title: z.string(),
        // A blog in several languages names them here; `language` is the
        // main one, or the first of the list. Read while the site is put
        // together (`modules/languages.ts`).
        language: z.string().optional(),
        languages: z.array(z.string()).optional(),
        // What a language other than the main one calls differently: the
        // values above are those of the main language.
        translations: z.record(z.string(), z.object({
          title: z.string().optional(),
          tagline: z.string().optional(),
          footer: z.string().optional(),
          menu: z.array(z.object({ label: z.string(), to: z.string() })).optional()
        })).optional(),
        // Address under which the site is published (`https://example.org`).
        // With it every page names its canonical address.
        url: z.string().optional(),
        tagline: z.string().optional(),
        // Name of the folder under `themes/` the blog is built with, for a
        // blog that keeps several themes. Read while the site is put together
        // (`layers()` of the package), not by the pages.
        theme: z.string().optional(),
        headerImage: z.string().optional(),
        // Size of the header image in pixels; filled while the file is read
        // (modules/media-steps.ts), not written by hand.
        headerImageWidth: z.number().optional(),
        headerImageHeight: z.number().optional(),
        // Picture a link to the blog is shown with where it is shared; read
        // while the site is put together (modules/share-images.ts).
        shareImage: z.string().optional(),
        // Address of the icon the browser shows in the tab (favicon).
        icon: z.string().optional(),
        postsPerPage: z.number().default(10),
        // What stands below a list: the numbers of its pages, or with `more` one
        // button that adds the next page to the list.
        pagination: z.string().optional(),
        // Width of the picture of a post on the post itself, in pixels; the text
        // flows around it. 0 does not show it, nothing leaves it to the theme.
        postImageWidth: z.number().min(0).optional(),
        // How addresses are built (see `shared/utils/permalinks.ts`). Read while
        // the site is put together (`modules/permalinks.ts`), not by the pages.
        permalinks: z.object({
          post: z.string().optional(),
          categoryBase: z.string().optional(),
          tagBase: z.string().optional()
        }).optional(),
        menu: z.array(z.object({
          label: z.string(),
          to: z.string()
        })).default([]),
        channels: z.array(z.object({
          label: z.string(),
          icon: z.string(),
          to: z.string()
        })).default([]),
        // Whether an icon that leads to the feed stands behind the channels.
        // The feed itself exists either way.
        feedIcon: z.boolean().default(true),
        footer: z.string().optional()
      })
    })
  }
}
