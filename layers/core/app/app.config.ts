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
    // The side of the button that opens it.
    menuSide: 'left' as 'left' | 'right',
    // A post in a list: 'vertical' or 'horizontal' (picture beside the text).
    postOrientation: 'vertical' as 'vertical' | 'horizontal',
    // How wide the theme shows the picture of a post, in a list and on its own, as
    // the attribute `sizes` of an image. Left empty, the picture is a thumbnail and
    // comes in its narrowest version.
    postImageSizes: { list: '', post: '' },
    // Posts of a list as tiles of different heights without gaps between them.
    // The theme says how many columns there are, with a grid on `list.posts`.
    postTiles: false as boolean,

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
      // The icon of the site beside its name, in a theme that shows it.
      bannerIcon: '',
      // The header image behind name and tagline instead of in their place, in a
      // theme that has it there. The name needs a readable ground without one too.
      bannerBackdrop: '',
      // The header image below the bar, beside the name of the site instead of
      // in its place, in a theme that has it there.
      headerImage: '',
      // The channels at the end of the bar, in a theme that shows them there.
      headerChannels: '',
      menu: {} as Record<string, string>,
      post: {} as Record<string, string>,
      box: {} as Record<string, string>,
      footer: {} as Record<string, string>,
      viewer: {
        previous: 'absolute start-2 top-1/2 z-10 -translate-y-1/2 rtl:[&_svg]:rotate-180 rtl:[&>span]:rotate-180',
        next: 'absolute end-2 top-1/2 z-10 -translate-y-1/2 rtl:[&_svg]:rotate-180 rtl:[&>span]:rotate-180',
        caption: 'absolute start-1/2 bottom-10 z-10 max-h-1/3 w-max max-w-[min(90vw,48rem)] -translate-x-1/2 overflow-y-auto rounded bg-black/70 px-2 py-1 text-center text-sm text-white rtl:translate-x-1/2',
        counter: 'absolute start-1/2 bottom-2 z-10 -translate-x-1/2 rtl:translate-x-1/2 rounded bg-black/70 px-2 py-0.5 text-sm text-white tabular-nums'
      },
      pager: {} as Record<string, string>,
      terms: {} as Record<string, string>,
      slider: {} as Record<string, string>,
      article: {} as Record<string, string>,
      links: {} as Record<string, string>,
      channels: {} as Record<string, string>,
      heading: {} as Record<string, string>,
      list: { posts: '', empty: '', pagination: '' },
      // The numbers of the pages below a list, in `list.pagination`: their row
      // (`list`), every button (`item`) and what sets some of them apart, the
      // gap between two numbers, and the button that adds the next page.
      // Left empty, a part looks like the buttons of Nuxt UI.
      pages: { list: '', item: '', current: '', previous: '', next: '', gap: '', more: '' },
      sidebar: {} as Record<string, string>,
      // The search in the menu of a small screen, above its entries.
      menuSearch: 'mb-3',
      // A blog in several languages: the offer to a reader whose browser asks
      // for another language. It has a plain look of its own, so that a theme
      // written for one language works unchanged.
      language: {
        // The links to the other languages in the sidebar (box `languages`).
        list: '',
        link: '',
        // Added to the list from seven links on, which then has two columns.
        columns: 'grid grid-cols-2 content-start gap-x-4',
        // The other languages in the menu of a small screen, below its entries.
        menu: 'mt-3 border-t border-current/20 pt-3',
        // The line below a post or a page that names its other languages.
        also: 'mt-6 text-sm',
        alsoLink: 'underline underline-offset-2 hover:no-underline',
        offer: 'fixed inset-x-0 bottom-0 z-40 flex flex-wrap items-center justify-center gap-x-6 gap-y-3 border-t border-default bg-default px-4 py-3 text-sm text-default shadow-lg',
        offerText: 'm-0',
        offerActions: 'flex gap-2'
      }
    }
  }
})
