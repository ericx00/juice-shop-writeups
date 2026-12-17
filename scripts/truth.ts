/**
 * Read a Juice Shop checkout and write the answer key: every flaw Juice Shop marks in its own code,
 * with its official fix.
 *
 *   node scripts/truth.ts --source path/to/juice-shop --out data/truth.json
 */
import { readdirSync, readFileSync, statSync, writeFileSync, mkdirSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { parseArgs } from 'node:util'
import { buildFlaws, markersIn, type Marker } from '../lib/truth.ts'

const { values } = parseArgs({ options: { source: { type: 'string' }, out: { type: 'string', default: 'data/truth.json' }, commit: { type: 'string', default: '' } } })
const root = values.source
if (!root) throw new Error('--source is required')

const SKIP = new Set(['node_modules', '.git', 'dist', 'build', 'test', 'codefixes', 'i18n', 'cypress'])
const EXT = /\.(ts|js|sol|yml|yaml|tf|json|html)$/
const markers: Marker[] = []
const snippets = new Map<string, { file: string; range: [number, number] }[]>()

function walk(dir: string) {
  for (const name of readdirSync(dir)) {
    if (SKIP.has(name)) continue
    const p = join(dir, name)
    const st = statSync(p)
    if (st.isDirectory()) walk(p)
    else if (EXT.test(name) && st.size < 2_000_000) {
      const file = relative(root!, p).replace(/\\/g, '/')
      // The marker reader itself mentions the marker words, so skip it.
      if (file === 'lib/codingChallenges.ts') continue
      const found = markersIn(file, readFileSync(p, 'utf8'))
      markers.push(...found.markers)
      for (const [k, range] of found.snippets) snippets.set(k, [...(snippets.get(k) ?? []), { file, range }])
    }
  }
}
walk(root)

const fixDir = join(root, 'data/static/codefixes')
const codefixes = readdirSync(fixDir).map((name) => ({
  name,
  text: name.endsWith('.info.yml') ? readFileSync(join(fixDir, name), 'utf8') : undefined,
}))
const flaws = buildFlaws(markers, snippets, readFileSync(join(root, 'data/static/challenges.yml'), 'utf8'), codefixes)

mkdirSync(dirname(values.out!), { recursive: true })
writeFileSync(values.out!, JSON.stringify({ commit: values.commit, flaws }, null, 2) + '\n')
console.log(`${flaws.length} flaws (${flaws.reduce((n, f) => n + f.challenges.length, 0)} challenges) in ${new Set(flaws.flatMap((f) => f.locations.map((l) => l.file))).size} files; ${flaws.filter((f) => f.fixes.some((x) => x.explanation)).length} with an explained official fix`)
