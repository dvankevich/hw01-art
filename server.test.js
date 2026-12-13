// @vitest-environment node
import { spawn } from 'node:child_process'
import { mkdir, mkdtemp, rm, symlink, writeFile } from 'node:fs/promises'
import { createServer, request } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { createAppServer, getAicUserAgent } from './server.js'

/** Sends a request with node:http (the global fetch is mocked in proxy tests). */
function send(port, path, method = 'GET') {
  return new Promise((resolvePromise, reject) => {
    const req = request({ host: '127.0.0.1', port, path, method }, (res) => {
      const chunks = []
      res.on('data', (chunk) => chunks.push(chunk))
      res.on('end', () =>
        resolvePromise({
          status: res.statusCode,
          headers: res.headers,
          body: Buffer.concat(chunks).toString('utf8'),
        }),
      )
    })
    req.on('error', reject)
    req.end()
  })
}

describe('getAicUserAgent', () => {
  it('returns the project name without a contact', () => {
    expect(getAicUserAgent(undefined)).toBe('hw01-art')
    expect(getAicUserAgent('   ')).toBe('hw01-art')
  })

  it('adds a trimmed contact', () => {
    expect(getAicUserAgent('  me@example.com ')).toBe('hw01-art (me@example.com)')
  })

  it('drops a contact with non-ASCII characters and warns', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    expect(getAicUserAgent('Дмитро')).toBe('hw01-art')
    expect(warn).toHaveBeenCalledOnce()
  })
})

describe('app server', () => {
  let distDir
  let server
  let port

  beforeAll(async () => {
    distDir = await mkdtemp(join(tmpdir(), 'hw01-art-dist-'))
    await mkdir(join(distDir, 'assets'))
    await writeFile(join(distDir, 'index.html'), '<!doctype html><title>app</title>')
    await writeFile(join(distDir, 'assets', 'app.js'), 'console.log(1)')
    await writeFile(join(distDir, 'favicon.svg'), '<svg/>')
    server = createAppServer({ distDir })
    await new Promise((resolvePromise) => server.listen(0, '127.0.0.1', resolvePromise))
    port = server.address().port
  })

  afterAll(async () => {
    await new Promise((resolvePromise) => server.close(resolvePromise))
    await rm(distDir, { recursive: true, force: true })
  })

  describe('static files', () => {
    it('serves index.html for / with no-cache', async () => {
      const res = await send(port, '/')
      expect(res.status).toBe(200)
      expect(res.headers['content-type']).toBe('text/html; charset=utf-8')
      expect(res.headers['cache-control']).toBe('no-cache')
      expect(res.body).toContain('<title>app</title>')
    })

    it('serves assets with a long immutable cache', async () => {
      const res = await send(port, '/assets/app.js')
      expect(res.status).toBe(200)
      expect(res.headers['content-type']).toBe('text/javascript; charset=utf-8')
      expect(res.headers['cache-control']).toBe('public, max-age=31536000, immutable')
      expect(res.headers['content-length']).toBe(String('console.log(1)'.length))
      expect(res.body).toBe('console.log(1)')
    })

    it('serves other files with their MIME type and no-cache', async () => {
      const res = await send(port, '/favicon.svg')
      expect(res.headers['content-type']).toBe('image/svg+xml')
      expect(res.headers['cache-control']).toBe('no-cache')
    })

    it('falls back to index.html for paths without an extension', async () => {
      const res = await send(port, '/some/route')
      expect(res.status).toBe(200)
      expect(res.body).toContain('<title>app</title>')
    })

    it('returns 404 for a missing file with an extension', async () => {
      const res = await send(port, '/missing.png')
      expect(res.status).toBe(404)
      expect(res.body).toBe('Not found')
    })

    it('returns 403 for a path outside dist', async () => {
      const res = await send(port, '/..%2f..%2fetc%2fpasswd')
      expect(res.status).toBe(403)
      expect(JSON.parse(res.body)).toMatchObject({ status: 403, error: 'Forbidden' })
    })

    it('returns 400 for a malformed percent-encoding', async () => {
      const res = await send(port, '/%E0%A4%A')
      expect(res.status).toBe(400)
      expect(JSON.parse(res.body)).toMatchObject({ status: 400, detail: 'Invalid URL' })
    })

    it('returns 405 for methods other than GET and HEAD', async () => {
      const res = await send(port, '/', 'POST')
      expect(res.status).toBe(405)
      expect(res.headers.allow).toBe('GET, HEAD')
    })
  })

  describe('proxy', () => {
    it('forwards /api/aic/ to the AIC API with the AIC-User-Agent header', async () => {
      const fetchMock = vi.fn().mockResolvedValue(
        new Response('{"data":[]}', {
          status: 200,
          headers: {
            'content-type': 'application/json',
            etag: '"abc"',
            'set-cookie': 'secret=1',
          },
        }),
      )
      vi.stubGlobal('fetch', fetchMock)

      const res = await send(port, '/api/aic/artworks?limit=3&fields=id')

      expect(fetchMock).toHaveBeenCalledOnce()
      const [url, init] = fetchMock.mock.calls[0]
      expect(url).toBe('https://api.artic.edu/api/v1/artworks?limit=3&fields=id')
      expect(init.method).toBe('GET')
      expect(init.headers['AIC-User-Agent']).toMatch(/^hw01-art/)
      expect(init.signal).toBeInstanceOf(AbortSignal)
      expect(res.status).toBe(200)
      expect(res.body).toBe('{"data":[]}')
      expect(res.headers['content-type']).toBe('application/json')
      expect(res.headers.etag).toBe('"abc"')
      expect(res.headers['set-cookie']).toBeUndefined()
    })

    it('forwards /iiif/ to the IIIF server and passes the upstream status', async () => {
      const fetchMock = vi.fn().mockResolvedValue(new Response('missing', { status: 404 }))
      vi.stubGlobal('fetch', fetchMock)

      const res = await send(port, '/iiif/2/abc/full/843,/0/default.jpg')

      expect(fetchMock.mock.calls[0][0]).toBe(
        'https://www.artic.edu/iiif/2/abc/full/843,/0/default.jpg',
      )
      expect(res.status).toBe(404)
      expect(res.body).toBe('missing')
    })

    it('answers HEAD without a body', async () => {
      const fetchMock = vi.fn().mockResolvedValue(
        new Response('ignored', { status: 200, headers: { 'content-type': 'image/jpeg' } }),
      )
      vi.stubGlobal('fetch', fetchMock)

      const res = await send(port, '/iiif/2/abc/info.json', 'HEAD')

      expect(fetchMock.mock.calls[0][1].method).toBe('HEAD')
      expect(res.status).toBe(200)
      expect(res.headers['content-type']).toBe('image/jpeg')
      expect(res.body).toBe('')
    })

    it('returns 502 when the upstream request fails', async () => {
      vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('connect ECONNREFUSED')))

      const res = await send(port, '/api/aic/artworks')

      expect(res.status).toBe(502)
      expect(JSON.parse(res.body)).toEqual({
        status: 502,
        error: 'Bad gateway',
        detail: 'connect ECONNREFUSED',
      })
    })
  })
})

/** A port that was free a moment ago. */
async function freePort() {
  const probe = createServer()
  await new Promise((resolvePromise) => probe.listen(0, '127.0.0.1', resolvePromise))
  const { port } = probe.address()
  await new Promise((resolvePromise) => probe.close(resolvePromise))
  return port
}

describe('start.js', () => {
  it('listens on PORT when started through a symlinked path', async () => {
    // A symlinked deploy dir (e.g. current -> releases/42) must still start the server.
    const linkDir = await mkdtemp(join(tmpdir(), 'hw01-art-link-'))
    const linkedRoot = join(linkDir, 'app')
    await symlink(import.meta.dirname, linkedRoot, 'dir')
    const port = await freePort()
    const env = { ...process.env, PORT: String(port) }
    delete env.AIC_CONTACT
    const child = spawn(process.execPath, [join(linkedRoot, 'start.js')], { env })

    try {
      const output = await new Promise((resolvePromise, reject) => {
        let text = ''
        child.stdout.on('data', (chunk) => {
          text += chunk
          if (text.includes(`http://localhost:${port}`)) resolvePromise(text)
        })
        child.on('error', reject)
        child.on('exit', (code) => reject(new Error(`start.js exited with code ${code}: ${text}`)))
      })
      expect(output).toContain('Serving ')

      const res = await send(port, '/', 'POST')
      expect(res.status).toBe(405)
    } finally {
      child.kill()
      await rm(linkDir, { recursive: true, force: true })
    }
  })
})
