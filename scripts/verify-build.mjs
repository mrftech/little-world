import { readFile, stat, readdir } from 'node:fs/promises'
import { join } from 'node:path'
import { gzipSync } from 'node:zlib'
import { createHash } from 'node:crypto'

const root = 'dist'
const inventory = JSON.parse(await readFile(join(root, 'offline-assets.json'), 'utf8'))
const worker = await readFile(join(root, 'sw.js'), 'utf8')
let total = 0
for (const { url: file, revision } of inventory.files) {
  const size = (await stat(join(root, file))).size
  if (size > 1024 * 1024) throw new Error(`Required asset exceeds 1 MiB: ${file}`)
  if (!worker.includes(file)) throw new Error(`Missing from service worker precache: ${file}`)
  if (
    revision &&
    createHash('md5')
      .update(await readFile(join(root, file)))
      .digest('hex') !== revision
  )
    throw new Error(`Offline revision differs from built asset: ${file}`)
  total += size
}
if (!inventory.files.some((file) => file.url === 'index.html'))
  throw new Error('Offline inventory omitted HTML')
for (const id of ['cow', 'sheep', 'pig', 'horse', 'duck', 'dog', 'garden', 'shape']) {
  if (!inventory.files.some((file) => file.url === `audio/${id}.mp3`))
    throw new Error(`Offline inventory omitted ${id} audio`)
}
if (total > 8 * 1024 * 1024) throw new Error('Offline package exceeds 8 MiB')
const fontManifest = JSON.parse(await readFile(join(root, 'fonts/manifest.json'), 'utf8'))
let fontBytes = 0
for (const font of fontManifest.fonts) {
  const path = `fonts/${font.file}`
  const data = await readFile(join(root, path))
  if (!inventory.files.some((file) => file.url === path))
    throw new Error(`Offline inventory omitted font: ${path}`)
  if (data.toString('ascii', 0, 4) !== 'wOF2') throw new Error(`Invalid WOFF2 file: ${path}`)
  if (data.length !== font.bytes || createHash('sha256').update(data).digest('hex') !== font.sha256)
    throw new Error(`Bundled font differs from pinned manifest: ${path}`)
  fontBytes += data.length
}
if (fontManifest.fonts.length !== 3 || fontBytes > 150 * 1024)
  throw new Error('Font inventory or 150 KiB font budget failed')
for (const name of ['Andika-OFL.txt', 'Nunito-OFL.txt', 'FONTLOG.txt']) {
  if (!inventory.files.some((file) => file.url === `fonts/${name}`))
    throw new Error(`Offline font notices omitted: ${name}`)
}
let compressedCode = 0
for (const name of await readdir(join(root, 'assets'))) {
  if (/\.(js|css)$/.test(name))
    compressedCode += gzipSync(await readFile(join(root, 'assets', name))).length
}
if (compressedCode > 300 * 1024) throw new Error('JS/CSS transfer exceeds 300 KiB compressed')
console.log(
  `Verified ${inventory.files.length} required assets in precache; ${(total / 1024).toFixed(1)} KiB offline; ${(compressedCode / 1024).toFixed(1)} KiB compressed JS/CSS.`,
)
console.log(
  `Verified 3 pinned local WOFF2 fonts: ${(fontBytes / 1024).toFixed(1)} KiB, including offline font licenses.`,
)
