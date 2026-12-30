import type { ThemeProblem } from '../../../../theme-format.mjs'
import type { ThemeSource, WordpressTheme } from './themeSource'

// What the user carries to an AI of their choice and what they say to it
// afterwards. English, whatever the administration speaks: the class names and
// the answer of the check are, and every model is at its best there.

/** The theme to follow: one of the directory, or one the user describes. */
export interface ThemeModel {
  name: string
  // Only for a theme of the directory.
  listed?: WordpressTheme
  source?: ThemeSource
  // Where the original can be seen, if there is such a place.
  address?: string
}

const fence = (language: string, text: string) => `\`\`\`${language}\n${text}\n\`\`\``

/** The first message: how the format works, what to follow, and an example. */
export function themePrompt(template: string, example: string, model: ThemeModel, language: string): string {
  const { source, address } = model
  const stylesheet = source?.stylesheet || source?.settings
  const sources = [
    stylesheet ? 'Its stylesheet is at the end of this message.' : 'You have not got its stylesheet.',
    'A picture of it may be attached.',
    ...(address ? [`It can be seen at ${address}`] : []),
    stylesheet
      ? 'Answer in the same message, without asking back.'
      : 'If you can open web pages, look at the theme yourself, without announcing it. If you can neither open it nor have a stylesheet or a picture, ask me for what is missing and wait.'
  ].join('\n')
  const attached = [
    ...(source?.stylesheet ? [`## The stylesheet of ${model.name}\n\n${fence('css', source.stylesheet)}`] : []),
    ...(source?.settings ? [`## The theme.json of ${model.name}\n\n${fence('json', source.settings)}`] : [])
  ].join('\n\n')
  // As functions: a `$` in a stylesheet would mean something in a replacement text.
  return template
    .replaceAll('{{NAME}}', () => model.name.replace(/[*`\n]/g, ' '))
    .replace('{{SOURCES}}', () => sources)
    .replace('{{LANGUAGE}}', () => language)
    .replace('{{EXAMPLE}}', () => example.trim())
    .replace('{{STYLESHEET}}', () => attached ? `\n${attached}` : '')
    .trim()
}

const COMPLETE = 'Send the complete JSON again, in one code block and nothing else.'

function listed(problems: ThemeProblem[]): string {
  // A long list repeats itself; the first ones are enough to find the cause.
  const lines = problems.slice(0, 40).map(problem => `- ${problem.text}`)
  if (problems.length > lines.length) lines.push(`- and ${problems.length - lines.length} more of the same kind`)
  return lines.join('\n')
}

/** What is wrong with an answer. */
export function repairMessage(problems: ThemeProblem[]): string {
  return `The program that checks your answer reports:\n\n${listed(problems)}\n\nCorrect this and change nothing else. ${COMPLETE}`
}

/** What the user does not like yet, together with what is still wrong and how the preview came out. */
export function wishMessage(wishes: string, problems: ThemeProblem[], measures: string): string {
  return [
    'I have looked at a preview of the theme.',
    ...(wishes.trim() ? [`This is not right yet:\n\n${wishes.trim()}`] : []),
    ...(problems.length ? [`The program that checks your answer reports:\n\n${listed(problems)}`] : []),
    ...(measures ? [`Measured in the preview:\n\n${measures}\n\nCompare this with the original and correct what differs.`] : []),
    `Keep what is right. ${COMPLETE}`
  ].join('\n\n')
}

/** The same for a new conversation, which knows nothing yet. */
export function restartMessage(prompt: string, theme: string, message: string): string {
  return `${prompt}\n\n## Where we are\n\nThis is your last version:\n\n${fence('json', theme.trim())}\n\n${message}`
}
