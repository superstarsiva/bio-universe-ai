import { MicroscopeAnalyzer } from '@/components/microscope-analyzer';
import { isLocalAI } from '@/lib/local-ai';
import { isOnlinePreview } from '@/lib/preview-mode';
export const metadata = { title: 'Microscope Analysis — BioUniverse' };
export const dynamic = 'force-dynamic';
export default function MicroscopePage() {
  return (
    <main id="main" className="container analyzer-page">
      <div className="page-heading">
        <span className="eyebrow">
          <span className="status-dot" /> DISCOVER THE MICROSCOPIC
        </span>
        <h1>Microscope Analysis</h1>
        <p>
          Upload a microscopy image to explore visible biological structures
          <br className="desktop-break" /> and their possible interpretations.
        </p>
        <span className="prototype-note">
          Educational and research prototype.
        </span>
      </div>
      <MicroscopeAnalyzer
        localMode={isLocalAI()}
        previewMode={isOnlinePreview()}
      />
    </main>
  );
}
