/** The free scanners run on Juice Shop, and the report file each writes. */
export interface ToolInfo {
  id: string
  name: string
  file: string
  about: string
  url: string
  licence: string
  ruleset: string
}

export const TOOLS: ToolInfo[] = [
  {
    id: 'semgrep',
    name: 'Semgrep CE',
    file: 'semgrep.sarif',
    about: 'Pattern and dataflow rules over the source code.',
    url: 'https://github.com/semgrep/semgrep',
    licence: 'LGPL-2.1 engine; Semgrep Rules License for the rules',
    ruleset: 'p/default, p/security-audit, p/nodejs, p/typescript, p/secrets and p/terraform',
  },
  {
    id: 'codeql',
    name: 'CodeQL',
    file: 'codeql.sarif',
    about: 'Taint tracking over a database of the JavaScript and TypeScript code.',
    url: 'https://codeql.github.com',
    licence: 'Free for open-source code and research',
    ruleset: 'javascript-security-extended',
  },
  {
    id: 'bearer',
    name: 'Bearer CLI',
    file: 'bearer.bearer.json',
    about: 'Rules focused on data security and the OWASP Top 10.',
    url: 'https://github.com/bearer/bearer',
    licence: 'Elastic License 2.0',
    ruleset: 'default rules',
  },
  {
    id: 'trivy',
    name: 'Trivy',
    file: 'trivy.sarif',
    about: 'Checks configuration files such as Terraform and Docker Compose, and looks for secrets.',
    url: 'https://github.com/aquasecurity/trivy',
    licence: 'Apache-2.0',
    ruleset: 'misconfiguration and secret scanners',
  },
]
