/**
 * Score scanner reports against the flaws Juice Shop marks in its own code.
 *
 *   node scripts/score.ts --truth data/truth.json --reports reports/ --out data/results.json
 *
 * The reports folder holds <tool>.sarif or <tool>.bearer.json, and optionally <tool>.version.txt.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { parseArgs } from 'node:util'
import { parseReport } from '../lib/findings.ts'
import { byFlaw, coverage, scoreTool, type ToolScore } from '../lib/score.ts'
import { TOOLS } from '../lib/tools.ts'
import type { Flaw } from '../lib/truth.ts'

const { values } = parseArgs({
  options: {
    truth: { type: 'string', default: 'data/truth.json' },
    reports: { type: 'string', default: 'reports' },
    out: { type: 'string', default: 'data/results.json' },
  },
})

const truth = JSON.parse(readFileSync(values.truth!, 'utf8')) as { commit: string; flaws: Flaw[] }
const scores: ToolScore[] = []
const rows = []
for (const t of TOOLS) {
  const path = join(values.reports!, t.file)
  const vpath = join(values.reports!, `${t.id}.version.txt`)
  const version = existsSync(vpath) ? readFileSync(vpath, 'utf8').trim().split('\n')[0]!.slice(0, 80) : 'unknown'
  if (!existsSync(path)) {
    rows.push({ ...t, version, status: 'failed' as const, reason: 'no report', findings: 0, onMarked: 0, caught: [] as string[] })
    continue
  }
  try {
    const s = scoreTool(t.id, parseReport(t.file, readFileSync(path, 'utf8'), t.id), truth.flaws)
    scores.push(s)
    rows.push({ ...t, version, status: 'ok' as const, reason: '', ...s })
    console.log(`${t.id}: ${s.findings} findings, ${s.onMarked} on marked lines, ${s.caught.length} of ${truth.flaws.length} flaws`)
  } catch (err) {
    rows.push({ ...t, version, status: 'failed' as const, reason: String((err as Error).message).slice(0, 200), findings: 0, onMarked: 0, caught: [] as string[] })
  }
}
if (scores.length === 0) {
  console.error('no report could be read')
  process.exit(1)
}

const found = byFlaw(truth.flaws, scores)
const results = {
  status: 'ready',
  generatedAt: new Date().toISOString(),
  juiceShop: { repo: 'https://github.com/juice-shop/juice-shop', commit: truth.commit, flaws: truth.flaws.length, challenges: truth.flaws.reduce((n, f) => n + f.challenges.length, 0) },
  tools: rows.map(({ caught, ...r }) => ({ ...r, caught: caught.length })),
  found,
  coverage: coverage(truth.flaws, found, scores.length),
}
mkdirSync(dirname(values.out!), { recursive: true })
writeFileSync(values.out!, JSON.stringify(results, null, 2) + '\n')
console.log(`wrote ${values.out}; found by any tool: ${results.coverage[0]?.flaws ?? 0} of ${truth.flaws.length}`)
