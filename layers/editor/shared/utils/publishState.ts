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
  context?: string
  created_at?: string
}

const SKIPPED = /\b(?:ignored|skipped|cancell?ed)\b/i

export function publishState(statuses: CommitStatus[]): PublishState {
  if (!statuses.length) return 'waiting'
  if (statuses.some(status => status.state === 'pending')) return 'building'
  const built = statuses.filter(status => !SKIPPED.test(status.description ?? ''))
  if (!built.length) return 'skipped'
  return built.every(status => status.state === 'success') ? 'ready' : 'failed'
}

/**
 * How long a finished build took, in seconds, from everything the host
 * reported about its commit. Of a commit that was built more than once the
 * last build counts, of two projects the slower one.
 */
export function buildSeconds(statuses: CommitStatus[]): number | undefined {
  const at = (status: CommitStatus) => Date.parse(status.created_at ?? '')
  const taken: number[] = []
  for (const context of new Set(statuses.map(status => status.context))) {
    const reported = statuses.filter(status => status.context === context && !Number.isNaN(at(status))).sort((a, b) => at(b) - at(a))
    const end = reported.findIndex(status => status.state === 'success' && !SKIPPED.test(status.description ?? ''))
    if (end < 0) continue
    // The host says "pending" once or several times before it is through.
    let begin: CommitStatus | undefined
    for (const status of reported.slice(end + 1)) {
      if (status.state !== 'pending') break
      begin = status
    }
    if (begin) taken.push(Math.round((at(reported[end]!) - at(begin)) / 1000))
  }
  return taken.length ? Math.max(...taken) : undefined
}

/** Seconds as on a clock: `2:55`. */
export function clockTime(seconds: number): string {
  const whole = Math.max(0, Math.floor(seconds))
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`
}

/** What the host says about a build that failed, for example that the author of the change has no access. */
export function failureReason(statuses: CommitStatus[]): string | undefined {
  return statuses.find(status => (status.state === 'failure' || status.state === 'error') && !SKIPPED.test(status.description ?? ''))?.description?.trim() || undefined
}

/** Where the host shows the build, with its log. */
export function buildAddress(statuses: CommitStatus[]): string | undefined {
  const wanted = statuses.find(status => status.state !== 'success' && status.target_url) ?? statuses.find(status => status.target_url)
  return /^https:\/\//.test(wanted?.target_url ?? '') ? wanted?.target_url ?? undefined : undefined
}
