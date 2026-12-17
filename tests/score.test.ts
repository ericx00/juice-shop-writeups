import { describe, expect, it } from 'vitest'
import { coverage, byFlaw, hits, sameFile, scoreTool } from '@/lib/score.ts'
import { buildFlaws, fixExplanations, markersIn } from '@/lib/truth.ts'
import type { Finding } from '@/lib/findings.ts'

const src = `const a = 1
// vuln-code-snippet start loginAdminChallenge loginJimChallenge
models.sequelize.query(\`SELECT * FROM Users WHERE email = '\${req.body.email}'\`) // vuln-code-snippet vuln-line loginAdminChallenge loginJimChallenge
// vuln-code-snippet end loginAdminChallenge loginJimChallenge
`
const challenges = `- name: 'Login Admin'
  category: 'Injection'
  difficulty: 2
  key: loginAdminChallenge
  mitigationUrl: 'https://cheatsheetseries.owasp.org/'
- name: 'Login Jim'
  category: 'Injection'
  difficulty: 3
  key: loginJimChallenge
`
const fixes = [
  { name: 'loginAdminChallenge_2_correct.ts' },
  { name: 'loginAdminChallenge.info.yml', text: 'fixes:\n  - id: 2\n    explanation: "Use bound parameters."\n' },
]
const finding = (file: string, line: number): Finding => ({ tool: 't', ruleId: 'r', file, line, cwes: [], categories: [], message: '' })

describe('truth', () => {
  const { markers, snippets } = markersIn('routes/login.ts', src)
  const flaws = buildFlaws(markers, new Map([...snippets].map(([k, r]) => [k, [{ file: 'routes/login.ts', range: r }]])), challenges, fixes)

  it('reads markers and snippet ranges', () => {
    expect(markers).toEqual([{ file: 'routes/login.ts', line: 3, keys: ['loginAdminChallenge', 'loginJimChallenge'] }])
    expect(snippets.get('loginJimChallenge')).toEqual([2, 4])
  })
  it('merges challenges that mark the same lines into one flaw', () => {
    expect(flaws).toHaveLength(1)
    expect(flaws[0]!.challenges.map((c) => c.key)).toEqual(['loginAdminChallenge', 'loginJimChallenge'])
    expect(flaws[0]!.fixes[0]).toMatchObject({ id: 2, explanation: 'Use bound parameters.' })
  })
  it('reads fix explanations that are not strict YAML', () => {
    const loose = 'fixes:\n  - id: 1\n    explanation: "Eight characters and no "common" words.\nSecond line."\n  - id: 2\n    explanation: "Other."\nhints:\n  - "x"\n'
    expect(fixExplanations(loose).get(2)).toBe('Other.')
    expect(fixExplanations(loose).get(1)).toContain('Second line.')
  })
  it('scores a finding near the marked line, from any path root', () => {
    expect(sameFile('/src/juice-shop/routes/login.ts', 'routes/login.ts')).toBe(true)
    expect(sameFile('routes/xlogin.ts', 'routes/login.ts')).toBe(false)
    expect(hits(finding('juice/routes/login.ts', 5), flaws[0]!)).toBe(true)
    expect(hits(finding('routes/login.ts', 9), flaws[0]!)).toBe(false)
    const s = scoreTool('t', [finding('routes/login.ts', 3), finding('other.ts', 3)], flaws)
    expect(s).toMatchObject({ findings: 2, onMarked: 1, caught: ['loginAdmin'] })
    const found = byFlaw(flaws, [s])
    expect(coverage(flaws, found, 2)).toEqual([{ atLeast: 1, flaws: 1 }, { atLeast: 2, flaws: 0 }])
  })
})
