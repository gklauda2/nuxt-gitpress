// The layers of the software, for the `extends` of a site:
//
//   import { layers } from 'nuxt-gitpress'
//   export default defineNuxtConfig({ extends: layers() })
//
// Nuxt takes a layer from a folder; it does not find one behind the name of
// a package. So the folders are resolved here, wherever the package lies.
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = dirname(fileURLToPath(import.meta.url))

/** Blog logic and neutral components. */
export const core = join(root, 'layers', 'core')
/** The administration under /admin. */
export const editor = join(root, 'layers', 'editor')
/** The plain look the software ships, and the template for your own. */
export const defaultTheme = join(root, 'themes', 'default')

/**
 * The layers of a site, in the order Nuxt needs: the theme first, so that its
 * components override those of the editor and the core.
 *
 * - `theme`: folder of your own theme; without it the default one.
 * - `admin`: with the editor. Without it the environment decides
 *   (BLOG_ADMIN=1, which `gitpress dev|build --admin` sets).
 */
export function layers({ theme = defaultTheme, admin = process.env.BLOG_ADMIN === '1' } = {}) {
  return [theme, ...(admin ? [editor] : []), core]
}
