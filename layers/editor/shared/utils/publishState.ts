// Where the blog stands on its way to the readers after something was saved.
// The host reports it to GitHub as the status of the commit: once when it
// begins, once when it is through. A blog of two projects gets two of them.

export type PublishState
  // Nothing reported yet
  = | 'waiting'
    | 'building'
    | 'ready'
    // Nothing on the public site changed, for example a draft was saved
    | 'skipped'
    | 'failed'

export interface CommitStatus {
  state: string
  description?: string | null
  target_url?: string | null
}

const SKIPPED = /\b(?:ignored|skipped|cancell?ed)\b/i

export function publishState(statuses: CommitStatus[]): PublishState {
  if (!statuses.length) return 'waiting'
  if (statuses.some(status => status.state === 'pending')) return 'building'
  const built = statuses.filter(status => !SKIPPED.test(status.description ?? ''))
  if (!built.length) return 'skipped'
  return built.every(status => status.state === 'success') ? 'ready' : 'failed'
}

/** Where the host shows the build, with its log. */
export function buildAddress(statuses: CommitStatus[]): string | undefined {
  const wanted = statuses.find(status => status.state !== 'success' && status.target_url) ?? statuses.find(status => status.target_url)
  return /^https:\/\//.test(wanted?.target_url ?? '') ? wanted?.target_url ?? undefined : undefined
}
