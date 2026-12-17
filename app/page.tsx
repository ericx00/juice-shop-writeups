import Link from 'next/link'
import {
  anchor,
  byCategory,
  categorySlug,
  isReady,
  lineLabel,
  lineUrl,
  okTools,
  results,
  safeUrl,
  shortVersion,
  title,
  toolName,
  truth,
  type ReadyResults,
} from '@/lib/results'
import { JUICE_SHOP_URL, REPO_URL, SWARM_URL } from '@/lib/site'
import type { Flaw } from '@/lib/truth'

const ready = isReady(results) ? results : null

function pct(n: number, of: number): string {
  return of ? `${Math.round((100 * n) / of)}%` : '0%'
}

function Lead({ r, total }: { r: ReadyResults | null; total: number }) {
  if (!r) {
    return (
      <div className="paused" role="status">
        <h3>The first scan has not finished yet</h3>
        <p>
          The flaws below come straight from Juice Shop&apos;s source. Which scanners find each one fills in once the
          first scan in GitHub Actions finishes.
        </p>
        <p>
          <a href={`${REPO_URL}/actions/workflows/scan.yml`} rel="noopener noreferrer">
            See the scan runs
          </a>
        </p>
      </div>
    )
  }
  const any = r.coverage.find((c) => c.atLeast === 1)?.flaws ?? 0
  const two = r.coverage.find((c) => c.atLeast === 2)?.flaws ?? 0
  const tools = okTools(r)
  const best = [...tools].sort((a, b) => b.caught - a.caught)[0]
  return (
    <>
      <p className="lead">
        Together, {tools.length} free scanners found <strong>{any} of {total}</strong> flaws ({pct(any, total)}).
        {best ? ` The best on its own, ${best.name}, found ${best.caught}.` : ''} The other {total - any} needed a
        person reading the code.
      </p>
      <dl className="stats">
        <div>
          <dt>Flaws marked in the code</dt>
          <dd>
            <span className="num">{total}</span>
          </dd>
        </div>
        <div>
          <dt>Found by any scanner</dt>
          <dd>
            <span className="num">{any}</span>
          </dd>
        </div>
        <div>
          <dt>Found by two or more</dt>
          <dd>
            <span className="num">{two}</span>
          </dd>
        </div>
        <div>
          <dt>Missed by all</dt>
          <dd>
            <span className="num">{total - any}</span>
          </dd>
        </div>
      </dl>
    </>
  )
}

function ToolTable({ r, total }: { r: ReadyResults; total: number }) {
  return (
    <section className="section" aria-labelledby="tools-h">
      <h2 id="tools-h">The scanners</h2>
      <p>
        A finding counts when it names the same file within three lines of a marked line. Findings on other lines are
        not all wrong: Juice Shop only marks the flaws its coding challenges cover.
      </p>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th scope="col">Scanner</th>
              <th scope="col" className="num">
                Flaws found
              </th>
              <th scope="col" className="num">
                Findings in all
              </th>
              <th scope="col" className="num">
                On marked lines
              </th>
            </tr>
          </thead>
          <tbody>
            {[...r.tools]
              .sort((a, b) => b.caught - a.caught)
              .map((t) => (
                <tr key={t.id}>
                  <th scope="row">
                    {t.name}
                    <span className="small muted"> {shortVersion(t.version)}</span>
                  </th>
                  {t.status === 'ok' ? (
                    <>
                      <td className="num">
                        {t.caught} of {total}
                      </td>
                      <td className="num">{t.findings.toLocaleString('en-KE')}</td>
                      <td className="num">{t.onMarked.toLocaleString('en-KE')}</td>
                    </>
                  ) : (
                    <td colSpan={3}>
                      <span className="badge bad">Did not run</span> <span className="small">{t.reason}</span>
                    </td>
                  )}
                </tr>
              ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}

function FoundBy({ r, flaw }: { r: ReadyResults | null; flaw: Flaw }) {
  if (!r) return <span className="badge idle">Not scanned yet</span>
  const tools = r.found[flaw.id] ?? []
  if (!tools.length) return <span className="badge bad">Missed by every scanner</span>
  return (
    <ul className="chips" aria-label="Found by">
      {tools.map((t) => (
        <li key={t} className="badge ok">
          {toolName(t)}
        </li>
      ))}
    </ul>
  )
}

function FlawCard({ flaw, r }: { flaw: Flaw; r: ReadyResults | null }) {
  const mitigation = safeUrl(flaw.mitigationUrl)
  const level = Math.max(...flaw.challenges.map((c) => c.difficulty))
  return (
    <article className="card flaw" id={anchor(flaw)} aria-labelledby={`${anchor(flaw)}-h`}>
      <div className="card-head">
        <h4 id={`${anchor(flaw)}-h`} className="card-title">
          {title(flaw)}
        </h4>
        <span className="small muted">Difficulty {level} of 6</span>
      </div>
      <dl className="flaw-facts">
        <div>
          <dt>Where</dt>
          <dd>
            <ul className="plain">
              {flaw.locations.map((l) => (
                <li key={l.file}>
                  <a className="mono" href={lineUrl(truth.commit, l.file, l.lines)} rel="noopener noreferrer">
                    {lineLabel(l.file, l.lines)}
                  </a>
                </li>
              ))}
            </ul>
          </dd>
        </div>
        <div>
          <dt>Found by</dt>
          <dd>
            <FoundBy r={r} flaw={flaw} />
          </dd>
        </div>
      </dl>
      {flaw.fixes.map((fx) => (
        <div key={`${fx.challenge}-${fx.id}`} className="fix">
          <p className="fix-label">
            The fix{flaw.fixes.length > 1 ? ` for ${flaw.challenges.find((c) => c.key === fx.challenge)?.name ?? ''}` : ''}
          </p>
          <blockquote>
            <p>{fx.explanation}</p>
          </blockquote>
          <p className="small">
            <a
              href={`https://github.com/juice-shop/juice-shop/blob/${truth.commit}/data/static/codefixes/${encodeURIComponent(fx.file)}`}
              rel="noopener noreferrer"
            >
              See the fixed code
            </a>
          </p>
        </div>
      ))}
      {mitigation ? (
        <p className="small">
          <a href={mitigation} rel="noopener noreferrer">
            Prevention guide for {flaw.category.toLowerCase()}
          </a>
        </p>
      ) : null}
    </article>
  )
}

export default function Home() {
  const flaws = truth.flaws
  const groups = byCategory(flaws)
  return (
    <>
      <section className="hero">
        <p className="eyebrow">Defensive write-ups</p>
        <h1>Where OWASP Juice Shop&apos;s flaws live, and how they are fixed</h1>
        <p>
          <a href={JUICE_SHOP_URL} rel="noopener noreferrer">
            Juice Shop
          </a>{' '}
          is an app built to be insecure for training. It marks the exact lines behind {flaws.length} of its flaws in
          its own code. Each one below has that line, the official fix, and which free scanners spot it. There are no
          attack steps here: this is the reviewer&apos;s side.
        </p>
      </section>

      <Lead r={ready} total={flaws.length} />

      {ready ? <ToolTable r={ready} total={flaws.length} /> : null}

      <section className="section" aria-labelledby="flaws-h">
        <h2 id="flaws-h">The flaws, by kind</h2>
        <nav aria-label="Kinds of flaw">
          <ul className="toc">
            {groups.map(([cat, fs]) => (
              <li key={cat}>
                <a href={`#${categorySlug(cat)}`}>
                  {cat} <span className="muted">({fs.length})</span>
                </a>
              </li>
            ))}
          </ul>
        </nav>
        {groups.map(([cat, fs]) => (
          <section key={cat} className="section-tight" aria-labelledby={categorySlug(cat)}>
            <h3 id={categorySlug(cat)} className="group-h">
              {cat}
              {ready ? (
                <span className="small muted">
                  {' '}
                  {fs.filter((f) => (ready.found[f.id] ?? []).length > 0).length} of {fs.length} found by a scanner
                </span>
              ) : null}
            </h3>
            <div className="stack">
              {fs.map((f) => (
                <FlawCard key={f.id} flaw={f} r={ready} />
              ))}
            </div>
          </section>
        ))}
      </section>

      <section className="section" aria-labelledby="next-h">
        <h2 id="next-h">Where this goes next</h2>
        <p>
          The same scanners run on the OWASP Benchmark in{' '}
          <a href={SWARM_URL} rel="noopener noreferrer">
            Security Swarm
          </a>
          , which tests whether combining them beats the best one alone. Read{' '}
          <Link href="/method">how the answer key and the scoring work</Link>.
        </p>
      </section>
    </>
  )
}
