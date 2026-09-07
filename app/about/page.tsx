import Link from 'next/link';
import { ArrowUpRight, Eye, Sparkles, Microscope } from 'lucide-react';
export const metadata = { title: 'About — BioUniverse' };
export default function About() {
  return (
    <main id="main" className="container about-page">
      <div className="page-heading">
        <span className="eyebrow">BIOLOGY, SEEN DIFFERENTLY</span>
        <h1>Built for a closer look.</h1>
        <p>
          BioUniverse explores how AI can assist biological-image
          <br className="desktop-break" /> understanding and scientific
          learning.
        </p>
      </div>
      <div className="about-intro">
        <h2>
          A little curiosity.
          <br />A new perspective.
        </h2>
        <div>
          <p>
            The microscopic world can feel complicated. We’re making it easier
            to explore, with observations in plain language and more detail when
            you want it.
          </p>
          <p>
            Start with BioAI to ask biology questions and explore ideas. Open
            Microscope Analysis from its sidebar to inspect visible structures
            in an image, with clear observations and room for uncertainty.
          </p>
          <Link href="/bioai" className="primary-button">
            Try BioAI <ArrowUpRight size={18} />
          </Link>
        </div>
      </div>
      <div className="steps">
        {[
          {
            icon: Eye,
            title: 'Observe before interpreting',
            text: 'What is visible and what it might mean are two different things. We keep that distinction clear.',
          },
          {
            icon: Sparkles,
            title: 'Uncertainty belongs in science',
            text: 'Similar structures can share an appearance. Unknown findings are valid, and confidence is never a diagnosis.',
          },
          {
            icon: Microscope,
            title: 'Your biology exploration space',
            text: 'BioAI and Microscope Analysis share one exploration space. Plant Analysis and X-Ray Analysis are coming soon.',
          },
        ].map(({ icon: Icon, title, text }) => (
          <article className="step" key={title}>
            <Icon color="#c1a0f4" />
            <h3>{title}</h3>
            <p>{text}</p>
          </article>
        ))}
      </div>
      <div className="about-limitations">
        <h2>A tool for exploration.</h2>
        <p>
          BioUniverse has not been clinically validated. Microscopy alone may
          not distinguish species, and image quality, staining, and preparation
          can change appearances. Use professional or laboratory confirmation
          for consequential decisions.
        </p>
        <p>
          When you analyze an image, it is sent to the AI service for
          processing. Please avoid including identifying or sensitive
          information in your image or sample details.
        </p>
      </div>
    </main>
  );
}
