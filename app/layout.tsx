import type { Metadata, Viewport } from 'next'
import { headers } from 'next/headers'
import Link from 'next/link'
import { JUICE_SHOP_URL, REPO_URL, SITE_NAME, SWARM_URL } from '@/lib/site'
import { Nav } from './nav'
import './globals.css'

export const metadata: Metadata = {
  title: { default: `${SITE_NAME}: where OWASP Juice Shop's flaws live, and how they are fixed`, template: `%s | ${SITE_NAME}` },
  description:
    "Every flaw OWASP Juice Shop marks in its own code, with the line it sits on, the official fix and the free scanners that spot it. Defensive notes only: no exploit steps.",
}

export const viewport: Viewport = {
  colorScheme: 'light dark',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
    { media: '(prefers-color-scheme: dark)', color: '#151a1f' },
  ],
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // Reading headers makes every page render per request, which the CSP nonce requires.
  await headers()
  return (
    <html lang="en-KE">
      <body>
        <a className="skip-link" href="#main">
          Skip to main content
        </a>
        <header className="site-header">
          <div className="wrap">
            <Link className="brand" href="/">
              <svg width="28" height="28" viewBox="0 0 32 32" aria-hidden="true" focusable="false">
                <rect width="32" height="32" rx="7" fill="var(--accent)" />
                <path d="M9 9h14v4H9zM9 15h9v4H9zM9 21h11v4H9z" fill="var(--accent-text)" />
              </svg>
              {SITE_NAME}
            </Link>
            <Nav />
          </div>
        </header>
        <main id="main" className="wrap" tabIndex={-1}>
          {children}
        </main>
        <footer className="site-footer">
          <div className="wrap">
            <div>
              <p>
                <strong>Test target:</strong>{' '}
                <a href={JUICE_SHOP_URL} rel="noopener noreferrer">
                  OWASP Juice Shop
                </a>
                , an app built to be insecure for training. Only its source code is read; nothing is attacked.
              </p>
              <p>
                Built by Erick Muteti as a companion to{' '}
                <a href={SWARM_URL} rel="noopener noreferrer">
                  Security Swarm
                </a>
                . Code MIT licensed. Fix notes are quoted from Juice Shop (MIT).
              </p>
            </div>
            <ul className="footer-links" aria-label="Project links">
              <li>
                <a href={REPO_URL} rel="noopener noreferrer">
                  Source code
                </a>
              </li>
              <li>
                <Link href="/method">How it works</Link>
              </li>
              <li>
                <a href={`${REPO_URL}/actions/workflows/scan.yml`} rel="noopener noreferrer">
                  Scan runs
                </a>
              </li>
            </ul>
          </div>
        </footer>
      </body>
    </html>
  )
}
