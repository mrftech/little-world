import { spawn } from 'node:child_process'
import { createHash } from 'node:crypto'
import { createReadStream, createWriteStream, existsSync } from 'node:fs'
import { mkdir, readFile, rm } from 'node:fs/promises'
import { resolve } from 'node:path'
import { Readable } from 'node:stream'
import { pipeline } from 'node:stream/promises'

const root = resolve(import.meta.dirname, '..')
const sdkRoot = resolve(root, 'artifacts/tooling/dotnet')
const dotnet = resolve(sdkRoot, 'dotnet.exe')
const output = resolve(root, 'artifacts/desktop/win-x64')
const project = resolve(root, 'desktop/LittleWorld.Windows/LittleWorld.Windows.csproj')
const env = {
  ...process.env,
  DOTNET_ROOT: sdkRoot,
  DOTNET_CLI_TELEMETRY_OPTOUT: '1',
  DOTNET_SKIP_FIRST_TIME_EXPERIENCE: '1',
  DOTNET_NOLOGO: '1',
  NUGET_PACKAGES: resolve(root, 'artifacts/tooling/nuget'),
}
function run(file, args, extra = {}) {
  return new Promise((accept, reject) => {
    const child = spawn(file, args, { cwd: root, env, stdio: 'inherit', ...extra })
    child.once('error', reject)
    child.once('exit', (code) =>
      code === 0 ? accept() : reject(new Error(`Command exited with ${code}`)),
    )
  })
}
if (process.platform !== 'win32') throw new Error('The desktop prototype requires Windows.')
const command = process.argv[2]
if (command === 'setup') {
  const toolchain = JSON.parse(await readFile(resolve(root, 'desktop/toolchain.json'), 'utf8'))
  if (
    existsSync(dotnet) &&
    existsSync(resolve(sdkRoot, `sdk/${toolchain.sdkVersion}/dotnet.dll`))
  ) {
    process.stdout.write('Project-local .NET SDK is ready.\n')
    process.exit(0)
  }
  const archive = resolve(root, 'artifacts/tooling/dotnet-sdk.zip')
  await mkdir(sdkRoot, { recursive: true })
  process.stdout.write(`Downloading .NET SDK ${toolchain.sdkVersion} into artifacts/tooling.\n`)
  if (!existsSync(archive)) {
    const response = await fetch(toolchain.sdkUrl, { signal: AbortSignal.timeout(300000) })
    if (!response.ok || !response.body) throw new Error(`SDK download failed: ${response.status}`)
    await pipeline(Readable.fromWeb(response.body), createWriteStream(archive))
  }
  const hash = createHash('sha512')
  for await (const chunk of createReadStream(archive)) hash.update(chunk)
  if (hash.digest('hex') !== toolchain.sdkSha512) {
    await rm(archive)
    throw new Error('SDK checksum mismatch. Retry desktop:setup.')
  }
  process.stdout.write('Verified Microsoft SDK checksum. Extracting locally.\n')
  await run(
    'pwsh.exe',
    [
      '-NoProfile',
      '-NonInteractive',
      '-Command',
      'Expand-Archive -LiteralPath $env:LITTLEWORLD_SDK_ARCHIVE -DestinationPath $env:LITTLEWORLD_SDK_ROOT -Force -ErrorAction Stop',
    ],
    { env: { ...env, LITTLEWORLD_SDK_ARCHIVE: archive, LITTLEWORLD_SDK_ROOT: sdkRoot } },
  )
  await run(dotnet, ['--version'])
} else if (command === 'build') {
  if (!existsSync(dotnet)) throw new Error('Run pnpm run desktop:setup first.')
  await run(dotnet, [
    'publish',
    project,
    '-c',
    'Release',
    '-r',
    'win-x64',
    '--self-contained',
    'true',
    '-o',
    output,
  ])
} else if (command === 'test') {
  if (!existsSync(dotnet)) throw new Error('Run pnpm run desktop:setup first.')
  await run(dotnet, [
    'run',
    '--project',
    resolve(root, 'desktop/LittleWorld.GuardChecks/LittleWorld.GuardChecks.csproj'),
    '-c',
    'Release',
  ])
} else if (command === 'start') {
  const exe = resolve(output, 'LittleWorld.exe')
  if (!existsSync(exe)) throw new Error('Run pnpm run desktop:build first.')
  const child = spawn(
    exe,
    process.argv.slice(3).filter((arg) => arg !== '--'),
    {
      cwd: output,
      detached: true,
      stdio: 'ignore',
      windowsHide: false,
    },
  )
  child.on('error', (error) => {
    process.stderr.write(`${error.message}\n`)
    process.exitCode = 1
  })
  child.unref()
  process.stdout.write('LittleWorld desktop started with Kid Mode off.\n')
} else throw new Error('Use setup, build, test, or start.')
