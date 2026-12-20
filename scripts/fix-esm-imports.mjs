import { readdir, readFile, writeFile, stat } from 'node:fs/promises'
import { dirname, extname, join, resolve } from 'node:path'

const root = resolve('lib')
const sourceFiles = []

async function walk(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const fullPath = join(directory, entry.name)
    if (entry.isDirectory()) await walk(fullPath)
    else if (entry.isFile() && entry.name.endsWith('.js')) sourceFiles.push(fullPath)
  }
}

async function exists(path) {
  try {
    return (await stat(path)).isFile()
  } catch {
    return false
  }
}

await walk(root)
let changedFiles = 0
let changedImports = 0

for (const file of sourceFiles) {
  const original = await readFile(file, 'utf8')
  const pattern = /(from\s+|import\s*(?:\(\s*|\s+))(['"])(\.{1,2}\/[^'"]+)(['"]\s*\)?)/g
  let localChanges = 0
  const updated = await replaceAsync(original, pattern, async (match, keyword, openQuote, specifier, suffix) => {
    const extension = extname(specifier)
    if (extension) {
      if (extension === '.ts' || extension === '.tsx') {
        const jsSpecifier = specifier.replace(/\.tsx?$/, '.js')
        const candidate = resolve(dirname(file), jsSpecifier)
        if (await exists(candidate)) {
          localChanges++
          return `${keyword}${openQuote}${jsSpecifier}${suffix}`
        }
      }
      return match
    }

    const base = resolve(dirname(file), specifier)
    const candidates = [
      { path: `${base}.js`, suffix: '.js' },
      { path: join(base, 'index.js'), suffix: '/index.js' },
      { path: `${base}.json`, suffix: '.json' }
    ]

    for (const candidate of candidates) {
      if (await exists(candidate.path)) {
        localChanges++
        return `${keyword}${openQuote}${specifier}${candidate.suffix}${suffix}`
      }
    }

    throw new Error(`Cannot resolve relative ESM import "${specifier}" from ${file}`)
  })

  if (updated !== original) {
    await writeFile(file, updated)
    changedFiles++
    changedImports += localChanges
  }
}

console.log(`Fixed ${changedImports} relative ESM imports in ${changedFiles} files.`)

async function replaceAsync(text, regex, replacer) {
  const matches = [...text.matchAll(regex)]
  if (!matches.length) return text
  let output = ''
  let cursor = 0
  for (const match of matches) {
    output += text.slice(cursor, match.index)
    output += await replacer(...match)
    cursor = match.index + match[0].length
  }
  output += text.slice(cursor)
  return output
}
