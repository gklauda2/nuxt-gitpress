// The look of every part of the public site, after the WordPress theme
// Hiero: a dark band with the name of the site and the menu, large condensed
// headings in capitals and a sidebar whose headings stand on a coloured line.
// Colours, fonts and sizes are in `assets/css/main.css`.
const BAR_TEXT = '[--ui-text-highlighted:#fff] [--ui-text-muted:#fff]'

export default defineAppConfig({
  blog: {
    menuMode: 'slideover' as const,
    postOrientation: 'vertical',

    ui: {
      layout: {
        root: 'min-h-screen bg-page font-body text-body text-ink',
        frame: ''
      },

      page: {
        root: 'mx-auto grid max-w-frame gap-10 px-4 py-10 md:grid-cols-[minmax(0,1fr)_300px] lg:grid-cols-[minmax(0,1fr)_300px] lg:gap-10 lg:px-0',
        center: 'min-w-0 lg:col-auto',
        right: 'order-last lg:col-auto'
      },

      // A dark band over the whole width with the name of the site; the menu
      // is a darker bar at its lower edge.
      header: {
        root: `static h-auto border-b-0 bg-bar pt-10 backdrop-blur-none ${BAR_TEXT}`,
        container: 'h-[50px] max-w-frame justify-start gap-0 bg-[#060608] px-0 sm:px-0 lg:px-0',
        left: 'md:hidden lg:flex-none',
        center: 'md:flex',
        right: 'hidden',
        title: 'hidden',
        toggle: 'ms-0 h-[50px] gap-2 rounded-none px-5 font-heading text-xl font-normal tracking-[1px] text-white uppercase hover:bg-transparent hover:text-white md:hidden',
        content: `bg-bar text-white ${BAR_TEXT} md:hidden`,
        overlay: 'md:hidden',
        header: 'h-auto px-0 sm:px-0',
        body: 'p-0 sm:p-0'
      },
      banner: 'mx-auto block w-full max-w-frame px-5 pb-8 md:px-0',
      bannerImage: '',
      bannerTitle: 'font-heading text-[2.6rem] leading-none tracking-[1px] text-white uppercase',

      menu: {
        root: 'gap-0',
        item: 'py-0',
        link: 'h-[50px] gap-0 rounded-none px-5 font-heading text-[1.2rem] leading-[50px] font-normal tracking-[1px] uppercase hover:bg-link data-[active]:bg-link aria-[current=page]:bg-link'
      },

      post: {
        root: 'mb-8 block overflow-visible rounded-none border-b border-line p-0 pb-6 sm:p-0 sm:pb-6',
        body: 'flex flex-col p-0 sm:p-0',
        title: 'order-first font-heading text-title font-bold text-wrap text-ink uppercase',
        titleLink: 'hover:text-link',
        meta: 'mt-1 mb-0 block',
        date: 'text-meta text-muted',
        description: 'prose-body mt-4 flow-root text-body text-wrap text-ink',
        image: 'mb-4 block h-auto w-thumb sm:float-left sm:rtl:float-right sm:me-5',
        footer: 'mt-4 text-center',
        more: 'text-link hover:underline'
      },

      box: {
        root: 'mb-10 block rounded-none',
        container: 'block gap-0 p-0 sm:p-0',
        wrapper: 'block',
        body: 'block',
        title: 'mb-4 border-b-[3px] border-link font-heading text-[1.44rem] leading-10 font-bold tracking-[2px] text-wrap text-ink uppercase',
        description: 'mt-0 text-[0.9rem] leading-[1.8] text-wrap text-ink'
      },

      footer: {
        root: 'bg-bar text-meta text-[#999]',
        container: 'block max-w-frame px-4 py-4 sm:px-4 lg:block lg:px-0 lg:py-4',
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
        title: 'font-heading text-title font-bold text-ink uppercase',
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
        root: 'mb-6 font-heading text-title font-bold uppercase',
        label: 'text-muted'
      },

      // A list of posts: the note of an empty list and the pagination.
      list: {
        empty: 'py-5',
        pagination: 'mt-4 flex justify-center'
      },

      // The numbers of the pages: in the letters of the headings, over the line of a box.
      pages: {
        list: 'flex w-full flex-wrap items-stretch justify-center border-b-[3px] border-link',
        item: 'h-full rounded-none bg-transparent px-3.5 py-1.5 font-heading text-lg leading-7 font-bold tracking-wide text-ink uppercase ring-0 max-sm:text-[0.9375rem] max-sm:tracking-normal hover:bg-transparent hover:text-link active:bg-transparent',
        current: 'bg-link text-white hover:bg-link hover:text-white active:bg-link',
        gap: 'block px-2 py-1.5 font-heading text-lg leading-7 text-muted',
        more: 'rounded-none bg-link px-8 py-2 font-heading text-xl font-bold tracking-wide text-white uppercase ring-0 hover:bg-bar active:bg-bar'
      },

      // The button that unfolds the rest of the sidebar on a narrow screen.
      sidebar: {
        more: 'w-full border border-line px-3 py-2 text-sm font-bold text-link md:hidden'
      }
    }
  }
})
