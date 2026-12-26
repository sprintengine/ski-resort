// The part that talks to Steam needs a small library made for each kind of computer. npm only installs the one for the computer that
// it runs on, so the one for the computer that is being built for is fetched here, just before it is packed.
const { execFileSync } = require('node:child_process')
const { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync } = require('node:fs')
const { tmpdir } = require('node:os')
const { join } = require('node:path')

const OS = { win32: 'win', darwin: 'mac', linux: 'linux' }
const ARCH = { 0: 'ia32', 1: 'x64', 3: 'arm64' }

exports.default = async ({ electronPlatformName: os, arch }) => {
  const koffi = join(__dirname, 'node_modules', 'koffi', 'package.json')
  if (!existsSync(koffi)) return console.log('  • packed without the part for Steam, which is not installed')
  const cpu = ARCH[arch],
    name = `koffi-${os}-${cpu}`,
    version = require(koffi).optionalDependencies?.[`@koromix/${name}`]
  if (!version) throw new Error(`There is no koffi for ${os} ${cpu}`)
  const to = join(__dirname, 'natives', `${OS[os]}-${cpu}`)
  rmSync(to, { recursive: true, force: true })
  mkdirSync(to, { recursive: true })
  const here = join(__dirname, 'node_modules', '@koromix', name)
  if (existsSync(here)) return cpSync(here, join(to, name), { recursive: true })
  const temp = mkdtempSync(join(tmpdir(), 'koffi-'))
  try {
    // npm checks what it downloads. On Windows it is a script, which only a shell can start.
    execFileSync('npm', ['pack', `@koromix/${name}@${version}`, '--silent'], { cwd: temp, shell: process.platform === 'win32' })
    execFileSync('tar', ['-xzf', readdirSync(temp).find((f) => f.endsWith('.tgz'))], { cwd: temp })
    cpSync(join(temp, 'package'), join(to, name), { recursive: true })
  } finally {
    rmSync(temp, { recursive: true, force: true })
  }
}
