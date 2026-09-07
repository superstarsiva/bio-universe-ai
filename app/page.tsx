import Link from 'next/link';
import {
  ArrowRight,
  ArrowUpRight,
  Microscope,
  Leaf,
  ScanLine,
  Sparkles,
  Upload,
  ScanEye,
  Layers,
  Check,
} from 'lucide-react';
import { UniverseHero } from '@/components/universe-hero';
const modules = [
  {
    title: 'BioAI',
    icon: Sparkles,
    description:
      'Your biology companion. Ask questions, follow your curiosity, and start a new discovery.',
    active: true,
    number: '01',
  },
  {
    title: 'Microscope Analysis',
    icon: Microscope,
    description:
      'A closer look at the unseen. Explore cells, microorganisms, and more from your microscopy images.',
    active: true,
    number: '02',
  },
  {
    title: 'Plant Analysis',
    icon: Leaf,
    description:
      'Discover the details in leaves, plant structures, and the botanical world.',
    number: '03',
  },
  {
    title: 'X-Ray Analysis',
    icon: ScanLine,
    description: 'A new perspective on biomedical imagery, assisted by AI.',
    number: '04',
  },
];
export default function Home() {
  return (
    <main id="main">
      <section className="cosmic-hero">
        <UniverseHero />
        <div className="container cosmic-content">
          <div className="hero-copy">
            <span className="eyebrow">
              <span className="status-dot" /> YOUR NEXT DISCOVERY AWAITS
            </span>
            <h1>
              Explore biology
              <br />
              through <span>AI.</span>
            </h1>
            <p className="hero-description">
              An entire universe. A little closer.
              <br />
              Ask, discover, and explore a living universe
              <br className="desktop-break" /> with your own biology AI
              companion.
            </p>
            <div className="hero-actions">
              <Link href="/bioai" className="primary-button">
                Try BioAI <ArrowUpRight size={19} />
              </Link>
              <a href="#universe" className="text-button">
                Explore BioUniverse <ArrowRight size={17} />
              </a>
            </div>
            <div className="hero-notes">
              <span>
                <span className="status-dot" /> Chat, learn, and explore with
                BioAI
              </span>
              <span>
                <Check size={14} /> No account needed
              </span>
            </div>
          </div>
        </div>
        <div className="organism-caption">
          <span className="caption-line" />
          <span>
            THE BEAUTY OF THE INVISIBLE
            <small>Life, at a different scale.</small>
          </span>
        </div>
      </section>
      <div className="trust-strip">
        <div className="container">
          <span>
            Small details. <strong>New perspectives.</strong>
          </span>
          <span>
            <ScanEye size={18} /> Observe first
          </span>
          <span>
            <Layers size={18} /> Explore possibilities
          </span>
          <span>
            <Sparkles size={18} /> Understand more
          </span>
        </div>
      </div>
      <section className="container section-space" id="universe">
        <div className="section-heading">
          <div>
            <span className="eyebrow">ONE PLATFORM. MANY POSSIBILITIES.</span>
            <h2>Your analysis universe.</h2>
          </div>
          <p>
            Start with a little curiosity.
            <br />
            There’s more on the horizon.
          </p>
        </div>
        <div className="module-grid">
          {modules.map(({ title, icon: Icon, description, active, number }) => (
            <article
              key={title}
              className={`module-card ${active ? 'active-module' : 'future-module'}`}
            >
              <div className="module-top">
                <span className="module-icon">
                  <Icon size={26} strokeWidth={1.4} />
                </span>
                <span className={`badge ${active ? 'available' : ''}`}>
                  {active && <span className="status-dot" />}
                  {active ? 'AVAILABLE NOW' : 'COMING SOON'}
                </span>
              </div>
              <span className="module-number">{number} / EXPLORE</span>
              <h3>{title}</h3>
              <p>{description}</p>
              {active ? (
                <Link
                  href={title === 'BioAI' ? '/bioai' : '/bioai?tool=microscope'}
                  className="module-action"
                >
                  {title === 'BioAI' ? 'Try BioAI' : 'Open Analyzer'}{' '}
                  <ArrowUpRight size={18} />
                </Link>
              ) : (
                <div className="module-action muted" aria-disabled="true">
                  On the horizon <span>↗</span>
                </div>
              )}
            </article>
          ))}
        </div>
      </section>
      <section className="container section-space">
        <div className="section-heading">
          <div>
            <span className="eyebrow">LESS COMPLEXITY. MORE DISCOVERY.</span>
            <h2>Your discovery starts here.</h2>
          </div>
          <p>
            No technical setup. No biology degree required.
            <br />
            Just an image and a little curiosity.
          </p>
        </div>
        <div className="steps">
          {[
            {
              icon: Upload,
              title: 'Follow your curiosity',
              text: 'Ask BioAI a biology question, or choose a discovery prompt.',
            },
            {
              icon: ScanEye,
              title: 'Make something click',
              text: 'Explore clear explanations, compare ideas, or try a quick quiz.',
            },
            {
              icon: Layers,
              title: 'Step into the microscope lab',
              text: 'Choose Microscope Analysis in the sidebar when you have an image to explore.',
            },
          ].map((step, i) => (
            <div className="step" key={step.title}>
              <div className="step-head">
                <step.icon size={23} />
                <span>0{i + 1}</span>
              </div>
              <h3>{step.title}</h3>
              <p>{step.text}</p>
            </div>
          ))}
        </div>
      </section>
      <section className="container invitation">
        <span className="eyebrow">CURIOSITY STARTS HERE</span>
        <h2>Your curiosity is the starting point.</h2>
        <Link href="/bioai" className="primary-button">
          Start your exploration <ArrowUpRight size={18} />
        </Link>
      </section>
    </main>
  );
}
