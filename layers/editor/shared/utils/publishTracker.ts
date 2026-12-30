import type { PublishState } from './publishState'

// Follows the commits of the administration until the host is through with
// them, and decides what is said about it. Every function returns a new
// state; what it looks like is up to `PublishStatus.vue`.

export interface FollowedCommit {
  sha: string
  since: number
  state: 'waiting' | 'building'
  // Where the host shows the build
  address?: string
  // Its dialog was opened: it is shown even before the host begins
  wanted?: boolean
  // The small display was closed: only a failure is still reported
  dismissed?: boolean
}

export interface PublishOutcome {
  state: 'ready' | 'failed' | 'silent' | 'forbidden'
  address?: string
  /** Why it failed, in the words of the host. */
  reason?: string
  // Whoever was to see it has seen it; the dialog may still show it while closing
  closed?: boolean
}

export interface PublishTracker {
  commits: FollowedCommit[]
  outcome?: PublishOutcome
  // A new version of the software is on its way: this page has to be reloaded for it
  software?: boolean
}

// Hosts begin within seconds. Without a word after this time there is none
// that reports, and no reason to ask on.
export const SILENT_MS = 90 * 1000
export const GIVE_UP_MS = 20 * 60 * 1000

const openFailure = (outcome?: PublishOutcome) => outcome?.state === 'failed' && !outcome.closed

// Both ask for something: to look into the log, to load the page anew.
const staysInSight = ({ outcome, software }: PublishTracker) => openFailure(outcome) || !!(software && outcome?.state === 'ready' && !outcome.closed)

/** A commit was written. What still has to be done stays in sight until a newer build is through. */
export function followCommit(tracker: PublishTracker, sha: string, now: number): PublishTracker {
  if (!sha || tracker.commits.some(commit => commit.sha === sha)) return tracker
  return {
    ...tracker,
    commits: [...tracker.commits, { sha, since: now, state: 'waiting' }],
    outcome: staysInSight(tracker) ? tracker.outcome : undefined
  }
}

/** The dialog is opened for the newest commit. */
export function wantDialog(tracker: PublishTracker, kind: 'look' | 'software'): PublishTracker {
  const last = tracker.commits.length - 1
  return {
    ...tracker,
    commits: tracker.commits.map((commit, at) => at === last ? { ...commit, wanted: true, dismissed: false } : commit),
    software: tracker.software || kind === 'software'
  }
}

/** The commit whose build is shown: the newest that is being built, or the one the dialog was opened for. */
export function runningCommit(tracker: PublishTracker): FollowedCommit | undefined {
  return tracker.commits.findLast(commit => commit.state === 'building') ?? tracker.commits.findLast(commit => commit.wanted)
}

/** What the small display at the edge shows, if anything. */
export function asideState(tracker: PublishTracker): 'building' | 'ready' | 'failed' | undefined {
  const running = runningCommit(tracker)
  if (running && !running.dismissed) return 'building'
  const { outcome } = tracker
  if (!outcome || outcome.closed || (running && outcome.state !== 'failed')) return undefined
  return outcome.state === 'ready' || outcome.state === 'failed' ? outcome.state : undefined
}

/** The outcome that is shown: a running build has the word, unless its display was closed. */
export function shownOutcome(tracker: PublishTracker): PublishOutcome | undefined {
  const running = runningCommit(tracker)
  if (!running) return tracker.outcome
  return running.dismissed && tracker.outcome?.state === 'failed' ? tracker.outcome : undefined
}

/** The page was loaded anew: a version that was ready is the one that runs now. */
export function afterReload({ commits, outcome, software }: PublishTracker): PublishTracker {
  if (outcome?.state === 'ready') return { commits }
  const failure = openFailure(outcome) ? outcome : undefined
  return { commits, outcome: failure, software: commits.length || failure ? software : undefined }
}

/** The small display was closed by its X: for the build it shows, not for later ones. */
export function dismissAside(tracker: PublishTracker): PublishTracker {
  if (asideState(tracker) !== 'building') return closeOutcome(tracker)
  const at = tracker.commits.indexOf(runningCommit(tracker)!)
  return { ...tracker, commits: tracker.commits.map((commit, index) => index <= at ? { ...commit, dismissed: true } : commit) }
}

/** The outcome was seen: in the dialog, or long enough at the edge. */
export function closeOutcome(tracker: PublishTracker): PublishTracker {
  return tracker.outcome ? { ...tracker, outcome: { ...tracker.outcome, closed: true } } : tracker
}

/** Nobody can tell any more. Only a dialog that is open says so. */
export function endWithoutWord(tracker: PublishTracker, state: 'silent' | 'forbidden', dialogOpen: boolean): PublishTracker {
  return { ...tracker, commits: [], outcome: dialogOpen ? { state } : tracker.outcome }
}

/** What the host reported about a commit. */
export function reportCommit(tracker: PublishTracker, sha: string, report: { state: PublishState, address?: string, reason?: string }, now: number, dialogOpen: boolean): PublishTracker {
  const at = tracker.commits.findIndex(commit => commit.sha === sha)
  const commit = tracker.commits[at]
  if (!commit) return tracker
  const without = tracker.commits.filter(other => other.sha !== sha)
  const leave = () => without.length || tracker.outcome ? { ...tracker, commits: without } : endWithoutWord(tracker, 'silent', dialogOpen)

  if (report.state === 'waiting' || report.state === 'building') {
    const patience = report.state === 'waiting' && commit.state === 'waiting' ? SILENT_MS : GIVE_UP_MS
    if (now - commit.since > patience) return leave()
    if (report.state === 'waiting') return tracker
    return { ...tracker, commits: tracker.commits.map(other => other.sha === sha ? { ...other, state: 'building', address: report.address } : other) }
  }
  if (report.state === 'skipped') return leave()

  // This build contains everything the older ones would have brought. Newer
  // ones go on: whether they are drafts, which build nothing, shows later.
  const outcome: PublishOutcome = { state: report.state, address: report.address, ...(report.state === 'failed' && report.reason ? { reason: report.reason } : {}) }
  if (report.state === 'ready' && commit.dismissed && !dialogOpen) outcome.closed = true
  return { ...tracker, commits: tracker.commits.slice(at + 1), outcome }
}
