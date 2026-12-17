import type { Finding } from './findings.ts'
import type { Flaw } from './truth.ts'

/** Lines either side of a marked line that still count as pointing at it. Tools often report the call
 * a line or two away from where Juice Shop puts its marker. */
export const NEAR = 3

function parts(path: string): string[] {
  return path
    .replace(/^file:\/\//, '')
    .replace(/\\/g, '/')
    .split('/')
    .filter((p) => p && p !== '.')
}

/** Two paths name the same file when the shorter one is the tail of the longer one. Tools root paths
 * differently (juice-shop/routes/login.ts, /src/routes/login.ts, routes/login.ts). */
export function sameFile(a: string, b: string): boolean {
  const [x, y] = [parts(a), parts(b)]
  const [short, long] = x.length <= y.length ? [x, y] : [y, x]
  if (!short.length) return false
  return short.every((p, i) => long[long.length - short.length + i] === p)
}

export function hits(f: Finding, flaw: Flaw): boolean {
  return flaw.locations.some(
    (l) => sameFile(f.file, l.file) && l.lines.some((line) => Math.abs(f.line - line) <= NEAR),
  )
}

export interface ToolScore {
  tool: string
  findings: number
  /** Findings that point at one of the marked flaws. */
  onMarked: number
  caught: string[]
}

export function scoreTool(tool: string, findings: Finding[], flaws: Flaw[]): ToolScore {
  const caught = flaws.filter((fl) => findings.some((f) => hits(f, fl))).map((fl) => fl.id)
  const onMarked = findings.filter((f) => flaws.some((fl) => hits(f, fl))).length
  return { tool, findings: findings.length, onMarked, caught }
}

/** For each flaw, the tools that found it. */
export function byFlaw(flaws: Flaw[], scores: ToolScore[]): Record<string, string[]> {
  return Object.fromEntries(flaws.map((fl) => [fl.id, scores.filter((s) => s.caught.includes(fl.id)).map((s) => s.tool)]))
}

/** How many flaws were found by at least one tool, by at least two, and so on. */
export function coverage(flaws: Flaw[], found: Record<string, string[]>, toolCount: number) {
  return Array.from({ length: toolCount }, (_, i) => i + 1).map((k) => ({
    atLeast: k,
    flaws: flaws.filter((fl) => (found[fl.id]?.length ?? 0) >= k).length,
  }))
}
