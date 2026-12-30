// What others changed and the host has not built, because only a commit of the
// owner makes it build (`publishRights.ts`).

export interface BranchCommit {
  sha: string
  message: string
  // Account of the author, where GitHub knows it
  login?: string
  name: string
}

export interface ChangedFile {
  filename: string
  status: string
  patch?: string
}

export interface WaitingChange {
  sha: string
  message: string
  name: string
}

/** The commits since the last one of the owner, the newest first, and the one they stand on. */
export function commitsOfOthers(commits: readonly BranchCommit[], owner: string): { waiting: WaitingChange[], since?: string } {
  const at = commits.findIndex(commit => commit.login?.toLowerCase() === owner.toLowerCase())
  const others = at < 0 ? commits : commits.slice(0, at)
  return {
    waiting: others.map(({ sha, message, name, login }) => ({ sha, message: message.split('\n')[0]!, name: login || name })),
    since: (at < 0 ? commits.at(-1) : commits[at])?.sha
  }
}

const TEXT = /\/(?:posts|pages)\/[^/]+\.md$/

/**
 * What a changed file means for the site: nothing (a new upload), something,
 * or it depends on whether the text is a draft.
 */
export function changeShows({ filename, status, patch }: ChangedFile, publicPath: string): 'no' | 'yes' | 'unless-draft' {
  if (status === 'added' && filename.startsWith(`${publicPath}/uploads/`)) return 'no'
  if (!TEXT.test(filename)) return 'yes'
  if (status === 'removed') return /^-draft:\s*true\s*$/m.test(patch ?? '') ? 'no' : 'yes'
  // Too large for GitHub to say what changed. A file that only moved has nothing to say.
  if (status !== 'added' && status !== 'renamed' && patch === undefined) return 'yes'
  // Taken back to a draft: it leaves the site.
  return status !== 'added' && /^\+draft:\s*true\s*$/m.test(patch ?? '') ? 'yes' : 'unless-draft'
}
