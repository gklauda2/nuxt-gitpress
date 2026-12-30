// A picture of the page this runs in, drawn by the browser itself: the page
// goes into an SVG as a copy that carries its styles, fonts and images with it,
// and the SVG onto a canvas. A blog has no server that could take a photo.

async function asData(address: string): Promise<string> {
  const response = await fetch(address)
  if (!response.ok) throw new Error(String(response.status))
  const blob = await response.blob()
  return await new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(blob)
  })
}

const ROOT_CLASS = 'drawn-root'

function stylesOfPage(): string {
  const rules: string[] = []
  for (const sheet of document.styleSheets) {
    if (sheet.disabled || sheet.media.mediaText === SILENCED) continue
    try {
      for (const rule of sheet.cssRules) rules.push(rule.cssText)
    } catch {
      // A stylesheet of another origin cannot be read; the blog has none.
    }
  }
  // Inside of the SVG the page is not the root any more.
  return rules.join('\n').replaceAll(':root', `.${ROOT_CLASS}`)
}

/** The top of the page as it is now, in the shape of the pictures of all themes, `width` pixels wide. */
export async function drawPage(width: number, type: string): Promise<Blob> {
  const { innerWidth } = window
  const innerHeight = Math.round(innerWidth * (innerWidth < 600 ? 2 : 3 / 4))
  const copy = document.documentElement.cloneNode(true) as HTMLElement
  copy.classList.add(ROOT_CLASS)
  const originals = [...document.documentElement.querySelectorAll('img')]
  await Promise.all([...copy.querySelectorAll('img')].map(async (image, index) => {
    const original = originals[index]
    const box = original?.getBoundingClientRect()
    image.removeAttribute('srcset')
    image.removeAttribute('sizes')
    image.removeAttribute('loading')
    try {
      // Only those in sight: a list can hold many large ones.
      if (!original || !box || box.top > innerHeight || box.bottom < 0) throw new Error('Out of sight')
      image.src = await asData(original.currentSrc || original.src)
    } catch {
      image.removeAttribute('src')
      if (box?.height) image.style.height = `${box.height}px`
    }
  }))
  copy.querySelectorAll('script, link, iframe, noscript, style').forEach(element => element.remove())
  for (const element of copy.querySelectorAll<HTMLElement>('[style*="url("]')) {
    const address = /url\(["']?([^"')]+)/.exec(element.style.backgroundImage)?.[1]
    if (address && !address.startsWith('data:')) element.style.backgroundImage = await asData(address).then(data => `url("${data}")`, () => 'none')
  }

  let styles = stylesOfPage()
  const files = new Set([...styles.matchAll(/url\("?([^")]+)"?\)/g)].map(match => match[1]!).filter(address => !/^(?:data:|#)/.test(address)))
  await Promise.all([...files].map(async (address) => {
    const data = await asData(new URL(address, document.baseURI).href).catch(() => 'data:,')
    styles = styles.replaceAll(address, () => data)
  }))
  const style = document.createElement('style')
  style.textContent = styles
  copy.querySelector('head')?.append(style)

  const page = new XMLSerializer().serializeToString(copy)
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${innerWidth}" height="${innerHeight}"><foreignObject width="100%" height="100%">${page}</foreignObject></svg>`
  const picture = new Image()
  await new Promise((resolve, reject) => {
    picture.onload = resolve
    picture.onerror = () => reject(new Error('The page could not be drawn'))
    picture.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
  })
  // Fonts and images inside of the SVG are decoded a moment after it has loaded.
  await new Promise(resolve => setTimeout(resolve, 300))

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = Math.round(width * innerHeight / innerWidth)
  const context = canvas.getContext('2d')
  if (!context) throw new Error('No canvas')
  context.fillStyle = '#fff'
  context.fillRect(0, 0, canvas.width, canvas.height)
  context.drawImage(picture, 0, 0, canvas.width, canvas.height)
  return await new Promise((resolve, reject) => {
    canvas.toBlob(blob => (blob ? resolve(blob) : reject(new Error('No picture'))), type, 0.82)
  })
}
