// The release notes (`CHANGELOG.md`) come from the commits: the title of each
// is a sentence that says what changes for whoever uses the software.
//
// A commit nobody outside notices carries the line `Changelog: none` in its
// message; `Changelog: Another sentence` replaces the title.

/** The entry a commit message leaves in the release notes; nothing for a commit that is to stay out. */
export function changelogEntry(message) {
  const title = message.split('\n', 1)[0].trim()
  const own = /^Changelog:[ \t]*(.+)$/m.exec(message)?.[1]?.trim()
  if (own?.toLowerCase() === 'none') return undefined
  // The commit that raises the version, and merges.
  if (!own && /^(?:Version \d|Merge )/.test(title)) return undefined
  return own ?? title
}

/** The section of one version. */
export function changelogSection(version, date, messages) {
  const entries = [...new Set(messages.map(changelogEntry).filter(Boolean))]
  if (!entries.length) throw new Error('No commit since the last version has anything to say in the release notes.')
  return `## ${version} (${date})\n\n${entries.map(entry => `- ${entry}`).join('\n')}\n`
}

/** The release notes with a further section on top. */
export function withSection(changelog, version, section) {
  if (versionsOf(changelog).includes(version)) throw new Error(`The release notes have a section for ${version} already.`)
  const first = changelog.search(/^## /m)
  return first < 0 ? `${changelog.trimEnd()}\n\n${section}` : `${changelog.slice(0, first)}${section}\n${changelog.slice(first)}`
}

/** The versions the release notes describe, the newest first. */
export function versionsOf(changelog) {
  return [...changelog.matchAll(/^## (\d+\.\d+\.\d+)\b/gm)].map(match => match[1])
}
