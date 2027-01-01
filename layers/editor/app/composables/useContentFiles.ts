import type { GithubFileChange } from '../utils/githubClient'

/** A file of the content folder together with what saving needs to know about it. */
export interface StoredFile {
  // File name without extension: `2026-08-19-my-post`
  stem: string
  // Version of the file the editor's state is based on. Empty without a repository.
  raw: string
  // Checksum of this version at GitHub: saving replaces only exactly that one.
  sha: string
}

/** A file of the content folder as a list names it: without its content. */
export type FileName = Pick<StoredFile, 'stem' | 'sha'>

/** One version of a file: the state one commit left it in. */
export interface FileVersion extends FileName {
  // The commit
  id: string
  date: string
  message: string
}

/** Where the list of versions goes on: under which name, seen from which commit, after which entry. */
export interface VersionCursor {
  stem: string
  from?: string
  after?: string
}

const VERSIONS_PER_PAGE = 20
// A rename made in the editor moves a file in every language, no more. A
// commit over many files is an import, and asking what it contains is slow.
const RENAME_MAX_FILES = 80

/** What `write` needs besides the content: the commit messages and the texts of its own errors. */
export interface FileWriteTexts {
  // Commit message for a new file
  created: string
  // Commit message for a changed file
  changed: string
  // Error: a file with the new name already exists
  exists: string
}

/**
 * What every store of the editor shares: where the content lives in the
 * repository, whether it can be written at all, and how an error of GitHub
 * becomes a message for the person at the screen.
 */
export function useContentRepo() {
  const { config, configured, target, client, signOut } = useEditorSession()
  const { t } = useNuxtApp().$i18n

  const contentDir = config.contentPath.replace(/\/+$/, '')

  /**
   * Runs a call to GitHub and translates its errors. Reading goes through it
   * as well as writing: a sign-in that ran out shows first when a list loads.
   */
  async function guard<T>(run: () => Promise<T>): Promise<T> {
    try {
      return await run()
    } catch (error) {
      if (!(error instanceof GithubError)) throw error
      if (error.status === 401) {
        signOut()
        throw new Error(t('editor.errors.sessionExpired'))
      }
      if (error.status === 409 || error.status === 422) {
        throw new ConflictError(t('editor.errors.conflict'))
      }
      if (error.status === 403 || error.status === 404) {
        throw new Error(t('editor.errors.forbidden'))
      }
      throw new Error(error.status ? t('editor.errors.github', { status: error.status, message: error.message }) : error.message)
    }
  }

  return { contentDir, canSave: configured, target, client, guard }
}

/**
 * The Markdown files of one folder below the content folder (posts, pages,
 * sidebar): list, load, write, remove. Every writing call is one commit,
 * a rename included.
 *
 * In a blog with several languages it is the folder of one language: the
 * one the screen works on, or the one named.
 */
export function useContentFiles(dir: string, language?: string) {
  const { contentDir, canSave, target, client, guard } = useContentRepo()
  const editing = useEditingLanguage()
  const { t } = useNuxtApp().$i18n

  const root = `${contentDir}/${editing.dirOf(dir, language ?? editing.code)}`
  const filePath = (stem: string) => `${root}/${stem}.md`

  async function list(): Promise<StoredFile[]> {
    const files = await guard(() => client().listFiles(target.value, root))
    return files
      .filter(file => file.name.endsWith('.md'))
      .map(file => ({ stem: file.name.slice(0, -3), raw: file.text, sha: file.sha }))
  }

  /** The files of the folder without their content: one request, however many there are. */
  async function names(): Promise<FileName[]> {
    const files = await guard(() => client().listNames(target.value, root))
    return files
      .filter(file => file.name.endsWith('.md'))
      .map(file => ({ stem: file.name.slice(0, -3), sha: file.sha }))
  }

  /** The content of the files named, as `names` gives them. */
  async function read(entries: FileName[]): Promise<StoredFile[]> {
    const files = await guard(() => client().readFiles(target.value, entries.map(entry => ({ name: `${entry.stem}.md`, sha: entry.sha }))))
    return files.map(file => ({ stem: file.name.slice(0, -3), raw: file.text, sha: file.sha }))
  }

  /** `null` if the file does not exist. */
  async function load(stem: string): Promise<StoredFile | null> {
    const file = await guard(() => client().getFile(target.value, filePath(stem)))
    return file ? { stem, raw: file.text, sha: file.sha } : null
  }

  /**
   * The versions of a file, the newest first, some at a time. `next` says
   * where the list goes on; it follows the file through a rename.
   */
  async function versions(cursor: VersionCursor): Promise<{ versions: FileVersion[], next?: VersionCursor }> {
    return await guard(async () => {
      const api = client()
      const path = filePath(cursor.stem)
      const page = await api.listFileCommits(target.value, path, cursor.from ?? target.value.branch, VERSIONS_PER_PAGE, cursor.after)
      // Where the file was missing for a while, what lies before is another
      // stretch of its history, or another file of that name.
      const gap = page.commits.findIndex(commit => !commit.sha)
      const commits = gap < 0 ? page.commits : page.commits.slice(0, gap)
      const found = commits.map(commit => ({ id: commit.oid, date: commit.date, message: commit.message, stem: cursor.stem, sha: commit.sha ?? '' }))
      if (gap < 0 && page.after) return { versions: found, next: { ...cursor, after: page.after } }

      const first = commits.at(-1)
      if (!first || (first.files ?? Infinity) > RENAME_MAX_FILES) return { versions: found }
      const origin = await api.getCommitFiles(target.value, first.oid)
      const before = previousPath(origin.files, path)
      if (!before || !origin.parent) return { versions: found }
      return { versions: found, next: { stem: before.slice(root.length + 1, -3), from: origin.parent } }
    })
  }

  /**
   * The file that is no longer there, under the name somebody gave it; `null`
   * if it was deleted, `undefined` if the history does not say which.
   */
  async function follow(stem: string): Promise<StoredFile | null | undefined> {
    let name = stem
    // It may have been renamed more than once.
    for (let times = 0; times < 5; times++) {
      const next = await guard(async () => {
        const api = client()
        const last = (await api.listFileCommits(target.value, filePath(name), target.value.branch, 1)).commits[0]
        if (!last || last.sha || (last.files ?? Infinity) > RENAME_MAX_FILES) return undefined
        return nextPath((await api.getCommitFiles(target.value, last.oid)).files, filePath(name))
      })
      if (typeof next !== 'string') return next
      name = next.slice(root.length + 1, -3)
      const file = await load(name)
      if (file) return file
    }
    return undefined
  }

  /**
   * What a rename changes in this folder: the file under its new name, and
   * the old one gone. For a commit that moves the same file in several
   * languages at once. Throws `exists` if the new name is taken.
   */
  async function moves(stored: StoredFile, stem: string, raw: string, exists: string): Promise<GithubFileChange[]> {
    if (await guard(() => client().getFile(target.value, filePath(stem)))) throw new Error(exists)
    return [
      { path: filePath(stem), text: raw },
      { path: filePath(stored.stem), text: '', remove: true, expectedSha: stored.sha }
    ]
  }

  /** One file as one commit. A file that is gone by now is a conflict, not a missing right. */
  async function put(stem: string, raw: string, message: string, sha?: string): Promise<string> {
    const api = client()
    try {
      return await api.putFile(target.value, filePath(stem), raw, message, sha)
    } catch (error) {
      if (sha && error instanceof GithubError && error.status === 404 && !await api.getFile(target.value, filePath(stem))) throw new ConflictError(t('editor.errors.conflict'))
      throw error
    }
  }

  /**
   * Writes `raw` under `stem` as a commit. `stored` is the loaded version,
   * `null` for a new file. If the name changed, the same commit creates the
   * new file and removes the old one, so that neither a failure in between
   * nor a build in between ever sees the file twice. `alongside` is what
   * else belongs to that rename: the same file in the other languages.
   */
  async function write(stem: string, raw: string, stored: StoredFile | null, texts: FileWriteTexts, alongside: GithubFileChange[] = []): Promise<StoredFile> {
    const api = client()
    const moved = stored !== null && stored.stem !== stem

    return await guard(async () => {
      if ((!stored || moved) && await api.getFile(target.value, filePath(stem))) {
        // Somebody else may have given this very file the same new name.
        if (stored && (await api.getFile(target.value, filePath(stored.stem)))?.sha !== stored.sha) throw new ConflictError(t('editor.errors.conflict'))
        throw new Error(texts.exists)
      }

      if (stored && moved) {
        const shas = await api.commitFiles(target.value, [
          { path: filePath(stem), text: raw },
          { path: filePath(stored.stem), text: '', remove: true, expectedSha: stored.sha },
          ...alongside
        ], texts.changed)
        return { stem, raw, sha: shas.get(filePath(stem)) ?? '' }
      }

      const sha = await put(stem, raw, stored ? texts.changed : texts.created, stored?.sha)

      return { stem, raw, sha }
    })
  }

  /** Replaces the loaded version of a file under its name, as one commit. */
  async function update(stored: StoredFile, raw: string, message: string): Promise<StoredFile> {
    const sha = await guard(() => put(stored.stem, raw, message, stored.sha))
    return { stem: stored.stem, raw, sha }
  }

  async function remove(stored: StoredFile, message: string): Promise<void> {
    await guard(() => client().deleteFile(target.value, filePath(stored.stem), message, stored.sha))
  }

  return { canSave, filePath, list, names, read, load, follow, versions, moves, write, update, remove, guard }
}
