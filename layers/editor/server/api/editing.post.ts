import type { Claims } from '../../shared/utils/editingLock'
import { readReport, reportEditing } from '../../shared/utils/editingLock'

const claims: Claims = new Map()

/** An open editor reports what it is editing, and learns whether somebody else is (shared/utils/editingLock.ts). */
export default defineEventHandler(async (event) => {
  requireOwnOrigin(event)
  const { user } = await requireUserSession(event)
  const report = readReport(await readBody(event).catch(() => undefined))
  if (!report) throw createError({ statusCode: 400, statusMessage: 'Unreadable request' })
  setResponseHeader(event, 'Cache-Control', 'no-store')
  return reportEditing(claims, report, String((user as { login?: string }).login ?? ''), Date.now())
})
