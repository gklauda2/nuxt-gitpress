// The public pages are built from the components of Nuxt UI. The core only
// puts them together: what they look like is up to the theme of a site, which
// names the classes of each part in an `app.config.ts` of its own. A part a
// theme says nothing about keeps the look Nuxt UI gives it.
//
// The classes live under `blog` and not under `ui`, the place Nuxt UI itself
// reads: the editor is built from the same components and keeps their
// standard look.
export default defineAppConfig({
  // Nuxt UI merges the classes of a part with those of a theme and drops what
  // the later class replaces. It has to know which of the names a theme
  // defines are font sizes and which are background images: otherwise it
  // takes `text-meta` for a text colour and `bg-pattern-bar` for a
  // background colour and drops the colour standing beside them.
  ui: {
    tv: {
      twMergeConfig: {
        extend: {
          classGroups: {
            'font-size': [{ text: ['title', 'body', 'meta'] }],
            'bg-image': ['bg-pattern-page', 'bg-pattern-canvas', 'bg-pattern-bar', 'bg-bar-gradient']
          }
        }
      }
    }
  },

  blog: {
    // How the menu opens on a narrow screen: 'modal', 'slideover' or 'drawer'.
    menuMode: 'slideover' as 'modal' | 'slideover' | 'drawer',
    // A post in a list: 'vertical' or 'horizontal' (picture beside the text).
    postOrientation: 'vertical' as 'vertical' | 'horizontal',

    // The parts a theme gives classes to. The keys of a component are those
    // of its `ui` property in Nuxt UI; the others belong to the core.
    ui: {
      // The page as a whole and the frame around header, text and footer.
      layout: { root: '', frame: '' },
      page: {} as Record<string, string>,
      header: {} as Record<string, string>,
      banner: '',
      bannerImage: '',
      bannerTitle: '',
      // The tagline below the name, in a theme that shows it there.
      bannerTagline: '',
      menu: {} as Record<string, string>,
      post: {} as Record<string, string>,
      box: {} as Record<string, string>,
      footer: {} as Record<string, string>,
      viewer: {} as Record<string, string>,
      pager: {} as Record<string, string>,
      terms: {} as Record<string, string>,
      slider: {} as Record<string, string>,
      article: {} as Record<string, string>,
      links: {} as Record<string, string>,
      channels: {} as Record<string, string>,
      heading: {} as Record<string, string>,
      list: {} as Record<string, string>,
      sidebar: {} as Record<string, string>
    }
  }
})
