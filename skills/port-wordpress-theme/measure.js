// Run this in a page, of WordPress or of the blog: it returns what the main
// parts look like as computed by the browser. It changes nothing.
// The whole file is one expression, so any browser tool can evaluate it.
(() => {
  // The first selector that finds something visible names the part.
  const PARTS = {
    page: ['#__nuxt > div', 'body'],
    frame: ['#page', '.wp-site-blocks', '.site', '#wrapper', '#__nuxt > div > div', '#__nuxt'],
    header: ['#masthead', '.site-header', '#header', 'body header:not(article header)'],
    siteName: ['.site-title a', '.site-title', '#site-title a', '.header_title a', '.wp-block-site-title a', 'header a[href="/"]:not(nav a) span', 'header a[href="/"]:not(nav a)'],
    tagline: ['.site-description', '.wp-block-site-tagline', '#site-description', '.header_desc', 'header a[href="/"]:not(nav a) span + span'],
    menuLink: ['header nav a', '#site-navigation a', '#access a', '#header-menu a', '.main-navigation a'],
    menuButton: ['.menu-toggle', '.wp-block-navigation__responsive-container-open', 'header button[aria-expanded]', 'header button'],
    content: ['main', '#primary:not(.widget-area)', '#content'],
    post: ['main article', 'article', '.hentry', '.wp-block-post'],
    postTitle: ['.entry-title a', '.entry-title', '.wp-block-post-title a', '.wp-block-post-title', 'main article h1 a', 'main article h1', 'main article h2 a', 'main article h2'],
    postDate: ['.entry-date', '.posted-on', '.wp-block-post-date', 'main article time'],
    terms: ['.cat-links a', '.taxonomy-category a', 'main article a[rel~="tag"]', 'main article a[href*="/category/"]'],
    postText: ['.entry-content p', '.entry-summary p', '.wp-block-post-content p', 'main article .prose-body p'],
    postLink: ['.entry-content p a', '.wp-block-post-content p a', 'main article .prose-body p a'],
    postImage: ['.post-thumbnail img', '.wp-post-image', '.wp-block-post-featured-image img', 'main article img:not(.avatar)'],
    more: ['a.more-link', '.wp-block-post-excerpt__more-link', 'main article a[href*="#more"]'],
    heading2: ['.entry-content h2', '.wp-block-post-content h2', 'main article .prose-body h2'],
    heading3: ['.entry-content h3', '.wp-block-post-content h3', 'main article .prose-body h3'],
    list: ['.entry-content ul', '.wp-block-post-content ul', 'main article .prose-body ul'],
    tableCell: ['.entry-content td', '.wp-block-post-content td', 'main article .prose-body td'],
    code: ['.entry-content pre', '.wp-block-post-content pre', 'main article .prose-body pre'],
    quote: ['.entry-content blockquote', '.wp-block-post-content blockquote', 'main article .prose-body blockquote'],
    sidebar: ['#secondary', 'aside', '.widget-area', '#sidebar', '.sidebar'],
    sidebarTitle: ['.widget-title', '.widget h3', '#secondary h2', 'aside h2', 'aside h3'],
    sidebarLink: ['.widget li a', '#secondary a', 'aside li a', '.widget-area li a'],
    neighbours: ['.post-navigation', '.nav-single', '.wp-block-post-navigation-link', 'main nav:not(:has([data-slot="list"]))'],
    pagination: ['.pagination', '.nav-links:not(.post-navigation *)', '.wp-block-query-pagination', 'main [data-slot="list"]'],
    footer: ['#colophon', '.site-footer', 'footer']
  }

  // Boxes: the contrast of their own colours says nothing.
  const BOXES = ['page', 'frame', 'header', 'content', 'post', 'postImage', 'sidebar', 'neighbours', 'pagination']
  // Not every match is the part that is meant.
  const FITS = {
    // The name can be a picture; its link has no text then.
    siteName: element => element.textContent.trim() !== '',
    postText: element => element.textContent.trim().length > 80,
    postLink: element => element.closest('p').textContent.trim().length > 80,
    sidebarLink: element => element.textContent.trim() !== '',
    footer: element => !element.closest('article, main')
  }

  const canvas = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true })
  // Every notation of a colour becomes red, green, blue and opacity.
  const rgba = (colour) => {
    canvas.clearRect(0, 0, 1, 1)
    canvas.fillStyle = colour
    canvas.fillRect(0, 0, 1, 1)
    const [r, g, b, a] = canvas.getImageData(0, 0, 1, 1).data
    return [r, g, b, a / 255]
  }
  const over = (top, below) => [0, 1, 2].map(i => top[i] * top[3] + below[i] * (1 - top[3])).concat(1)
  const hex = colour => `#${colour.slice(0, 3).map(part => Math.round(part).toString(16).padStart(2, '0')).join('')}`

  // The colour behind an element. An image or a gradient on the way makes it uncertain.
  const background = (element) => {
    const layers = []
    let uncertain = false
    for (let at = element; at; at = at.parentElement) {
      const style = getComputedStyle(at)
      if (style.backgroundImage !== 'none') uncertain = true
      const colour = rgba(style.backgroundColor)
      if (colour[3] > 0) layers.push(colour)
      if (colour[3] === 1) break
    }
    return { colour: layers.reduceRight((below, top) => over(top, below), [255, 255, 255, 1]), uncertain }
  }
  const luminance = colour => colour.slice(0, 3)
    .map(part => part / 255)
    .map(part => part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4)
    .reduce((sum, part, i) => sum + part * [0.2126, 0.7152, 0.0722][i], 0)

  const visible = (element) => {
    const { width, height } = element.getBoundingClientRect()
    return width > 1 && height > 1 && getComputedStyle(element).visibility !== 'hidden'
  }

  const measure = (element, isBox) => {
    const style = getComputedStyle(element)
    const box = element.getBoundingClientRect()
    const behind = background(element)
    const ink = over(rgba(style.color), behind.colour)
    const [light, dark] = [luminance(ink), luminance(behind.colour)].sort((a, b) => b - a)
    const sides = property => ['Top', 'Right', 'Bottom', 'Left'].map(side => style[`${property}${side}${property === 'border' ? 'Width' : ''}`]).join(' ')
    const result = {
      box: `${Math.round(box.width)} x ${Math.round(box.height)} at ${Math.round(box.left + scrollX)}, ${Math.round(box.top + scrollY)}`,
      font: `${style.fontWeight} ${style.fontSize}/${style.lineHeight} ${style.fontFamily.replace(/"[^"]*Fallback: [^"]*", /g, '')}`,
      colour: hex(ink),
      background: hex(behind.colour) + (behind.uncertain ? ' (with an image or gradient)' : ''),
      ...(isBox ? {} : { contrast: Math.round((light + 0.05) / (dark + 0.05) * 100) / 100 }),
      padding: sides('padding'),
      margin: sides('margin')
    }
    const line = ['Top', 'Right', 'Bottom', 'Left'].find(side => style[`border${side}Width`] !== '0px')
    if (line) result.border = `${sides('border')} ${hex(rgba(style[`border${line}Color`]))}`
    if (style.letterSpacing !== 'normal') result.letterSpacing = style.letterSpacing
    if (style.textTransform !== 'none') result.textTransform = style.textTransform
    if (style.fontStyle !== 'normal') result.fontStyle = style.fontStyle
    if (style.borderTopLeftRadius !== '0px') result.radius = style.borderTopLeftRadius
    // Tailwind writes shadows of nothing in front of the real one.
    const shadow = style.boxShadow.replace(/rgba\(0, 0, 0, 0\) 0px 0px 0px 0px(, )?/g, '').replace(/, $/, '')
    if (shadow && shadow !== 'none') result.shadow = shadow
    if (style.textDecorationLine !== 'none') result.decoration = style.textDecorationLine
    return result
  }

  const parts = {}
  for (const [name, selectors] of Object.entries(PARTS)) {
    for (const selector of selectors) {
      const found = [...document.querySelectorAll(selector)].filter(visible)
      const element = found.find(FITS[name] ?? (() => true)) ?? (['footer', 'siteName'].includes(name) ? undefined : found[0])
      if (!element) continue
      parts[name] = { selector, ...measure(element, BOXES.includes(name)) }
      break
    }
  }
  // What stays in place while the page scrolls, drawn frames included.
  const fixed = [...document.querySelectorAll('body, body *')].flatMap(element => [null, '::before', '::after'].map((pseudo) => {
    const style = getComputedStyle(element, pseudo)
    if (!['fixed', 'sticky'].includes(style.position) || style.display === 'none' || (pseudo && style.content === 'none') || (!pseudo && !visible(element))) return null
    return `${element.localName}${element.id && `#${element.id}`}${pseudo ?? ''}: ${style.position}, ${style.width} x ${style.height}, ${hex(rgba(style.backgroundColor))}`
  })).filter(Boolean).slice(0, 12)

  return JSON.stringify({
    window: `${innerWidth} x ${innerHeight}`,
    scrollsSideways: document.documentElement.scrollWidth > document.documentElement.clientWidth,
    fixed,
    missing: Object.keys(PARTS).filter(name => !parts[name]),
    parts
  }, null, 2)
})()
