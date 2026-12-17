import resultsJson from '@/data/results.json'
import truthJson from '@/data/truth.json'
import { JUICE_SHOP_REPO } from './site'
import { TOOLS } from './tools'
import type { Flaw } from './truth'

export interface ToolRow {
  id: string
  name: string
  version: string
  status: 'ok' | 'failed'
  reason: string
  findings: number
  onMarked: number
  caught: number
}

export interface ReadyResults {
  status: 'ready'
  generatedAt: string
  juiceShop: { repo: string; commit: string; flaws: number; challenges: number }
  tools: ToolRow[]
  found: Record<string, string[]>
  coverage: { atLeast: number; flaws: number }[]
}

export type Results = ReadyResults | { status: 'pending' }

export const results = resultsJson as unknown as Results
export const truth = truthJson as unknown as { commit: string; flaws: Flaw[] }

export function isReady(r: Results): r is ReadyResults {
  return r.status === 'ready'
}

export function toolName(id: string): string {
  return TOOLS.find((t) => t.id === id)?.name ?? id
}

export function okTools(r: ReadyResults): ToolRow[] {
  return r.tools.filter((t) => t.status === 'ok')
}

/** Flaws grouped by Juice Shop's own category, largest group first, names within a group alphabetical. */
export function byCategory(flaws: Flaw[]): [string, Flaw[]][] {
  const groups = new Map<string, Flaw[]>()
  for (const f of flaws) groups.set(f.category, [...(groups.get(f.category) ?? []), f])
  return [...groups.entries()]
    .map(([c, fs]) => [c, fs.sort((a, b) => title(a).localeCompare(title(b)))] as [string, Flaw[]])
    .sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]))
}

export function title(f: Flaw): string {
  return f.challenges.map((c) => c.name).join(', ')
}

export function anchor(f: Flaw): string {
  return `flaw-${f.id.replace(/[^A-Za-z0-9-]/g, '')}`
}

/** Link to the first marked line of a location in the pinned Juice Shop commit. */
export function lineUrl(commit: string, file: string, lines: number[]): string {
  const path = file.split('/').map(encodeURIComponent).join('/')
  const first = Math.min(...lines)
  const last = Math.max(...lines)
  return `${JUICE_SHOP_REPO}/blob/${commit}/${path}#L${first}${last > first ? `-L${last}` : ''}`
}

export function lineLabel(file: string, lines: number[]): string {
  const sorted = [...lines].sort((a, b) => a - b)
  return `${file}, line${sorted.length > 1 ? 's' : ''} ${sorted.join(', ')}`
}

export function categorySlug(c: string): string {
  return `cat-${c.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`
}

/** Only https links are rendered, so a changed answer key can't slip in another kind of link. */
export function safeUrl(u: string | null): string | null {
  return u && /^https:\/\/[^\s"'<>]+$/.test(u) ? u : null
}

/** Tools print their version in different shapes ("Version: 0.77.0", "bearer version 2.1.3, build …"); show just the number. */
export function shortVersion(v: string | undefined): string {
  if (!v) return ''
  const m = v.match(/\d+\.\d+(?:\.\d+)?/)
  return m ? m[0] : v.slice(0, 20)
}
