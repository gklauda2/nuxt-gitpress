// The look of every part of the public site, after the WordPress theme
// Baskerville 2: the name of the site on the header image, a dark bar with the
// menu, posts as white tiles in up to three columns, a single post on a sheet
// of its own, and the boxes of the sidebar in a dark band at the end of the page.
// Colours, fonts and sizes are in `assets/css/main.css`.
const BAR_TEXT = '[--ui-border-inverted:#fff] [--ui-text-highlighted:#fff] [--ui-text-muted:var(--color-bar-ink)]'

// The boxes stand on a dark ground: the colours of the page, and those of Nuxt
// UI for the search button, turn light inside it.
const ON_DARK = '[--color-ink:#d4d4d4] [--color-muted:#a3a3a3] [--color-link:#13c4a5] [--color-line:#4a4a4a] [--ui-bg:#373737] [--ui-bg-elevated:#444] [--ui-border:#4a4a4a] [--ui-border-accented:#4a4a4a] [--ui-border-inverted:#fff] [--ui-primary:#13c4a5] [--ui-text:#d4d4d4] [--ui-text-dimmed:#a3a3a3] [--ui-text-muted:#a3a3a3] [--ui-text-toned:#d4d4d4] [--ui-text-highlighted:#fff]'

export default defineAppConfig({
  blog: {
    menuMode: 'slideover' as const,
    postOrientation: 'vertical',
    postTiles: true,
    // The picture fills the tile, and the sheet of a single post.
    postImageSizes: {
      list: '(min-width: 64rem) 360px, (min-width: 48rem) 46vw, 100vw',
      post: '(min-width: 62rem) 944px, 100vw'
    },

    ui: {
      layout: {
        root: 'min-h-screen bg-page font-body text-body text-ink',
        frame: ''
      },

      // The boxes stand below the text on every screen, on a band across the
      // whole width. Its inner spacing keeps them in line with the text above.
      page: {
        root: 'block lg:block',
        center: 'mx-auto max-w-frame px-4 pt-12 pb-12 md:px-8 md:pt-16 md:pb-16 xl:px-0',
        right: `gap-x-14 bg-band px-5 py-12 text-ink md:columns-2 md:px-8 md:py-15 lg:columns-3 xl:px-[max(2rem,calc((100%-var(--container-frame))/2))] ${ON_DARK}`
      },

      header: {
        root: `static h-auto border-b-0 bg-bar backdrop-blur-none ${BAR_TEXT}`,
        container: 'h-auto min-h-16 max-w-frame justify-start gap-0 px-0 sm:px-0 md:min-h-17 md:px-2 lg:px-2 xl:px-0',
        left: 'md:hidden lg:flex-none',
        center: 'md:flex',
        right: 'hidden',
        title: 'hidden',
        toggle: 'ms-0 h-16 gap-2 rounded-none px-5 text-[0.9rem] font-bold tracking-[1px] text-white uppercase hover:bg-transparent hover:text-white md:hidden',
        content: `bg-bar text-white ${BAR_TEXT} md:hidden`,
        overlay: 'md:hidden',
        header: 'h-auto px-0 sm:px-0',
        body: 'p-0 sm:p-0'
      },

      // The image is dimmed so far that white letters stay readable on a white one.
      banner: 'relative block overflow-hidden bg-bar px-5 py-9 text-center focus-visible:outline-none focus-visible:after:absolute focus-visible:after:inset-1 focus-visible:after:border-2 focus-visible:after:border-white md:px-8 md:py-[70px]',
      bannerBackdrop: 'absolute inset-0 size-full object-cover brightness-[0.46]',
      bannerImage: 'hidden',
      bannerTitle: 'relative block font-heading text-[1.75rem] leading-tight text-white text-shadow-[1px_1px_3px_rgb(0_0_0/0.7)] md:text-[2.53rem] md:leading-none',
      bannerTagline: 'relative mt-2 block text-base leading-snug text-white text-shadow-[1px_1px_3px_rgb(0_0_0/0.8)] md:mt-5 md:text-[1.24rem] md:leading-[1.1]',

      // A slash between the entries of the bar.
      menu: {
        root: 'gap-0',
        list: 'flex-wrap',
        item: 'relative py-0 md:not-last:after:absolute md:not-last:after:end-0 md:not-last:after:top-1/2 md:not-last:after:-translate-y-1/2 md:not-last:after:text-sm md:not-last:after:text-[#666] md:not-last:after:content-["/"]',
        link: 'h-12 gap-0 rounded-none px-5 text-[0.9rem] font-bold tracking-[1px] text-bar-ink uppercase hover:text-white md:h-17 md:px-6.5 data-[active]:text-white aria-[current=page]:text-white focus-visible:before:outline-white'
      },

      // The same classes serve the tile in a list and the sheet of a single
      // post, which says `data-kind="post"`. The box around date, title and text
      // steps back (`contents`), so that the line of the date can stand last, below
      // the footer with "Read more" or the categories.
      post: {
        root: 'group/post mb-9 flex flex-col overflow-hidden rounded-[3px] bg-surface p-0 shadow-box sm:p-0 in-data-tiles:mb-0 data-[kind=post]:mx-auto data-[kind=post]:max-w-sheet',
        body: 'contents',
        // The little triangle hangs from the line below the title.
        title: 'relative order-1 border-b border-line px-5 py-7 font-heading text-title font-normal text-wrap text-heading md:px-9 before:absolute before:start-9 before:top-full before:z-1 before:border-x-11 before:border-t-11 before:border-x-transparent before:border-t-line after:absolute after:start-[calc(2.25rem+1px)] after:top-full after:z-1 after:-mt-px after:border-x-10 after:border-t-10 after:border-x-transparent after:border-t-surface md:group-data-[kind=post]/post:px-24 md:group-data-[kind=post]/post:py-19 md:group-data-[kind=post]/post:text-[2.53rem] md:group-data-[kind=post]/post:leading-[1.2] md:group-data-[kind=post]/post:before:start-24 md:group-data-[kind=post]/post:after:start-[calc(6rem+1px)]',
        titleLink: 'hover:text-link',
        meta: 'order-4 mt-auto mb-0 block bg-foot px-5 py-4 md:px-9 md:group-data-[kind=post]/post:px-24 group-data-[kind=post]/post:bg-dark group-data-[kind=post]/post:pt-0 group-data-[kind=post]/post:pb-7',
        date: 'text-meta font-bold text-muted group-data-[kind=post]/post:text-white',
        description: 'prose-body order-2 mt-0 flow-root px-5 pt-9 pb-9 text-[1.0625rem] leading-[1.5] text-wrap text-soft md:px-9 group-data-[kind=post]/post:text-body group-data-[kind=post]/post:text-ink md:group-data-[kind=post]/post:px-24 md:group-data-[kind=post]/post:py-20',
        // Up to the edges of the tile, against its inner spacing.
        image: '-mx-5 -mt-9 mb-9 block h-auto w-[calc(100%+2.5rem)] max-w-none! md:-mx-9 md:w-[calc(100%+4.5rem)] md:group-data-[kind=post]/post:-mx-24 md:group-data-[kind=post]/post:-mt-20 md:group-data-[kind=post]/post:mb-20 md:group-data-[kind=post]/post:w-[calc(100%+12rem)]',
        footer: 'order-3 -mt-4 px-5 pb-8 md:px-9 md:group-data-[kind=post]/post:px-24 group-data-[kind=post]/post:mt-0 group-data-[kind=post]/post:bg-dark group-data-[kind=post]/post:pt-7 group-data-[kind=post]/post:pb-2',
        more: 'text-link hover:underline'
      },

      box: {
        root: 'mb-12 block break-inside-avoid rounded-none',
        container: 'block gap-0 p-0 sm:p-0',
        wrapper: 'block',
        body: 'block',
        title: 'mb-5 font-heading text-[0.9rem] leading-snug font-normal tracking-[1px] text-wrap text-white uppercase',
        description: 'mt-0 text-[0.9375rem] leading-[1.7] text-wrap text-ink'
      },

      footer: {
        root: 'bg-bar text-[0.8125rem] font-bold tracking-[1px] text-bar-ink uppercase',
        container: 'block max-w-frame px-5 py-10 sm:px-5 md:px-8 lg:block lg:px-8 lg:py-10 xl:px-0',
        left: 'mt-0 block lg:block',
        center: 'hidden',
        right: 'hidden'
      },

      // An image opened in full size (UModal) and the link around an image.
      viewer: {
        link: 'cursor-zoom-in outline-none focus-visible:[&>img]:outline-2 focus-visible:[&>img]:-outline-offset-2 focus-visible:[&>img]:outline-link',
        overlay: 'bg-black/85',
        content: 'divide-y-0 bg-transparent ring-0 shadow-none',
        stage: 'flex size-full cursor-zoom-out items-center justify-center p-2 sm:p-6',
        image: 'max-h-full max-w-full object-contain',
        close: 'absolute top-2 end-2 z-10'
      },

      // The links to the older and the newer post above a single post.
      pager: {
        root: 'mx-auto mb-5 flex max-w-sheet flex-wrap justify-between gap-x-6 gap-y-1 text-meta text-muted',
        older: 'hover:text-link',
        newer: 'ms-auto text-end hover:text-link'
      },

      // Categories and tags under a single post, on the dark strip.
      terms: {
        root: 'text-meta text-white',
        link: 'font-bold text-white hover:underline'
      },

      // The slider of the featured posts on the home page (UCarousel).
      slider: {
        root: 'relative mb-14',
        toggle: 'absolute top-2 end-2 z-10',
        slide: 'relative block aspect-[11/5] overflow-hidden rounded-[3px] bg-bar bg-cover bg-center',
        caption: 'absolute inset-x-0 bottom-0 block bg-black/75 px-5 py-3 text-white md:px-9 md:py-5',
        title: 'block font-heading text-lg leading-snug md:text-[1.75rem]',
        description: 'mt-1 line-clamp-2 text-sm leading-normal max-sm:hidden',
        dot: 'bg-ink/25 data-[state=active]:bg-ink'
      },

      // A page: the same sheet as a single post.
      article: {
        root: 'mx-auto max-w-sheet overflow-hidden rounded-[3px] bg-surface shadow-box',
        title: 'relative border-b border-line px-5 py-7 font-heading text-title text-heading md:px-24 md:py-19 md:text-[2.53rem] md:leading-[1.2] before:absolute before:start-9 before:top-full before:border-x-11 before:border-t-11 before:border-x-transparent before:border-t-line after:absolute after:start-[calc(2.25rem+1px)] after:top-full after:-mt-px after:border-x-10 after:border-t-10 after:border-x-transparent after:border-t-surface md:before:start-24 md:after:start-[calc(6rem+1px)]',
        body: 'prose-body px-5 py-9 md:px-24 md:py-20'
      },

      // Lists of links in the sidebar: categories and recent posts.
      links: {
        categories: 'space-y-2 text-[0.9375rem] leading-snug',
        link: 'text-link hover:underline',
        count: 'text-muted',
        nested: 'ms-4 mt-2',
        posts: 'space-y-2.5 text-[0.9375rem] leading-snug'
      },

      // The icons of the channels in the sidebar.
      channels: {
        root: 'flex flex-wrap gap-3',
        link: 'block text-ink hover:text-white',
        icon: 'block size-7'
      },

      // The heading of a category, a tag and the search.
      heading: {
        root: 'mb-10 text-center font-heading text-title text-heading',
        label: 'text-muted'
      },

      // A list of posts: its tiles, the note of an empty list and the pagination.
      list: {
        posts: 'grid items-start gap-9 md:grid-cols-2 lg:grid-cols-3',
        empty: 'py-5 text-center',
        pagination: 'mt-12 flex justify-center'
      },

      // The numbers of the pages: small tiles like those of the posts above them.
      pages: {
        list: 'flex flex-wrap items-center justify-center gap-2',
        item: 'min-h-11 min-w-11 justify-center rounded-[3px] bg-surface px-4 text-sm font-bold text-soft max-sm:text-[0.8125rem] shadow-box ring-0 hover:bg-surface hover:text-link active:bg-surface',
        current: 'bg-dark text-white hover:bg-dark hover:text-white active:bg-dark',
        gap: 'px-1 text-sm text-muted',
        more: 'rounded-[3px] bg-surface px-10 py-4 text-sm font-bold text-link shadow-box ring-0 hover:bg-surface hover:text-heading active:bg-surface'
      },

      // The button that unfolds the rest of the sidebar on a narrow screen.
      sidebar: {
        more: 'w-full rounded-[3px] border border-line px-3 py-2 text-sm font-bold text-link md:hidden'
      }
    }
  }
})
