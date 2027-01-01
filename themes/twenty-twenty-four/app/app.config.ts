// The look of every part of the public site, after the WordPress theme
// Twenty Twenty-Four: an off-white page without a frame, the name of the
// site and the menu in one quiet bar, headings in a serif, much room between
// the parts and hairlines instead of boxes. Colours, fonts and sizes are in
// `assets/css/main.css`.
export default defineAppConfig({
  blog: {
    menuMode: 'slideover' as const,
    menuSide: 'right' as const,

    ui: {
      // The page as a whole; header, text and footer share one width.
      layout: {
        root: 'min-h-screen bg-page font-body text-body text-ink',
        frame: 'mx-auto max-w-frame px-5 md:px-10'
      },

      // UPage: text and sidebar.
      page: {
        root: 'grid gap-x-16 gap-y-14 pt-8 pb-16 md:grid-cols-[minmax(0,1fr)_15rem] md:pt-12 lg:grid-cols-[minmax(0,1fr)_17rem] lg:gap-x-24',
        center: 'min-w-0 lg:col-auto',
        right: 'order-last lg:col-auto'
      },

      // UHeader: one bar, the name of the site on the left and the menu on
      // the right. On a narrow screen the menu gives way to its button.
      header: {
        root: 'static h-auto border-b-0 bg-transparent backdrop-blur-none',
        container: 'h-auto max-w-none gap-6 px-0 py-6 sm:px-0 md:py-8 lg:px-0',
        left: 'min-w-0 lg:flex-none',
        center: 'md:flex md:flex-1 md:justify-end',
        right: 'gap-3 md:ms-2 lg:flex-none',
        title: 'flex items-center gap-3 text-base leading-snug font-semibold text-wrap text-ink hover:underline md:text-lg',
        toggle: 'me-0 gap-2 rounded-full px-3 py-2 text-sm font-medium text-ink hover:bg-ink/5 md:hidden',
        content: 'bg-page md:hidden',
        overlay: 'md:hidden',
        header: 'h-auto px-5 py-4 sm:px-5',
        body: 'p-5 sm:p-5'
      },
      banner: 'hidden',
      bannerIcon: 'size-8 shrink-0 rounded-lg',
      bannerTitle: 'hidden',
      headerChannels: 'hidden md:block',
      headerImage: 'mb-2 block h-auto max-h-72 w-full rounded-2xl object-cover',

      // UNavigationMenu: the entries of the menu, in the bar and in the
      // panel of a narrow screen.
      menu: {
        root: 'gap-0',
        list: 'gap-x-7',
        item: 'py-0',
        link: 'gap-0 rounded-none px-0 py-1.5 text-base font-normal text-ink before:hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current focus-visible:outline-solid hover:underline data-[active]:underline aria-[current=page]:underline underline-offset-4'
      },

      // UBlogPost: a post, in a list and on its own.
      post: {
        root: 'mb-12 block overflow-visible rounded-none border-0 border-b border-line bg-transparent pb-12 ring-0 sm:pb-12',
        body: 'flex flex-col p-0 sm:p-0',
        title: 'order-first font-heading text-title font-normal text-wrap text-ink',
        titleLink: 'decoration-1 underline-offset-4 hover:underline',
        meta: 'mt-3 mb-0 block',
        date: 'text-meta text-muted',
        description: 'prose-body mt-5 flow-root text-body text-wrap text-ink',
        image: 'mx-auto mb-4 block h-auto w-thumb rounded-lg sm:float-left sm:rtl:float-right sm:mt-1.5 sm:me-7 sm:mb-3',
        footer: 'mt-5',
        more: 'inline-block rounded-full bg-ink px-5 py-2.5 text-meta font-medium text-page hover:bg-ink/80'
      },

      // UPageCard: a part of the sidebar, without a box around it.
      box: {
        root: 'mb-10 block rounded-none bg-transparent shadow-none ring-0',
        container: 'block gap-0 p-0 sm:p-0',
        wrapper: 'block',
        body: 'block',
        title: 'mb-4 border-t border-ink pt-3 text-meta font-semibold text-wrap text-ink',
        description: 'mt-0 text-[0.9375rem] leading-relaxed text-wrap text-ink'
      },

      // UFooter.
      footer: {
        root: 'border-t border-line text-meta text-muted',
        container: 'block max-w-none px-0 py-10 sm:px-0 lg:block lg:px-0 lg:py-10',
        left: 'mt-0 block lg:block',
        center: 'hidden',
        right: 'hidden'
      },

      // An image opened in full size (UModal) and the link around an image.
      viewer: {
        link: 'cursor-zoom-in outline-none focus-visible:[&>img]:outline-2 focus-visible:[&>img]:outline-offset-2 focus-visible:[&>img]:outline-ink',
        overlay: 'bg-black/85',
        content: 'divide-y-0 bg-transparent ring-0 shadow-none',
        stage: 'flex size-full cursor-zoom-out items-center justify-center p-2 sm:p-6',
        image: 'max-h-full max-w-full object-contain',
        close: 'absolute top-2 end-2 z-10'
      },

      // The links to the older and the newer post above a single post.
      pager: {
        root: 'mb-8 flex flex-wrap justify-between gap-x-6 gap-y-1 text-meta text-muted',
        older: 'underline-offset-4 hover:text-ink hover:underline',
        newer: 'ms-auto text-end underline-offset-4 hover:text-ink hover:underline'
      },

      // Categories and tags under a single post.
      terms: {
        root: 'mt-6 text-meta text-muted',
        link: 'text-ink underline underline-offset-4 hover:no-underline'
      },

      // The slider of the featured posts on the home page (UCarousel).
      slider: {
        root: 'relative mb-14',
        toggle: 'absolute top-3 end-3 z-10',
        slide: 'relative block aspect-[16/8] overflow-hidden rounded-2xl bg-sand bg-cover bg-center',
        caption: 'absolute inset-x-0 bottom-0 block bg-linear-to-t from-black/80 to-transparent px-5 pt-12 pb-4 text-white',
        title: 'block font-heading text-2xl leading-snug font-normal',
        description: 'line-clamp-2 text-sm leading-snug max-sm:hidden',
        dot: 'bg-ink/25 data-[state=active]:bg-ink'
      },

      // A page.
      article: {
        root: 'mb-12',
        title: 'font-heading text-title font-normal text-ink',
        body: 'prose-body mt-6'
      },

      // Lists of links in the sidebar: categories and recent posts.
      links: {
        categories: 'space-y-1.5 text-[0.9375rem] leading-snug',
        link: 'text-ink underline-offset-4 hover:underline',
        count: 'text-muted',
        nested: 'ms-4 mt-1.5',
        posts: 'space-y-2 text-[0.9375rem] leading-snug'
      },

      // The icons of the channels in the sidebar.
      channels: {
        root: 'flex flex-wrap gap-3',
        link: 'block text-ink hover:text-accent',
        icon: 'block size-6'
      },

      // The heading of a category, a tag and the search.
      heading: {
        root: 'mb-10 border-b border-line pb-6 font-heading text-title font-normal',
        label: 'text-muted'
      },

      // A list of posts: the note of an empty list and the pagination.
      list: {
        empty: 'pb-6 text-muted',
        pagination: 'mt-4 flex justify-center'
      },

      // The numbers of the pages: plain, with the two words at the edges.
      pages: {
        list: 'flex w-full flex-wrap items-center gap-x-2 gap-y-1 [&>[data-slot=previous]]:me-auto [&>[data-slot=next]]:ms-auto [&>[data-slot=more]]:mx-auto',
        item: 'rounded-none bg-transparent px-1.5 py-1 text-meta font-normal text-ink underline-offset-4 ring-0 hover:bg-transparent hover:underline active:bg-transparent',
        current: 'text-muted underline decoration-accent decoration-2',
        gap: 'px-1 text-meta text-muted',
        more: 'rounded-full bg-ink px-6 py-3 text-meta font-medium text-page ring-0 hover:bg-ink/80 active:bg-ink/80'
      },

      // The button that unfolds the rest of the sidebar on a narrow screen.
      sidebar: {
        more: 'w-full rounded-full border border-ink px-4 py-2.5 text-meta font-medium text-ink md:hidden'
      }
    }
  }
})
