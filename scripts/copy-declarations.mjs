import { cp, mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
import { dirname, join, relative, resolve } from 'node:path'

const sourceRoot = resolve('src')
const outputRoot = resolve('lib')
const skipped = new Set([join('Types', 'index.d.ts')])
const declarations = []

async function walk(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const fullPath = join(directory, entry.name)
    if (entry.isDirectory()) await walk(fullPath)
    else if (entry.isFile() && entry.name.endsWith('.d.ts')) declarations.push(fullPath)
  }
}

await walk(sourceRoot)
let copied = 0
for (const source of declarations) {
  const rel = relative(sourceRoot, source)
  if (skipped.has(rel)) continue
  const destination = join(outputRoot, rel)
  await mkdir(dirname(destination), { recursive: true })
  await cp(source, destination, { force: true })
  copied++
}



const socketDeclaration = join(outputRoot, 'Socket', 'index.d.ts')
let socketText = await readFile(socketDeclaration, 'utf8')
socketText = socketText.replace(
  'declare function makeWASocket(config: any):',
  'declare function makeWASocket(config: import("../Types/index.js").UserFacingSocketConfig):'
)
await writeFile(socketDeclaration, socketText)
console.log(`Copied ${copied} upstream declaration files and retained the merged generated indexes.`)
