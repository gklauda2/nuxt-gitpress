// What came out of a theme, in words: position, size, font and colour of the
// parts one sees first. An AI that is shown a picture overlooks what a number
// tells it, and one that cannot take pictures has at least this.

function visible(element: Element): boolean {
  const { width, height } = element.getBoundingClientRect()
  return width > 1 && height > 1 && getComputedStyle(element).visibility !== 'hidden'
}

function firstVisible(selector: string, test: (element: Element) => boolean = () => true): Element | undefined {
  return [...document.querySelectorAll(selector)].find(element => visible(element) && test(element))
}

function describe(name: string, element: Element | undefined, withText = true): string {
  if (!element) return `- ${name}: not to be seen`
  const { x, y, width, height } = element.getBoundingClientRect()
  const { fontSize, lineHeight, fontWeight, fontFamily, color, textTransform } = getComputedStyle(element)
  const place = `x ${Math.round(x)}, y ${Math.round(y + window.scrollY)}, ${Math.round(width)} × ${Math.round(height)} px`
  if (!withText) return `- ${name}: ${place}`
  const transform = textTransform === 'none' ? '' : `, ${textTransform}`
  return `- ${name}: ${place}; ${fontSize} on ${lineHeight}, weight ${fontWeight}, ${fontFamily.split(',')[0]}, ${color}${transform}`
}

/** The page in the window, for the message to the AI. */
export function measurePage(title: string, tagline: string | undefined): string {
  const root = document.documentElement
  const text = (wanted: string) => (element: Element) => !element.children.length && element.textContent?.trim() === wanted
  const overflow = root.scrollWidth - window.innerWidth
  return [
    `Window ${window.innerWidth} px wide${overflow > 1 ? `; the page is ${overflow} px too wide and scrolls sideways, which is an error` : ''}.`,
    describe('name of the site', firstVisible('header *', text(title)) ?? firstVisible('header a', element => element.textContent?.trim() === title)),
    ...(tagline ? [describe('tagline', firstVisible('header *', text(tagline)))] : []),
    describe('menu, first entry', firstVisible('header nav a')),
    describe('button of the menu', firstVisible('header button')),
    describe('title of the post', firstVisible('main h1, main h2')),
    describe('date', firstVisible('main article time, main [data-slot="date"]')),
    describe('picture', firstVisible('main article img'), false),
    describe('text', firstVisible('main .prose-body p')),
    describe('sidebar', firstVisible('aside'), false),
    describe('heading in the sidebar', firstVisible('aside [data-slot="title"], aside h2')),
    describe('footer', firstVisible('footer'))
  ].join('\n')
}
