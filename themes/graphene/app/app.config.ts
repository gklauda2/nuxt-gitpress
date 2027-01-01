// The look of every part of the public site, after the WordPress theme
// Graphene: a striped page, a dark bar with the menu below the header image,
// posts and sidebar boxes as white cards, the boxes under dark title bars.
// Colours, fonts and sizes are in `assets/css/main.css`.
export default defineAppConfig({
  blog: {
    ui: {
      // The page as a whole and the frame around header, text and footer.
      layout: {
        root: 'min-h-screen bg-page bg-pattern-page font-body text-body text-ink lg:py-8',
        frame: 'mx-auto max-w-frame shadow-frame'
      },

      // UPage: text and sidebar.
      page: {
        root: 'grid gap-5 bg-canvas bg-pattern-canvas p-2.5 md:grid-cols-[minmax(0,1fr)_16rem] md:pt-5 lg:grid-cols-[minmax(0,1fr)_16rem] lg:gap-5',
        center: 'min-w-0 lg:col-auto',
        right: 'order-last lg:col-auto'
      },

      // UHeader: the bar with the menu. The picture or name of the site
      // stands above it; `title` is the name inside the bar.
      header: {
        root: 'static h-auto border-b-0 bg-bar bg-pattern-bar text-bar-ink backdrop-blur-none [--ui-text-highlighted:var(--color-bar-ink)] [--ui-text-muted:var(--color-bar-ink)]',
        container: 'h-auto max-w-none justify-start gap-0 px-2.5 sm:px-2.5 lg:px-2.5',
        left: 'md:hidden lg:flex-none',
        center: 'md:flex',
        right: 'hidden',
        title: 'hidden',
        toggle: 'ms-0 gap-2 rounded-none px-1.5 py-3 text-base font-bold text-bar-ink uppercase hover:bg-transparent hover:text-bar-ink md:hidden',
        content: 'bg-bar text-bar-ink [--ui-text-highlighted:var(--color-bar-ink)] [--ui-text-muted:var(--color-bar-ink)] md:hidden',
        overlay: 'md:hidden',
        header: 'h-auto px-2.5 sm:px-2.5',
        body: 'p-2.5 sm:p-2.5'
      },
      banner: 'block bg-bar',
      bannerImage: 'block h-auto w-full',
      bannerTitle: 'block px-4 py-10 font-heading text-4xl text-bar-ink',

      // UNavigationMenu: the entries of the menu, in the bar and in the
      // panel of a narrow screen.
      menu: {
        root: 'gap-0',
        item: 'py-0',
        link: 'gap-0 rounded-none px-2.5 py-2.5 text-[0.9375rem] leading-4 font-bold uppercase hover:bg-white/10 data-[active]:bg-white/15 aria-[current=page]:bg-white/15'
      },

      // UBlogPost: a post, in a list and on its own.
      post: {
        root: 'mb-2.5 block overflow-visible rounded-none border border-line bg-surface px-2.5 pt-4 pb-2.5 data-[pinned]:bg-surface-pinned sm:px-5 sm:pt-4 sm:pb-2.5',
        body: 'flex flex-col p-0 sm:p-0',
        title: 'order-first font-heading text-title font-normal text-wrap text-link',
        titleLink: 'hover:underline',
        meta: 'mt-0.5 mb-0 block',
        date: 'border-b border-dotted border-ink/60 text-meta text-ink',
        description: 'prose-body mt-3 flow-root text-body text-wrap text-ink',
        image: 'mx-auto mb-3 block h-auto w-thumb bg-frame p-1.5 sm:float-left sm:rtl:float-right sm:me-4 sm:mb-2',
        footer: 'mt-1',
        more: 'inline-block rounded-sm bg-bar bg-bar-gradient px-3 py-1.5 text-meta font-bold text-bar-ink hover:opacity-85'
      },

      // UPageCard: a box of the sidebar.
      box: {
        root: 'mb-5 block rounded-none bg-surface shadow-box',
        container: 'block gap-0 p-0 sm:p-0',
        wrapper: 'block',
        body: 'block',
        title: 'bg-bar bg-bar-gradient px-3 py-0.5 text-[0.9375rem] leading-5 font-normal text-wrap text-bar-ink',
        description: 'mt-0 px-3 py-2.5 text-body text-wrap text-ink'
      },

      // UFooter.
      footer: {
        root: 'bg-bar text-meta text-bar-ink/70',
        container: 'block max-w-none px-4 py-3 sm:px-4 lg:block lg:px-4 lg:py-3',
        left: 'mt-0 block lg:block',
        center: 'hidden',
        right: 'hidden'
      },

      // An image opened in full size (UModal) and the link around an image.
      viewer: {
        link: 'cursor-zoom-in outline-none focus-visible:[&>img]:outline-2 focus-visible:[&>img]:outline-offset-2 focus-visible:[&>img]:outline-link',
        overlay: 'bg-black/85',
        content: 'divide-y-0 bg-transparent ring-0 shadow-none',
        stage: 'flex size-full cursor-zoom-out items-center justify-center p-2 sm:p-6',
        image: 'max-h-full max-w-full object-contain',
        close: 'absolute top-2 end-2 z-10'
      },

      // The links to the older and the newer post above a single post.
      pager: {
        root: 'mb-2.5 flex flex-wrap justify-between gap-x-6 gap-y-1 text-xs text-muted',
        older: 'hover:text-link',
        newer: 'ms-auto text-end hover:text-link'
      },

      // Categories and tags under a single post.
      terms: {
        root: 'mt-4 text-meta text-muted',
        link: 'text-link hover:underline'
      },

      // The slider of the featured posts on the home page (UCarousel).
      slider: {
        root: 'relative mb-10',
        toggle: 'absolute top-2 end-2 z-10',
        slide: 'relative block aspect-[11/5] bg-bar bg-cover bg-center',
        caption: 'absolute inset-x-0 bottom-0 block bg-black/80 px-2.5 py-1.5 text-white',
        title: 'block text-lg leading-snug font-bold',
        description: 'line-clamp-2 text-sm leading-snug max-sm:hidden',
        dot: 'bg-ink/25 data-[state=active]:bg-ink'
      },

      // A page.
      article: {
        root: 'border border-line bg-surface px-2.5 pt-4 pb-2.5 sm:px-5',
        title: 'font-heading text-title text-link',
        body: 'prose-body mt-3'
      },

      // Lists of links in the sidebar: categories and recent posts.
      links: {
        categories: 'space-y-1 text-sm leading-snug',
        link: 'text-link hover:underline',
        count: 'text-muted',
        nested: 'ms-4 mt-1',
        posts: 'space-y-1.5 text-sm leading-snug'
      },

      // The icons of the channels in the sidebar.
      channels: {
        root: 'flex flex-wrap gap-2',
        link: 'block text-ink hover:text-link',
        icon: 'block size-7'
      },

      // The heading of a category, a tag and the search.
      heading: {
        root: 'mb-2.5 font-heading text-title',
        label: 'text-muted'
      },

      // A list of posts: the note of an empty list and the pagination.
      list: {
        empty: 'border border-line bg-surface p-5',
        pagination: 'mt-4 flex justify-center'
      },

      // The numbers of the pages: the dark buttons of "Read more", the current one light.
      pages: {
        list: 'flex flex-wrap items-center justify-center gap-1.5',
        item: 'rounded-sm bg-bar bg-bar-gradient px-2.5 py-1.5 text-xs font-bold text-bar-ink ring-0 hover:bg-bar hover:opacity-85 active:bg-bar',
        current: 'bg-surface bg-none text-ink ring ring-line hover:bg-surface hover:opacity-100 active:bg-surface',
        gap: 'px-1 text-xs',
        more: 'rounded-sm bg-bar bg-bar-gradient px-5 py-2 text-sm font-bold text-bar-ink ring-0 hover:bg-bar hover:opacity-85 active:bg-bar'
      },

      // The button that unfolds the rest of the sidebar on a narrow screen.
      sidebar: {
        more: 'w-full bg-surface px-3 py-2 text-sm font-bold text-link shadow-box md:hidden'
      }
    }
  }
})
