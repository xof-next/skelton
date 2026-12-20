import { cp, mkdir } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
const root = process.cwd()
const copies = [
  ['src/assets/wasm', 'lib/assets/wasm'],
  ['src/Voip/worker-bootstrap.js', 'lib/Voip/worker-bootstrap.js'],
  ['src/WAM/constants.js', 'lib/WAM/constants.js'],
  ['src/WAM/constants.d.ts', 'lib/WAM/constants.d.ts']
]
for (const [from, to] of copies) {
  const source = resolve(root, from)
  const destination = resolve(root, to)
  await mkdir(dirname(destination), { recursive: true })
  await cp(source, destination, { recursive: true, force: true })
}
