// Who is editing a post or a page right now.
//
// The server keeps this in its memory only, and every open editor reports to
// it again and again. So nothing has to be cleaned up: a claim nobody renews
// lapses. After a restart, or on a second instance of the server, the claims
// come back with the next reports, and the older one of two wins.
//
// This is a courtesy, not a guard: what keeps a save from overwriting another
// one is the checksum of the file.

/** How often an open editor reports. */
export const REPORT_MS = 30_000
/** Without a report for this long a claim is gone. A browser slows the timers of a hidden window down to one a minute. */
export const LAPSE_MS = 90_000
// More than a blog ever needs; a limit, because anyone signed in can add to it.
const MOST_CLAIMS = 1000

export interface Claim {
  // One open editor: the same account can have several.
  window: string
  login: string
  // Its rank. The claim with the smaller number is the older one.
  since: number
  seen: number
}

export type Claims = Map<string, Claim>

export interface EditingReport {
  file: string
  window: string
  // `claim`: I am editing this. `take`: also if somebody else is. `look`: who
  // is? `release`: I am done.
  action: 'claim' | 'take' | 'look' | 'release'
  // What the server answered to the last successful claim.
  since?: number
  seen?: number
  // With `take`: the rank of the claim that is taken over, as far as it was told.
  over?: number
}

export interface EditingAnswer {
  mine: boolean
  since?: number
  seen?: number
  // Who else is editing; `self` is the same account in another window.
  holder?: { login: string, self: boolean, since: number }
}

/** Reads a report as it came in; nothing if it is none. */
export function readReport(body: unknown): EditingReport | undefined {
  const { file, window, action, since, seen, over } = (body ?? {}) as Record<string, unknown>
  const short = (value: unknown, most: number): value is string => typeof value === 'string' && value.length > 0 && value.length <= most
  if (!short(file, 500) || !short(window, 64)) return undefined
  if (action !== 'claim' && action !== 'take' && action !== 'look' && action !== 'release') return undefined
  return { file, window, action, ...(Number.isFinite(since) ? { since: since as number } : {}), ...(Number.isFinite(seen) ? { seen: seen as number } : {}), ...(Number.isFinite(over) ? { over: over as number } : {}) }
}

/** Takes a report into account and says who is editing now. */
export function reportEditing(claims: Claims, report: EditingReport, login: string, now: number): EditingAnswer {
  for (const [file, claim] of claims) if (now - claim.seen > LAPSE_MS) claims.delete(file)

  const { file, window, action } = report
  const current = claims.get(file)
  const own = current?.window === window
  const answer = (): EditingAnswer => {
    const claim = claims.get(file)
    if (!claim) return { mine: false }
    if (claim.window === window) return { mine: true, since: claim.since, seen: claim.seen }
    return { mine: false, holder: { login: claim.login, self: claim.login === login, since: claim.since } }
  }

  if (action === 'release') {
    if (own) claims.delete(file)
    return { mine: false }
  }
  if (action === 'look') return answer()

  // The rank of a claim made earlier, here or before a restart. One that was
  // not renewed in time has lapsed: a computer that wakes up after the lunch
  // break does not throw out who came in the meantime.
  const renewed = report.since !== undefined && report.seen !== undefined && report.since <= now && now - report.seen <= LAPSE_MS
  let since = own ? current.since : renewed ? report.since! : now
  // The server may have forgotten the other claim; it comes back with the next report.
  if (action === 'take' && report.over !== undefined) since = Math.min(since, report.over - 1)
  if (current && !own) {
    // Whoever takes over gets the rank as well. Otherwise the next report of
    // the one before would be the older claim, and take it back.
    if (action === 'take') since = Math.min(since, current.since - 1)
    else if (since > current.since || (since === current.since && window > current.window)) return answer()
  }
  if (!current && claims.size >= MOST_CLAIMS) return { mine: true, since, seen: now }
  claims.set(file, { window, login, since, seen: now })
  return answer()
}
