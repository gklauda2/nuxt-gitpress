// Where a sign-in by code stands in this browser. The page asks when it opens:
// on a phone it is easily loaded anew on the way to GitHub and back, and the
// code entered there must not be lost by that. Asks GitHub nothing.
export default defineEventHandler(async (event): Promise<{ state: 'none' | 'access' } | { state: 'pending', code: string, address: string, interval: number }> => {
  await requireDeviceSignIn(event)
  setResponseHeader(event, 'Cache-Control', 'no-store')

  const { device, waiting } = await deviceSession(event)
  if (waiting) return { state: 'access' }
  if (!device?.userCode || device.expiresAt < Date.now()) return { state: 'none' }
  return { state: 'pending', code: device.userCode, address: device.address, interval: device.interval }
})
