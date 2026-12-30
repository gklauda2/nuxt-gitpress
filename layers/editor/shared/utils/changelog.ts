export interface ChangelogVersion {
  version: string
  date: string
  changes: string[]
}

/** The versions in the text of `CHANGELOG.md`, in its order. */
export function changelogVersions(text: string): ChangelogVersion[] {
  return text.replace(/\r\n/g, '\n').split(/^## /m).slice(1).map((section) => {
    const [head = '', ...lines] = section.split('\n')
    const [, version = head.trim(), date = ''] = /^(\S+) \((\d{4}-\d{2}-\d{2})\)/.exec(head) ?? []
    return { version, date, changes: lines.filter(line => line.startsWith('- ')).map(line => line.slice(2)) }
  })
}

/** Whether version `a` is newer than `b`; both as `1.2.3`. */
export function isNewerVersion(a: string, b: string): boolean {
  const left = a.split('.').map(Number)
  const right = b.split('.').map(Number)
  for (let index = 0; index < 3; index++) {
    if (left[index] !== right[index]) return (left[index] ?? 0) > (right[index] ?? 0)
  }
  return false
}

/** The versions a blog at `current` does not have yet, up to the published `latest`: the list may already name one that is not out. */
export function newVersions(versions: ChangelogVersion[], current: string, latest: string): ChangelogVersion[] {
  return versions.filter(({ version }) => /^\d+\.\d+\.\d+$/.test(version) && isNewerVersion(version, current) && !isNewerVersion(version, latest))
}
