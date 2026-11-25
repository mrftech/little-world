// Test-only static host: deterministic network failure and service-worker update revisions.
// The application itself remains static; this code is never part of its build.
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { resolve, sep, extname } from 'node:path'

export async function createProductionHost(blockAudio = false) {
  const root = resolve('dist')
  let workerVersion = 'A'
  const types: Record<string, string> = {
    '.html': 'text/html',
    '.js': 'application/javascript',
    '.json': 'application/json',
    '.css': 'text/css',
    '.svg': 'image/svg+xml',
    '.png': 'image/png',
    '.webp': 'image/webp',
    '.mp3': 'audio/mpeg',
    '.webmanifest': 'application/manifest+json',
    '.woff2': 'font/woff2',
    '.txt': 'text/plain; charset=utf-8',
  }
  const server = createServer(async (request, response) => {
    try {
      const path = new URL(request.url ?? '/', 'http://localhost').pathname
      if (path === '/audio/cow.mp3' && blockAudio) {
        response.writeHead(503)
        response.end('Temporarily unavailable')
        return
      }
      const navigation =
        path === '/' ||
        path === '/parents' ||
        path === '/play' ||
        /^\/play\/(garden|animals|shapes|rhythm)$/.test(path)
      const file = resolve(root, navigation ? 'index.html' : `.${decodeURIComponent(path)}`)
      if (!file.startsWith(`${root}${sep}`)) {
        response.writeHead(400)
        response.end()
        return
      }
      let data: Buffer | string = await readFile(file)
      if (path === '/sw.js')
        data = `${data.toString()}\nself.addEventListener('message',event=>{if(event.data==='TEST_VERSION')event.ports[0].postMessage('${workerVersion}')});`
      response.writeHead(200, {
        'Content-Type': types[extname(file)] ?? 'application/octet-stream',
        'Cache-Control': 'no-cache',
      })
      response.end(data)
    } catch {
      response.writeHead(404)
      response.end('Not found')
    }
  })
  // Port 0 can select a browser-blocked port on this Windows host (e.g. 6667).
  // Use a small known browser-safe range and leave occupied services alone.
  for (let port = 5175; port < 5195; port++) {
    try {
      await new Promise<void>((accept, reject) => {
        server.once('error', reject)
        server.listen(port, '127.0.0.1', () => {
          server.removeListener('error', reject)
          accept()
        })
      })
      break
    } catch (error) {
      if (!['EADDRINUSE', 'EACCES'].includes((error as NodeJS.ErrnoException).code ?? ''))
        throw error
    }
  }
  const address = server.address()
  if (!address || typeof address === 'string') throw new Error('Test host unavailable')
  return {
    url: `http://127.0.0.1:${address.port}`,
    allowAudio: () => {
      blockAudio = false
    },
    nextVersion: () => {
      workerVersion = 'B'
    },
    close: () =>
      new Promise<void>((accept, reject) => {
        server.close((error) => (error ? reject(error) : accept()))
        server.closeAllConnections()
      }),
  }
}
