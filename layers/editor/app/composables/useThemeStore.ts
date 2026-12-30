import { addressPart } from '../../../../languages.mjs'
import type { Theme } from '../../../../theme-format.mjs'
import { serializeTheme, THEME_FILE } from '../../../../theme-format.mjs'
import { THEME_NAME, THEME_PREVIEW, themeTitle } from '../../../../theme-choice.mjs'
import type { GithubFileChange } from '../utils/githubClient'

/** The themes in the repository of the blog: which there are, and a new one. */
export function useThemeStore() {
  const { contentDir, canSave, target, client, guard } = useContentRepo()
  const blogText = useBlogText()
  // As the build of the administration found them (modules/themes.ts).
  const { themes, themesFolder } = useRuntimeConfig().public
  const built = themes as ThemeChoice[]

  const site = contentDir.split('/').slice(0, -1).join('/')
  // As a path of the repository: the folder may lie beside the site.
  const parts: string[] = []
  for (const part of `${site}/${themesFolder}`.split('/')) {
    if (part === '..') parts.pop()
    else if (part && part !== '.') parts.push(part)
  }
  const folder = parts.join('/')

  /**
   * The themes saved since the administration was built, which it does not know
   * yet. Read together with the settings, so that the choice is complete when
   * it appears.
   */
  async function newThemes(): Promise<ThemeChoice[]> {
    if (!canSave.value) return []
    return await guard(async () => {
      const files = (await client().listTree(target.value, folder)).map(({ path, sha }) => {
        const [name = '', file = '', ...deeper] = path.slice(folder.length + 1).split('/')
        return { name, file: deeper.length ? '' : file, sha }
      })
      const unknown = files.filter(({ name, file }) => file === THEME_FILE && THEME_NAME.test(name) && !built.some(theme => theme.name === name))
      if (!unknown.length) return []
      const texts = await client().readFiles(target.value, unknown.map(({ name, sha }) => ({ name, sha })))
      return await Promise.all(texts.map(async ({ name, text }) => {
        const picture = files.find(entry => entry.name === name && THEME_PREVIEW.test(entry.file))
        const preview = picture
          ? await client().getBlob(target.value, picture.sha, mediaType(picture.file)).then(blob => URL.createObjectURL(blob), () => '')
          : ''
        return { name, label: themeTitle(text, name), preview }
      }))
    })
  }

  /** The name of the folder a title leads to; empty if none of its signs can stand there. */
  const nameOf = (title: string) => {
    const name = addressPart(title).slice(0, 60).replace(/-+$/, '')
    return THEME_NAME.test(name) ? name : ''
  }
  const isTaken = (name: string) => built.some(theme => theme.name === name)

  /** Writes a theme, and on request the settings that choose it, as one commit. Throws `taken` if the name exists. */
  async function saveTheme(theme: Theme, name: string, picture: Blob | undefined, use: boolean, taken: string): Promise<void> {
    const changes: GithubFileChange[] = [{ path: `${folder}/${name}/${THEME_FILE}`, text: serializeTheme(theme) }]
    if (picture) changes.push({ path: `${folder}/${name}/screenshot.${picture.type === 'image/webp' ? 'webp' : 'png'}`, text: await blobToBase64(picture), encoding: 'base64' })
    await guard(async () => {
      const files = await client().listTree(target.value, `${folder}/${name}`)
      if (files.length) throw new Error(taken)
      if (use) {
        const path = `${contentDir}/${SETTINGS_FILE}`
        const file = await client().getFile(target.value, path)
        const text = serializeSettings({ ...settingsDraftFromYaml(file?.text ?? ''), theme: name }, file?.text ?? '')
        changes.push({ path, text, expectedSha: file?.sha })
      }
      await client().commitFiles(target.value, changes, blogText('editor.commit.themeCreated', { title: theme.title }))
    })
  }

  return { canSave, newThemes, nameOf, isTaken, saveTheme }
}
