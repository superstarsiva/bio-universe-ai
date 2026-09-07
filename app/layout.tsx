import type { Metadata } from 'next';
import Link from 'next/link';
import { Orbit, ArrowUpRight } from 'lucide-react';
import './globals.css';
import { SiteChrome } from '@/components/site-chrome';
export const metadata: Metadata = {
  title: 'BioUniverse — Explore biology through AI',
  icons: { icon: '/favicon.svg' },
  description:
    'Explore visible biological structures in microscopy images with AI-assisted observations and possible interpretations.',
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body>
        <a className="skip-link" href="#main">
          Skip to content
        </a>
        <SiteChrome>
          <header className="site-header">
            <nav className="container nav" aria-label="Main navigation">
              <Link className="brand" href="/">
                <Orbit size={29} strokeWidth={1.5} />
                <span>
                  BIO<span>UNIVERSE</span>
                </span>
              </Link>
              <div className="nav-links">
                <Link href="/">Home</Link>
                <Link href="/bioai">BioAI</Link>
                <Link href="/about">About</Link>
                <span className="nav-future">
                  EXPLORER MODE <span className="mini-badge">BETA</span>
                </span>
              </div>
              <Link className="nav-cta" href="/bioai">
                Try BioAI <ArrowUpRight size={16} />
              </Link>
            </nav>
          </header>
        </SiteChrome>
        {children}
        <SiteChrome>
          <footer className="container footer">
            <div className="footer-top">
              <Link className="brand" href="/">
                <Orbit size={24} />
                <span>
                  BIO<span>UNIVERSE</span>
                </span>
              </Link>
              <span>Biology, seen differently.</span>
              <Link href="/about">
                About the project <ArrowUpRight size={14} />
              </Link>
            </div>
            <div className="footer-bottom">
              <p>
                BioUniverse is an educational and research prototype.
                AI-generated image interpretations are not clinical diagnoses
                and should not replace professional or laboratory confirmation.
              </p>
              <span>© {new Date().getFullYear()} BioUniverse</span>
            </div>
          </footer>
        </SiteChrome>
      </body>
    </html>
  );
}
