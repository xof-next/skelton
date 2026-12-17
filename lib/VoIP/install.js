import { createRequire } from 'node:module'
import { readFile, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'

const require = createRequire(import.meta.url)
const entryPath = require.resolve('baileys-voip')
const hostPath = join(dirname(entryPath), 'baileys-host.js')
let source = await readFile(hostPath, 'utf8')
if (!source.includes("from '@xof/skelton/lib/VoIP/tc-token-compat.js'")) {
  const match = source.match(/import\s*\{([\s\S]*?)\}\s*from\s*(['"])baileys\2\s*;?/)
  if (!match) throw new Error('Unsupported baileys-voip host adapter layout')
  const names = match[1].split(',').map(value => value.trim()).filter(value => value && value !== 'readTcToken' && value !== 'issueTcTokenIfNeeded').join(', ')
  const replacement = [
    `import { ${names} } from '@xof/skelton';`,
    "import { issueTcTokenIfNeeded, readTcToken } from '@xof/skelton/lib/VoIP/tc-token-compat.js';"
  ].join('\n')
  source = source.replace(match[0], replacement)
  await writeFile(hostPath, source)
}
