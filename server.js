// Production server: serves dist/ and proxies the AIC API and IIIF images.
// The AIC servers reject requests without the AIC-User-Agent header (HTTP 403),
// so the proxy adds it. Keep the routes in sync with the proxy in vite.config.ts.
//
// This module only creates the server; start.js makes it listen.
// Usage: npm run build && npm start
// Env: AIC_CONTACT (contact for AIC-User-Agent), PORT (default 3000, read in start.js).
// `npm start` loads .env, .env.local, .env.production, .env.production.local
// (later files win, shell variables win over files), as Vite does in production mode.
import { createReadStream } from 'node:fs'
import { stat } from 'node:fs/promises'
import { createServer } from 'node:http'
import { extname, join, resolve, sep } from 'node:path'
import { pipeline, Readable } from 'node:stream'

const PROJECT_NAME = 'hw01-art'
export const DIST_DIR = resolve(import.meta.dirname, 'dist')
const UPSTREAM_TIMEOUT_MS = 15_000

/**
 * AIC-User-Agent value. A header value must be printable ASCII: with other
 * characters fetch() throws and every proxied request fails. Keep in sync with
 * vite.config.ts.
 */
export function getAicUserAgent(rawContact) {
  const contact = rawContact?.trim()
  if (!contact) return PROJECT_NAME
  if (!/^[\x20-\x7e]+$/.test(contact)) {
    console.warn(
      'AIC_CONTACT contains characters outside printable ASCII. ' +
        `Sending "AIC-User-Agent: ${PROJECT_NAME}" without a contact.`,
    )
    return PROJECT_NAME
  }
  return `${PROJECT_NAME} (${contact})`
}

const AIC_USER_AGENT = getAicUserAgent(process.env.AIC_CONTACT)

const PROXY_ROUTES = [
  { prefix: '/api/aic/', target: 'https://api.artic.edu/api/v1/' },
  { prefix: '/iiif/', target: 'https://www.artic.edu/iiif/' },
]

// Response headers copied from the upstream. Content-Length and Content-Encoding
// are left out: fetch() decompresses the body.
const PASS_HEADERS = ['content-type', 'cache-control', 'etag', 'last-modified', 'expires']

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.json': 'application/json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
}

function logStreamError(error) {
  // The client closing the connection early is normal (e.g. an aborted request).
  if (error && error.code !== 'ERR_STREAM_PREMATURE_CLOSE') {
    console.error('Stream error:', error.message)
  }
}

function sendJson(res, status, body) {
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8' })
  res.end(JSON.stringify(body))
}

async function proxy(req, res, route, url) {
  const upstreamUrl = route.target + url.pathname.slice(route.prefix.length) + url.search

  // Cancel the upstream request when the client disconnects.
  const controller = new AbortController()
  res.on('close', () => {
    if (!res.writableFinished) controller.abort()
  })

  // The timeout covers only the wait for the response headers, not the body transfer.
  const timer = setTimeout(
    () => controller.abort(new DOMException('Upstream request timed out', 'TimeoutError')),
    UPSTREAM_TIMEOUT_MS,
  )

  let upstream
  try {
    upstream = await fetch(upstreamUrl, {
      method: req.method,
      headers: {
        'AIC-User-Agent': AIC_USER_AGENT,
        accept: req.headers.accept ?? '*/*',
      },
      signal: controller.signal,
    })
  } catch (error) {
    if (res.destroyed) return
    const detail = error instanceof Error ? error.message : String(error)
    sendJson(res, 502, { status: 502, error: 'Bad gateway', detail })
    return
  } finally {
    clearTimeout(timer)
  }

  const headers = {}
  for (const name of PASS_HEADERS) {
    const value = upstream.headers.get(name)
    if (value) headers[name] = value
  }
  res.writeHead(upstream.status, headers)
  if (req.method === 'HEAD' || !upstream.body) {
    res.end()
    controller.abort()
    return
  }
  pipeline(Readable.fromWeb(upstream.body), res, (error) => {
    if (error) controller.abort()
    logStreamError(error)
  })
}

async function fileStat(path) {
  try {
    const info = await stat(path)
    return info.isFile() ? info : null
  } catch {
    return null
  }
}

async function serveStatic(res, url, distDir) {
  let pathname
  try {
    pathname = decodeURIComponent(url.pathname)
  } catch {
    sendJson(res, 400, { status: 400, error: 'Bad request', detail: 'Invalid URL' })
    return
  }

  let filePath = resolve(join(distDir, pathname))
  if (filePath !== distDir && !filePath.startsWith(distDir + sep)) {
    sendJson(res, 403, { status: 403, error: 'Forbidden', detail: 'Path outside dist' })
    return
  }

  let info = await fileStat(filePath)
  // Single-page app: paths without a file extension get index.html.
  if (!info && !extname(pathname)) {
    filePath = join(distDir, 'index.html')
    info = await fileStat(filePath)
  }
  if (!info) {
    res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' })
    res.end('Not found')
    return
  }

  const isAsset = filePath.startsWith(join(distDir, 'assets') + sep)
  res.writeHead(200, {
    'content-type': MIME_TYPES[extname(filePath)] ?? 'application/octet-stream',
    'content-length': info.size,
    'cache-control': isAsset ? 'public, max-age=31536000, immutable' : 'no-cache',
  })
  pipeline(createReadStream(filePath), res, logStreamError)
}

/** Creates the HTTP server (not listening). `distDir` is configurable for tests. */
export function createAppServer({ distDir = DIST_DIR } = {}) {
  const root = resolve(distDir)
  return createServer((req, res) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.writeHead(405, { allow: 'GET, HEAD' })
      res.end()
      return
    }
    const url = new URL(req.url ?? '/', 'http://localhost')
    const route = PROXY_ROUTES.find(({ prefix }) => url.pathname.startsWith(prefix))
    if (route) {
      proxy(req, res, route, url)
    } else {
      serveStatic(res, url, root)
    }
  })
}
