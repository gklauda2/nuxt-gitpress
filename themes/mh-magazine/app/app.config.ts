// The look of every part of the public site, after the WordPress theme
// MH Magazine in its dark colours: light text on a dark page, the name of
// the site in bold capitals with the tagline on a line below it, a menu in
// red capitals, and posts listed with their picture beside the text (it floats in it).
// Colours, fonts and sizes are in `assets/css/main.css`.
const BAR_TEXT = '[--ui-text-highlighted:var(--color-link)] [--ui-text-muted:var(--color-link)]'

export default defineAppConfig({
  blog: {
    menuMode: 'slideover' as const,
    postOrientation: 'vertical',

    ui: {
      layout: {
        root: 'theme-page min-h-screen bg-page font-body text-body text-ink',
        frame: ''
      },

      page: {
        root: 'mx-auto grid max-w-frame gap-8 px-5 py-6 md:grid-cols-[minmax(0,1fr)_280px] lg:grid-cols-[minmax(0,1fr)_280px] lg:gap-10',
        center: 'min-w-0 lg:col-auto',
        right: 'order-last lg:col-auto'
      },

      // The name of the site and the tagline on the dark page, the menu in
      // red capitals below them.
      header: {
        root: `static h-auto border-b-0 bg-bar pt-8 backdrop-blur-none ${BAR_TEXT}`,
        container: 'h-auto min-h-[42px] max-w-frame justify-start gap-0 px-0 sm:px-0 lg:px-0',
        left: 'md:hidden lg:flex-none',
        center: 'md:flex',
        right: 'hidden',
        title: 'hidden',
        toggle: 'ms-5 h-[42px] gap-2 rounded-none px-0 text-sm font-bold text-link uppercase hover:bg-transparent hover:text-white md:hidden',
        content: `bg-bar text-ink ${BAR_TEXT} md:hidden`,
        overlay: 'md:hidden',
        header: 'h-auto px-0 sm:px-0',
        body: 'p-0 sm:p-0'
      },
      banner: 'mx-auto block w-full max-w-frame px-5 pb-6',
      bannerImage: '',
      bannerTitle: 'block text-[1.6rem] leading-tight font-bold text-ink uppercase sm:text-[2rem]',
      bannerTagline: 'mt-2.5 inline-block border-t border-[#e5e5e5] pt-2.5 text-sm font-bold text-ink uppercase',

      menu: {
        root: 'gap-0',
        item: 'py-0',
        link: 'h-[42px] gap-0 rounded-none px-5 text-sm leading-[42px] font-bold uppercase hover:bg-link hover:text-page data-[active]:bg-link data-[active]:text-page aria-[current=page]:bg-link aria-[current=page]:text-page'
      },

      post: {
        root: 'mb-5 block overflow-visible rounded-none border-b border-dotted border-white/30 p-0 pb-5 sm:p-0 sm:pb-5',
        body: 'flex flex-col p-0 sm:p-0',
        title: 'order-first text-title font-bold text-wrap text-ink',
        titleLink: 'hover:text-link',
        meta: 'mt-1 mb-0 block',
        date: 'text-meta text-muted',
        description: 'prose-body mt-2.5 flow-root text-body text-wrap text-ink',
        image: 'mb-3 block h-auto w-full sm:float-left sm:rtl:float-right sm:me-5 sm:mb-1 sm:w-thumb',
        footer: 'mt-3',
        more: 'font-bold text-link hover:underline'
      },

      box: {
        root: 'mb-8 block rounded-none',
        container: 'block gap-0 p-0 sm:p-0',
        wrapper: 'block',
        body: 'block',
        title: 'mb-4 border-b-[3px] border-link pb-1.5 text-base font-bold text-wrap text-ink uppercase',
        description: 'mt-0 text-[0.875rem] leading-[1.7] text-wrap text-ink'
      },

      footer: {
        root: 'bg-bar text-xs text-link',
        container: 'block max-w-frame border-t-[3px] border-white/30 px-5 py-3 sm:px-5 lg:block lg:px-5 lg:py-3',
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
        root: '',
        title: 'text-[1.75rem] leading-tight font-bold text-ink',
        body: 'prose-body mt-4'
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
        root: 'mb-6 border-b border-dotted border-white/30 pb-3 text-[1.5rem] leading-tight font-bold',
        label: 'text-muted'
      },

      // A list of posts: the note of an empty list and the pagination.
      list: {
        empty: 'py-5',
        pagination: 'mt-4 flex justify-center'
      },

      // The numbers of the pages: grey boxes, the current one in the colour of the links.
      pages: {
        list: 'flex w-full flex-wrap items-center gap-1.5 [&>[data-slot=more]]:flex-1',
        item: 'rounded-none bg-white/10 px-3.5 py-2.5 text-[0.8125rem] leading-none font-bold text-ink ring-0 hover:bg-link hover:text-page active:bg-link',
        current: 'bg-link text-page',
        gap: 'px-1 text-[0.8125rem] text-muted',
        more: 'w-full justify-center rounded-none bg-white/10 px-5 py-3 text-[0.8125rem] font-bold text-ink uppercase ring-0 hover:bg-link hover:text-page active:bg-link'
      },

      // The button that unfolds the rest of the sidebar on a narrow screen.
      sidebar: {
        more: 'w-full border border-line px-3 py-2 text-sm font-bold text-link md:hidden'
      }
    }
  }
})
