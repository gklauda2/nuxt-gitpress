// The look of every part of the public site, after the WordPress theme
// Twenty Twelve: a white sheet on a grey page, the name of the site above a
// plain menu between two hairlines, the header image below it, posts parted
// by a double line and a sidebar without boxes. Colours, fonts and sizes are
// in `assets/css/main.css`.
export default defineAppConfig({
  blog: {
    ui: {
      // The page as a whole and the sheet around header, text and footer.
      layout: {
        root: 'min-h-screen bg-page font-body text-body text-ink lg:py-12',
        frame: 'mx-auto max-w-frame bg-surface px-5 shadow-frame md:px-10'
      },

      // UPage: text and sidebar.
      page: {
        root: 'grid gap-x-14 gap-y-10 pt-6 md:grid-cols-[minmax(0,1fr)_15.625rem] lg:grid-cols-[minmax(0,1fr)_15.625rem] lg:gap-x-[5.3125rem]',
        center: 'min-w-0 lg:col-auto',
        right: 'order-last lg:col-auto'
      },

      // UHeader: the menu between two hairlines. The name of the site stands
      // above it and the header image below (components/SiteHeader.vue).
      header: {
        root: 'static h-auto border-b-0 bg-transparent pt-6 backdrop-blur-none',
        container: 'h-auto max-w-none justify-start gap-0 border-y border-line px-0 sm:px-0 lg:px-0',
        left: 'md:hidden lg:flex-none',
        center: 'md:flex',
        right: 'hidden',
        title: 'hidden',
        toggle: 'ms-0 gap-2 rounded-none px-0 py-3 text-xs font-bold text-menu uppercase hover:bg-transparent hover:text-ink md:hidden',
        content: 'bg-surface md:hidden',
        overlay: 'md:hidden',
        header: 'h-auto px-5 sm:px-5',
        body: 'p-5 sm:p-5'
      },
      banner: 'mb-6 block',
      bannerTitle: 'block text-[1.625rem] leading-tight font-bold text-heading hover:text-link md:leading-[3rem]',
      bannerTagline: 'block text-[0.8125rem] leading-6 text-muted',
      headerImage: 'mt-6 block h-auto w-full rounded-[3px] shadow-image',

      // UNavigationMenu: the entries of the menu, in the bar and in the
      // panel of a narrow screen.
      menu: {
        root: 'gap-0',
        list: 'gap-x-10',
        item: 'py-0',
        link: 'gap-0 rounded-none px-0 py-0 text-xs leading-[2.75rem] font-bold text-menu uppercase before:hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current focus-visible:outline-solid hover:text-ink data-[active]:text-ink aria-[current=page]:text-ink'
      },

      // UBlogPost: a post, in a list and on its own.
      post: {
        root: 'mb-12 block overflow-visible rounded-none border-0 border-b-4 border-double border-line bg-transparent pb-6 ring-0',
        body: 'flex flex-col p-0 sm:p-0',
        title: 'order-first text-title font-normal text-wrap text-link',
        titleLink: 'hover:text-link-hover',
        meta: 'mt-1 mb-0 block',
        date: 'text-meta text-muted',
        description: 'prose-body mt-4 flow-root text-body text-wrap text-ink',
        image: 'mx-auto mb-3 block h-auto w-thumb rounded-[3px] shadow-image sm:float-left sm:rtl:float-right sm:mt-1.5 sm:me-6 sm:mb-3',
        footer: 'mt-2',
        more: 'text-link underline hover:text-link-hover'
      },

      // UPageCard: a part of the sidebar, without a box around it.
      box: {
        root: 'mb-12 block rounded-none bg-transparent shadow-none ring-0',
        container: 'block gap-0 p-0 sm:p-0',
        wrapper: 'block',
        body: 'block',
        title: 'mb-4 text-[0.6875rem] leading-6 font-bold text-wrap text-menu uppercase',
        description: 'mt-0 text-body text-wrap text-ink'
      },

      // UFooter.
      footer: {
        root: 'mt-6 border-t border-line text-xs leading-6 text-muted',
        container: 'block max-w-none px-0 py-6 sm:px-0 lg:block lg:px-0 lg:py-6',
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
        root: 'mb-6 flex flex-wrap justify-between gap-x-6 gap-y-1 text-meta text-muted',
        older: 'text-link hover:text-link-hover',
        newer: 'ms-auto text-end text-link hover:text-link-hover'
      },

      // Categories and tags under a single post.
      terms: {
        root: 'mt-6 text-meta text-muted',
        link: 'text-link hover:text-link-hover'
      },

      // The slider of the featured posts on the home page (UCarousel).
      slider: {
        root: 'relative mb-12',
        toggle: 'absolute top-2 end-2 z-10',
        slide: 'relative block aspect-[11/5] overflow-hidden rounded-[3px] bg-heading bg-cover bg-center',
        caption: 'absolute inset-x-0 bottom-0 block bg-black/75 px-4 py-2 text-white',
        title: 'block text-lg leading-snug font-bold',
        description: 'line-clamp-2 text-sm leading-snug max-sm:hidden',
        dot: 'bg-ink/25 data-[state=active]:bg-ink'
      },

      // A page.
      article: {
        root: 'mb-12 border-b-4 border-double border-line pb-6',
        title: 'text-title font-normal text-ink',
        body: 'prose-body mt-4'
      },

      // Lists of links in the sidebar: categories and recent posts.
      links: {
        categories: 'space-y-1 leading-snug',
        link: 'text-muted hover:text-link',
        count: 'text-muted',
        nested: 'ms-4 mt-1',
        posts: 'space-y-1.5 leading-snug'
      },

      // The icons of the channels in the sidebar.
      channels: {
        root: 'flex flex-wrap gap-2',
        link: 'block text-ink hover:text-link',
        icon: 'block size-7'
      },

      // The heading of a category, a tag and the search.
      heading: {
        root: 'mb-12 border-b-4 border-double border-line pb-6 text-[0.6875rem] leading-6 font-bold text-menu uppercase',
        label: 'text-muted'
      },

      // A list of posts: the note of an empty list and the pagination.
      list: {
        empty: 'pb-6',
        pagination: 'mt-4 flex justify-center'
      },

      // The numbers of the pages: links without a box around them, as in the
      // text, with the two words at the edges.
      pages: {
        list: 'flex w-full flex-wrap items-center gap-x-3 gap-y-1 [&>[data-slot=previous]]:me-auto [&>[data-slot=next]]:ms-auto',
        item: 'rounded-none bg-transparent p-0 text-meta font-normal text-link ring-0 hover:bg-transparent hover:text-link-hover active:bg-transparent sm:min-w-0 [&:not([rel])]:hover:underline',
        current: 'font-bold text-ink hover:text-ink',
        gap: 'text-meta text-muted',
        more: 'rounded-[3px] bg-linear-to-b from-[#f4f4f4] to-[#e6e6e6] px-4 py-2 text-meta text-menu ring-[#d2d2d2] hover:bg-[#ebebeb] hover:from-[#f9f9f9] hover:to-[#ebebeb] active:bg-[#ebebeb]'
      },

      // The button that unfolds the rest of the sidebar on a narrow screen.
      sidebar: {
        more: 'w-full border border-line px-3 py-2 text-xs font-bold text-menu uppercase md:hidden'
      }
    }
  }
})
