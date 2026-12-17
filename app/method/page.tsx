import type { Metadata } from 'next'
import { NEAR } from '@/lib/score'
import { isReady, results, truth } from '@/lib/results'
import { JUICE_SHOP_REPO, REPO_URL, SWARM_URL } from '@/lib/site'
import { TOOLS } from '@/lib/tools'

export const metadata: Metadata = { title: 'How it works' }

export default function Method() {
  const r = isReady(results) ? results : null
  const challenges = truth.flaws.reduce((n, f) => n + f.challenges.length, 0)
  const files = new Set(truth.flaws.flatMap((f) => f.locations.map((l) => l.file))).size
  return (
    <article className="prose">
      <h1>How it works</h1>

      <h2>The answer key comes from Juice Shop itself</h2>
      <p>
        Juice Shop&apos;s coding challenges ask you to spot the vulnerable line and pick the right fix. To make that
        work, its authors put a comment on each vulnerable line in the real source, such as{' '}
        <code>vuln-code-snippet vuln-line</code>, and ship the correct fix with an explanation for each one. This
        project reads those markers and fixes at one pinned commit,{' '}
        <a href={`${JUICE_SHOP_REPO}/tree/${truth.commit}`} rel="noopener noreferrer">
          <code>{truth.commit.slice(0, 7)}</code>
        </a>
        , so nobody (me included) decides what counts as a flaw.
      </p>
      <p>
        That gives {challenges} challenges in {files} files. When several challenges mark exactly the same lines, such as
        log-in challenges that share one database query, they count as one flaw, which leaves {truth.flaws.length}.
        Challenge descriptions and hints are left out on purpose: this site shows where flaws are and how they are
        fixed, not how to use them.
      </p>

      <h2>How a finding is matched</h2>
      <p>
        A scanner finds a flaw when one of its findings names the same file and a line within {NEAR} lines of a marked
        line. Tools often point at a call a line or two from where Juice Shop puts its comment, so an exact match would
        be unfair to them. File paths match when one is the tail of the other, because each tool roots paths
        differently.
      </p>
      <p>
        There is no false-positive rate here. Juice Shop only marks the flaws its coding challenges cover, and the app
        has more than that, so a finding on an unmarked line may still be real. The table shows how many findings land
        on marked lines only as a rough guide to how much noise each tool makes.
      </p>

      <h2>The scanners</h2>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th scope="col">Scanner</th>
              <th scope="col">Rules used</th>
              <th scope="col">Licence</th>
            </tr>
          </thead>
          <tbody>
            {TOOLS.map((t) => (
              <tr key={t.id}>
                <th scope="row">
                  <a href={t.url} rel="noopener noreferrer">
                    {t.name}
                  </a>
                  <span className="small muted"> {t.about}</span>
                </th>
                <td>{t.ruleset}</td>
                <td>{t.licence}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p>
        All four run in GitHub Actions on a free runner, once a month and on demand. They only read the source code:
        Juice Shop is never started, and nothing is sent to any live site.{' '}
        {r ? `The last run finished on ${new Date(r.generatedAt).toLocaleDateString('en-KE', { dateStyle: 'long', timeZone: 'Africa/Nairobi' })}.` : ''}{' '}
        <a href={`${REPO_URL}/actions/workflows/scan.yml`} rel="noopener noreferrer">
          See every run
        </a>
        .
      </p>

      <h2>Limits</h2>
      <ul>
        <li>
          The markers cover the coding challenges, not every flaw in Juice Shop. A scanner can only be measured on what
          is marked.
        </li>
        <li>Juice Shop is a small Node.js and Angular app. Results on it say little about other languages.</li>
        <li>
          Some flaws are about missing controls (a missing rate limit, a weak password rule). No source scanner can point at a
          line that is not there, so those are expected misses.
        </li>
        <li>Each scanner runs with free, public rules. Paid rule sets may do better.</li>
      </ul>

      <h2>How it ties to Security Swarm</h2>
      <p>
        <a href={SWARM_URL} rel="noopener noreferrer">
          Security Swarm
        </a>{' '}
        scores free scanners on the OWASP Benchmark for Java, where every test case is labelled safe or vulnerable, and
        tests whether combining them beats the best one. Juice Shop adds a second, very different codebase, written in
        TypeScript, with its flaws marked by its own authors. Both use the same report reader.
      </p>
    </article>
  )
}
