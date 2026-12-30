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
