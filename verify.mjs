import fs from 'node:fs'
import path from 'node:path'

const dist = path.join(import.meta.dirname, 'dist')
const files = fs.readdirSync(dist).filter((f) => f.endsWith('.js'))

const relativeDynamic = []
const bareDynamic = []

for (const file of files) {
  const code = fs.readFileSync(path.join(dist, file), 'utf8')
  for (const match of code.matchAll(/import\s*\(\s*([^)]+)\s*\)/g)) {
    const spec = match[1].replace(/^[`'"]|[`'"]$/g, '')
    if (spec.startsWith('./') || spec.startsWith('../')) {
      relativeDynamic.push({ file, spec })
    } else if (spec.startsWith('@repro/')) {
      bareDynamic.push({ file, spec })
    }
  }
}

console.log('Built files:', files.join(', '))
console.log('')

if (relativeDynamic.length) {
  console.log('FAIL: Dynamic imports still use relative paths (bug present):')
  for (const { file, spec } of relativeDynamic) {
    console.log(`  ${file}: import("${spec}")`)
  }
  console.log('')
}

if (bareDynamic.length) {
  console.log('OK: Dynamic imports rewritten to bare specifiers:')
  for (const { file, spec } of bareDynamic) {
    console.log(`  ${file}: import("${spec}")`)
  }
  console.log('')
}

if (relativeDynamic.length === 0 && bareDynamic.length > 0) {
  console.log('PASS: All dynamic imports use @repro/* bare specifiers.')
  process.exit(0)
}

if (relativeDynamic.length > 0) {
  console.log('Expected: import("@repro/main") etc. (resolved via import map at runtime)')
  console.log('Actual:   import("./repro_main.js") etc. (relative URL resolution)')
  process.exit(1)
}

console.log('INCONCLUSIVE: No dynamic imports found in output.')
process.exit(1)
