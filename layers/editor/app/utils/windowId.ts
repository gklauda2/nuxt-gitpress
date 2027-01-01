/**
 * One name for this window of the browser, whatever screen it shows, until it
 * is loaded anew. (`randomUUID` would be shorter, but needs HTTPS.)
 */
export const WINDOW_ID = Array.from(globalThis.crypto.getRandomValues(new Uint8Array(16)), byte => byte.toString(16).padStart(2, '0')).join('')
