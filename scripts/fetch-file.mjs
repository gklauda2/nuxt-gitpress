// Gets one file of another website onto the disk, for the import of a blog.
// It goes there in pieces as it arrives, so that its size does not matter for
// the memory.
import { createWriteStream } from 'node:fs'
import { Readable, Transform } from 'node:stream'
import { pipeline } from 'node:stream/promises'

/** GitHub takes no file above 100 MB. */
const LARGEST = 100 * 1000 * 1000
// A server that is slow to answer, or falls silent in the middle of a file.
const SILENCE_MS = 30_000
const PAUSES_MS = [1000, 4000]

/**
 * `gone`: the server says that there is no such file, or none to be had. All
 * else (refused, too many requests, an error, silence, a web page in its
 * place) can be a matter of the moment.
 */
export class FetchError extends Error {
  constructor(message, { gone = false, status = 0, again = false } = {}) {
    super(message)
    this.name = 'FetchError'
    this.gone = gone
    this.status = status
    this.again = again
  }
}

const isPage = name => /\.html?$/i.test(name)

async function attempt(address, file, { largest, silence }) {
  const abort = new AbortController()
  let timer
  const heard = () => {
    clearTimeout(timer)
    timer = setTimeout(() => abort.abort(), silence)
  }
  heard()
  try {
    let response
    try {
      response = await fetch(address, { signal: abort.signal, headers: { 'User-Agent': 'nuxt-gitpress import' } })
    }
    catch (error) {
      throw new FetchError(error.cause?.code ?? 'no answer', { again: true })
    }
    const { status } = response
    const refuse = (message, more) => {
      abort.abort()
      throw new FetchError(message, { status, ...more })
    }
    if (!response.ok) refuse(`status ${status}`, { gone: status === 404 || status === 410, again: status === 429 || status >= 500 })
    // Many blogs answer with a page that says "not found", but with status 200.
    if (/^text\/html\b/i.test(response.headers.get('content-type') ?? '') && !isPage(new URL(address).pathname)) refuse('a web page instead of the file')
    const tooLarge = `larger than ${largest / 1e6} MB`
    if (Number(response.headers.get('content-length')) > largest) refuse(tooLarge, { gone: true })
    if (!response.body) refuse('empty', { gone: true })

    let size = 0
    const measure = new Transform({
      transform(chunk, _, done) {
        heard()
        size += chunk.length
        done(size > largest ? new FetchError(tooLarge, { gone: true, status }) : null, chunk)
      }
    })
    try {
      await pipeline(Readable.fromWeb(response.body), measure, createWriteStream(file))
    }
    catch (error) {
      if (error instanceof FetchError) throw error
      // A full disk is not the fault of the old blog.
      if (error.code === 'ENOSPC') throw error
      throw new FetchError('broke off', { status, again: true })
    }
    if (!size) refuse('empty', { gone: true })
  }
  finally {
    clearTimeout(timer)
  }
}

/** Writes what `address` leads to into `file`; tries again where that can help. */
export async function fetchFile(address, file, { largest = LARGEST, silence = SILENCE_MS, pauses = PAUSES_MS } = {}) {
  for (const pause of [...pauses, undefined]) {
    try {
      return await attempt(address, file, { largest, silence })
    }
    catch (error) {
      if (!(error instanceof FetchError) || !error.again || pause === undefined) throw error
      await new Promise(resolve => setTimeout(resolve, pause))
    }
  }
}

/** Whether an address can be opened just now; `page`: it leads to a web page and not to a file. */
export async function answers(address, page = false) {
  const abort = new AbortController()
  const timer = setTimeout(() => abort.abort(), SILENCE_MS)
  try {
    const response = await fetch(address, { signal: abort.signal, headers: { 'User-Agent': 'nuxt-gitpress import' } })
    return response.ok && (page || !/^text\/html\b/i.test(response.headers.get('content-type') ?? '') || isPage(new URL(address).pathname))
  }
  catch {
    return false
  }
  finally {
    clearTimeout(timer)
    abort.abort()
  }
}
