const LIMIT = 4 * 1024 * 1024

/** The picture of a theme of the directory: small for the list, `full` to hand it to an AI. */
export default defineEventHandler(async (event) => {
  await requireEditor(event)
  const { slug, version, file, full } = getQuery(event)
  if (!THEME_SLUG.test(String(slug)) || !THEME_VERSION.test(String(version)) || !THEME_PICTURE.test(String(file))) {
    throw createError({ statusCode: 400, statusMessage: 'Unknown picture' })
  }
  // The image service of WordPress: the directory itself has one large size only.
  const response = await askOutside(`https://i0.wp.com/themes.svn.wordpress.org/${slug}/${version}/${file}?w=${full === undefined ? 480 : 1200}&strip=all`)
  const type = response?.headers.get('content-type')?.split(';')[0] ?? ''
  if (!response || !/^image\/(?:png|jpeg|webp|gif|avif)$/.test(type) || Number(response.headers.get('content-length')) > LIMIT) {
    throw createError({ statusCode: 404, statusMessage: 'Unknown picture' })
  }
  const bytes = Buffer.from(await response.arrayBuffer())
  if (bytes.length > LIMIT) throw createError({ statusCode: 404, statusMessage: 'Unknown picture' })
  setResponseHeaders(event, { 'Content-Type': type, 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'private, max-age=86400' })
  return bytes
})
