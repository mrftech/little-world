import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { unzipSync } from 'fflate'
import subsetFont from 'subset-font'

// Explicit asset regeneration only. Normal dev/build uses the checked-in WOFF2 files offline.
const sources = [
  {
    file: 'Andika-7.000.zip',
    url: 'https://software.sil.org/downloads/r/andika/Andika-7.000.zip',
    sha256: '88ba6ea41ef4a8e5214b090df8fa2983be1babe4843efaa99cdb6078b0e2c070',
  },
  {
    file: 'Nunito.ttf',
    url: 'https://raw.githubusercontent.com/googlefonts/nunito/8c6a9bb9732545b9ed53f29ec5e1ab0ff53c4e6f/fonts/variable/Nunito%5Bwght%5D.ttf',
    sha256: 'bb55a5ca5c2042335b3991af27c4d0705d0ef41cac6164ac737fd8f2a1e85207',
  },
  {
    file: 'Nunito-OFL.txt',
    url: 'https://raw.githubusercontent.com/googlefonts/nunito/8c6a9bb9732545b9ed53f29ec5e1ab0ff53c4e6f/OFL.txt',
    sha256: '580df76c95a1ec5ab878ceb25bb3d85c6a076804e9c970c8c6972aea775fdf65',
  },
]
const hash = (data) => createHash('sha256').update(data).digest('hex')
const cache = 'artifacts/font-sources'
const output = 'public/fonts'
await mkdir(cache, { recursive: true })
await mkdir(output, { recursive: true })
const buffers = await Promise.all(
  sources.map(async (source) => {
    const path = `${cache}/${source.file}`
    let data
    try {
      data = await readFile(path)
    } catch {
      const response = await fetch(source.url)
      if (!response.ok) throw new Error(`Font download failed: ${source.file} (${response.status})`)
      data = Buffer.from(await response.arrayBuffer())
      if (hash(data) !== source.sha256) throw new Error(`Font source changed: ${source.file}`)
      await writeFile(path, data)
    }
    if (hash(data) !== source.sha256) throw new Error(`Font source hash mismatch: ${source.file}`)
    return data
  }),
)

// Rebuild only the name table and SFNT checksums; preserve glyphs, hints and layout tables.
// Andika's reserved primary name must change for a redistributed modified subset.
function renameReadingFont(source, style) {
  const count = source.readUInt16BE(4)
  const tables = Array.from({ length: count }, (_, i) => {
    const position = 12 + i * 16
    const tag = source.toString('ascii', position, position + 4)
    const offset = source.readUInt32BE(position + 8)
    const length = source.readUInt32BE(position + 12)
    return { tag, data: Buffer.from(source.subarray(offset, offset + length)) }
  }).filter((table) => table.tag !== 'DSIG')
  const name = tables.find((table) => table.tag === 'name')
  if (!name || name.data.readUInt16BE(0) !== 0)
    throw new Error('Unexpected author name-table format')
  const old = name.data
  const nameCount = old.readUInt16BE(2)
  const storageOffset = old.readUInt16BE(4)
  const header = Buffer.from(old.subarray(0, 6 + nameCount * 12))
  header.writeUInt16BE(header.length, 4)
  const replacements = new Map([
    [1, 'LittleWorld Reading'],
    [3, `LittleWorldReading-7.000-${style}-Latin`],
    [4, `LittleWorld Reading ${style}`],
    [6, `LittleWorldReading-${style}`],
    [16, 'LittleWorld Reading'],
    [17, style],
    [18, `LittleWorld Reading ${style}`],
    [21, 'LittleWorld Reading'],
    [22, style],
    [25, 'LittleWorldReading'],
  ])
  const strings = []
  let cursor = 0
  for (let i = 0; i < nameCount; i++) {
    const position = 6 + i * 12
    const platform = old.readUInt16BE(position)
    const id = old.readUInt16BE(position + 6)
    const originalStart = storageOffset + old.readUInt16BE(position + 10)
    let text = old.subarray(originalStart, originalStart + old.readUInt16BE(position + 8))
    if (replacements.has(id)) {
      if (![0, 1, 3].includes(platform)) throw new Error('Unexpected name platform')
      text = Buffer.from(replacements.get(id), platform === 1 ? 'ascii' : 'utf16le')
      if (platform !== 1) text.swap16()
    }
    header.writeUInt16BE(text.length, position + 8)
    header.writeUInt16BE(cursor, position + 10)
    strings.push(text)
    cursor += text.length
  }
  name.data = Buffer.concat([header, ...strings])
  const align = (length) => Math.ceil(length / 4) * 4
  function checksum(data) {
    const padded = Buffer.alloc(align(data.length))
    data.copy(padded)
    let result = 0
    for (let i = 0; i < padded.length; i += 4) result = (result + padded.readUInt32BE(i)) >>> 0
    return result
  }
  const result = Buffer.alloc(
    12 + tables.length * 16 + tables.reduce((sum, table) => sum + align(table.data.length), 0),
  )
  source.copy(result, 0, 0, 4)
  const power = Math.floor(Math.log2(tables.length))
  result.writeUInt16BE(tables.length, 4)
  result.writeUInt16BE(16 * 2 ** power, 6)
  result.writeUInt16BE(power, 8)
  result.writeUInt16BE(tables.length * 16 - 16 * 2 ** power, 10)
  let offset = 12 + tables.length * 16
  let headOffset = 0
  tables.forEach((table, i) => {
    if (table.tag === 'head') {
      table.data.writeUInt32BE(0, 8)
      headOffset = offset
    }
    const position = 12 + i * 16
    result.write(table.tag, position, 'ascii')
    result.writeUInt32BE(checksum(table.data), position + 4)
    result.writeUInt32BE(offset, position + 8)
    result.writeUInt32BE(table.data.length, position + 12)
    table.data.copy(result, offset)
    offset += align(table.data.length)
  })
  if (!headOffset) throw new Error('Font head table missing')
  result.writeUInt32BE((0xb1b0afba - checksum(result)) >>> 0, headOffset + 8)
  if (checksum(result) !== 0xb1b0afba) throw new Error('Renamed font checksum failed')
  return result
}

// Broad Latin coverage, not an exact-copy subset: names, accents, combining marks,
// punctuation, currency, letterlike symbols and arrows survive future English copy edits.
const ranges = [
  [0x20, 0x24f],
  [0x300, 0x36f],
  [0x2000, 0x206f],
  [0x20a0, 0x20cf],
  [0x2100, 0x214f],
  [0x2190, 0x2199],
  [0x2212, 0x2212],
  [0x25cc, 0x25cc],
]
const characters = ranges
  .flatMap(([from, to]) =>
    Array.from({ length: to - from + 1 }, (_, i) => String.fromCodePoint(from + i)),
  )
  .join('')
const archive = unzipSync(buffers[0])
const preserveNameIds = [0, 3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 14, 16, 17, 21, 22, 25]
const fonts = [
  {
    file: 'littleworld-reading-regular-latin.woff2',
    family: 'LittleWorld Reading',
    sourceFamily: 'Andika',
    version: '7.000',
    weight: '400',
    buffer: renameReadingFont(Buffer.from(archive['Andika-7.000/Andika-Regular.ttf']), 'Regular'),
  },
  {
    file: 'littleworld-reading-bold-latin.woff2',
    family: 'LittleWorld Reading',
    sourceFamily: 'Andika',
    version: '7.000',
    weight: '700',
    buffer: renameReadingFont(Buffer.from(archive['Andika-7.000/Andika-Bold.ttf']), 'Bold'),
  },
  {
    file: 'nunito-latin-700-800.woff2',
    family: 'Nunito',
    sourceFamily: 'Nunito',
    sourceCommit: '8c6a9bb9732545b9ed53f29ec5e1ab0ff53c4e6f',
    weight: '700 800',
    buffer: buffers[1],
    variationAxes: { wght: { min: 700, max: 800, default: 700 } },
  },
]
const manifest = []
for (const { buffer, variationAxes, ...font } of fonts) {
  const data = await subsetFont(buffer, characters, {
    targetFormat: 'woff2',
    preserveNameIds,
    variationAxes,
    keepFeatures: ['kern', 'liga', 'clig', 'calt', 'ccmp', 'locl', 'mark', 'mkmk'],
  })
  await writeFile(`${output}/${font.file}`, data)
  manifest.push({ ...font, bytes: data.length, sha256: hash(data) })
  console.log(`${font.file}: ${(data.length / 1024).toFixed(1)} KiB`)
}
await writeFile(`${output}/Andika-OFL.txt`, archive['Andika-7.000/OFL.txt'])
await writeFile(`${output}/Nunito-OFL.txt`, buffers[2])
await writeFile(
  `${output}/FONTLOG.txt`,
  'LittleWorld web subsets, 17 November 2026.\nAndika 7.000 derivatives renamed LittleWorld Reading to respect Reserved Font Names.\nNunito from the pinned author commit is limited to weights 700–800.\nLatin, combining marks, punctuation and selected symbols retained with HarfBuzz layout closure and hinting.\nOriginal authorship and licenses retained. No author endorsement is implied.\nRegenerate with pnpm run fonts:build; see scripts/build-fonts.mjs and manifest.json.\n',
)
await writeFile(
  `${output}/manifest.json`,
  JSON.stringify(
    {
      sources,
      unicodeRanges: ranges.map(([a, b]) => `U+${a.toString(16)}-${b.toString(16)}`),
      fonts: manifest,
    },
    null,
    2,
  ) + '\n',
)
const total = manifest.reduce((sum, font) => sum + font.bytes, 0)
if (total > 150 * 1024) throw new Error(`Fonts exceed 150 KiB target: ${total}`)
console.log(`Total bundled fonts: ${(total / 1024).toFixed(1)} KiB`)
