/** What an AI gets to read of a theme of the directory: its stylesheet, shortened. */
export default defineEventHandler(async (event): Promise<ThemeSource> => {
  await requireEditor(event)
  const slug = String(getQuery(event).slug ?? '')
  if (!THEME_SLUG.test(slug)) throw createError({ statusCode: 400, statusMessage: 'Unknown theme' })
  const theme = wordpressTheme(await askDirectory('theme_information', { slug, 'fields][sections': '0' }))
  if (!theme) throw createError({ statusCode: 404, statusMessage: 'Unknown theme' })

  const text = async (address: string) => await textOf(await askOutside(address))
  const folder = `https://themes.svn.wordpress.org/${slug}/${theme.version}`
  const [css, settings] = await Promise.all([text(`${folder}/style.css`), text(`${folder}/theme.json`)])
  const source = { version: theme.version, stylesheet: shortStylesheet(css), settings: shortSettings(settings) }

  // Some themes keep in `style.css` only their name, and their rules elsewhere:
  // then what the page of their preview loads. Without it there is still the name.
  if (source.stylesheet.length + source.settings.length < 4000) {
    try {
      const files = stylesheetsOfPage(await text(`https://wp-themes.com/${slug}/`), slug)
      const more = shortStylesheet((await Promise.all(files.map(text))).join('\n'))
      if (more.length > source.stylesheet.length) source.stylesheet = more
    } catch {
      // The preview does not answer.
    }
  }
  return source
})
