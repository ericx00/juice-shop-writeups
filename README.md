# Juice Shop Write-ups

**Live site:** https://juice-shop-writeups.vercel.app

[OWASP Juice Shop](https://owasp.org/www-project-juice-shop/) is an app built to be insecure for training. For its coding challenges, its authors mark the vulnerable lines in the real source with comments, and ship the correct fix with an explanation for each one.

This project turns those markers into an answer key and writes up every marked flaw from the defender's side:

- **Where it is:** the file and line, linked at a pinned Juice Shop commit.
- **How it is fixed:** the official fix and its explanation, quoted from Juice Shop.
- **Who spots it:** which of four free scanners (Semgrep CE, CodeQL, Bearer CLI, Trivy) finds it.

There are no attack steps, payloads or challenge hints here, and nothing is attacked. The scanners only read the source code.

## How it works

| Part | What it does |
| --- | --- |
| `scripts/truth.ts` | Reads `vuln-code-snippet` markers, `data/static/challenges.yml` and the fixes in `data/static/codefixes/` at one commit, and writes `data/truth.json`. Challenges that mark exactly the same lines count as one flaw. |
| `lib/findings.ts` | Reads SARIF and Bearer JSON reports. Shared with [Security Swarm](https://github.com/ericx00/security-swarm). |
| `lib/score.ts` | A finding counts when it names the same file within 3 lines of a marked line. |
| `.github/workflows/scan.yml` | Runs the four scanners on a free GitHub runner, monthly and on demand, scores them and commits `data/results.json`. The commit redeploys the site on Vercel. |

There is no false-positive rate: Juice Shop only marks the flaws its coding challenges cover, so a finding on an unmarked line may still be real. Some marked flaws are missing controls, such as a rate limit, which no source scanner can point at.

## Run it

```bash
npm ci
git clone https://github.com/juice-shop/juice-shop ../juice-shop
git -C ../juice-shop checkout e8f71c9cd6d9d800c7eebe8880484cdd06fc75d4
npm run truth -- --source ../juice-shop --out data/truth.json --commit e8f71c9cd6d9d800c7eebe8880484cdd06fc75d4
# put semgrep.sarif, codeql.sarif, bearer.bearer.json and trivy.sarif in reports/
npm run score -- --truth data/truth.json --reports reports --out data/results.json
npm test && npm run dev
```

Or start **Scan Juice Shop** from the Actions tab. It costs nothing: the scans run on GitHub Actions and the site is a Next.js app on Vercel's free tier.

## Related

[Security Swarm](https://security-swarm.vercel.app) scores the same kind of free scanners on the OWASP Benchmark for Java, alone and combined.

## Licence

Code: MIT. Fix explanations and code links: OWASP Juice Shop, MIT licence, © Bjoern Kimminich and contributors. Each scanner keeps its own licence.
