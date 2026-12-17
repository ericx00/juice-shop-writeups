import { parse } from 'yaml'

/**
 * Juice Shop marks the vulnerable lines of its coding challenges in its own source with comments such as
 * `// vuln-code-snippet vuln-line unionSqlInjectionChallenge`. Those markers are the answer key here.
 */
export interface Marker {
  file: string
  line: number
  keys: string[]
}

export interface Location {
  file: string
  lines: number[]
  snippet: [number, number] | null
}

export interface Fix {
  challenge: string
  id: number
  file: string
  explanation: string
}

/**
 * One flaw in the code. Juice Shop sometimes ties several challenges to the same lines (three
 * log-in challenges share one SQL query), so challenges that mark exactly the same lines count
 * as one flaw here, and a flaw can span more than one file.
 */
export interface Flaw {
  id: string
  challenges: { key: string; name: string; difficulty: number }[]
  category: string
  mitigationUrl: string | null
  locations: Location[]
  fixes: Fix[]
}

const VULN = /vuln-code-snippet\s+vuln-line\s+((?:[A-Za-z0-9]+Challenge\s*)+)/
const START = /vuln-code-snippet\s+start\s+((?:[A-Za-z0-9]+Challenge\s*)+)/
const END = /vuln-code-snippet\s+end\s+((?:[A-Za-z0-9]+Challenge\s*)+)/

const keysOf = (m: RegExpExecArray) => m[1]!.trim().split(/\s+/)

/** Every vuln-line marker in one file, plus where each challenge's snippet starts and ends. */
export function markersIn(file: string, text: string) {
  const markers: Marker[] = []
  const snippets = new Map<string, [number, number]>()
  const open = new Map<string, number>()
  text.split('\n').forEach((line, i) => {
    const n = i + 1
    let m = VULN.exec(line)
    if (m) markers.push({ file, line: n, keys: keysOf(m) })
    m = START.exec(line)
    if (m) for (const k of keysOf(m)) open.set(k, n)
    m = END.exec(line)
    if (m) for (const k of keysOf(m)) if (open.has(k)) snippets.set(k, [open.get(k)!, n])
  })
  return { markers, snippets }
}

interface ChallengeYaml {
  key: string
  name: string
  category: string
  difficulty: number
  mitigationUrl?: string | null
}

/** The fix explanations. A few files are not strict YAML, so fall back to reading them by pattern. */
export function fixExplanations(text: string): Map<number, string> {
  try {
    const parsed = parse(text) as { fixes?: { id: number; explanation: string }[] }
    return new Map((parsed.fixes ?? []).map((f) => [f.id, String(f.explanation).trim()]))
  } catch {
    const out = new Map<number, string>()
    const body = text.split(/\nhints:/)[0] ?? ''
    for (const part of body.split(/\n\s*-\s*id:\s*/).slice(1)) {
      const m = /^(\d+)\s*\n\s*explanation:\s*["']?([\s\S]*?)["']?\s*$/.exec(part)
      if (m) out.set(Number(m[1]), m[2]!.replace(/\s*\n\s*/g, ' ').trim())
    }
    return out
  }
}

/**
 * Join the markers with each challenge's name, category and official fix. Only names, categories,
 * difficulty and fix explanations are kept: challenge descriptions and hints are left out, since this
 * project is about finding and fixing the code, not about attacking the app.
 */
export function buildFlaws(
  markers: Marker[],
  snippets: Map<string, { file: string; range: [number, number] }[]>,
  challengesYaml: string,
  codefixes: { name: string; text?: string }[],
): Flaw[] {
  const challenges = new Map((parse(challengesYaml) as ChallengeYaml[]).map((c) => [c.key, c]))
  const byKey = new Map<string, Marker[]>()
  for (const m of markers) for (const k of m.keys) byKey.set(k, [...(byKey.get(k) ?? []), m])

  const groups = new Map<string, { keys: string[]; locations: Location[] }>()
  for (const [key, list] of byKey) {
    if (!challenges.has(key)) continue
    const files = [...new Set(list.map((m) => m.file))].sort()
    const locations = files.map((file) => ({
      file,
      lines: [...new Set(list.filter((m) => m.file === file).map((m) => m.line))].sort((a, b) => a - b),
      snippet: snippets.get(key)?.find((s) => s.file === file)?.range ?? null,
    }))
    const sig = locations.map((l) => `${l.file}:${l.lines.join(',')}`).join('|')
    const g = groups.get(sig)
    if (g) g.keys.push(key)
    else groups.set(sig, { keys: [key], locations })
  }

  const flaws: Flaw[] = []
  for (const { keys, locations } of groups.values()) {
    keys.sort()
    const cs = keys.map((k) => challenges.get(k)!)
    const fixes: Fix[] = []
    for (const key of keys) {
      const correct = codefixes.find((f) => new RegExp(`^${key}_(\\d+)_correct\\.`).test(f.name))
      if (!correct) continue
      const id = Number(/_(\d+)_correct\./.exec(correct.name)![1])
      const info = codefixes.find((f) => f.name === `${key}.info.yml`)
      fixes.push({ challenge: key, id, file: correct.name, explanation: info?.text ? (fixExplanations(info.text).get(id) ?? '') : '' })
    }
    flaws.push({
      id: keys[0]!.replace(/Challenge$/, ''),
      challenges: cs.map((c) => ({ key: c.key, name: c.name, difficulty: c.difficulty })),
      category: cs[0]!.category,
      mitigationUrl: cs.find((c) => c.mitigationUrl)?.mitigationUrl ?? null,
      locations,
      fixes,
    })
  }
  return flaws.sort((a, b) => a.category.localeCompare(b.category) || a.id.localeCompare(b.id))
}
