// nuxt-gitpress is called PlainPress now. A blog that still imports the old
// name gets everything from the new package.
import { copyFileSync, existsSync, realpathSync, rmSync, symlinkSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { bundledThemes } from 'plainpress'

export * from 'plainpress'

// The stylesheet of a blog's own theme names a folder of the software:
// `@source "../../../../node_modules/nuxt-gitpress/layers"`. Without it the
// blog would be built without most of its look. A package cannot bring links
// along, so they are made here, where every build passes first.
const here = dirname(fileURLToPath(import.meta.url))
const software = dirname(bundledThemes)
for (const name of ['docs', 'layers', 'scripts', 'template', 'themes']) {
  const link = join(here, name)
  const target = join(software, name)
  try {
    if (existsSync(link) && realpathSync(link) === realpathSync(target)) continue
    // Only ever a link of this loop, to a place that is gone.
    rmSync(link, { force: true })
    symlinkSync(process.platform === 'win32' ? target : relative(here, target), link, 'junction')
  }
  catch (error) {
    // Two builds at once: the other one was faster.
    if (!existsSync(link)) console.warn(`[plainpress] node_modules/nuxt-gitpress/${name} could not be linked: ${error.message}`)
  }
}

// A page with the release notes imports them from the package. Links to single
// files need special rights on Windows.
try {
  copyFileSync(join(software, 'CHANGELOG.md'), join(here, 'CHANGELOG.md'))
}
catch (error) {
  if (!existsSync(join(here, 'CHANGELOG.md'))) console.warn(`[plainpress] node_modules/nuxt-gitpress/CHANGELOG.md could not be written: ${error.message}`)
}
