'use client';
import {
  Component,
  lazy,
  Suspense,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { Pause, Play, ArrowDown } from 'lucide-react';
import { CellVisual } from './cell-visual';
const UniverseScene = lazy(() => import('./universe-scene'));
class SceneBoundary extends Component<
  { children: ReactNode; onFail: () => void },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onFail();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}
export function UniverseHero() {
  const host = useRef<HTMLDivElement>(null);
  const [supported, setSupported] = useState(false);
  const [ready, setReady] = useState(false);
  const [reduced, setReduced] = useState(true);
  const [paused, setPaused] = useState(false);
  const [visible, setVisible] = useState(true);
  const [small, setSmall] = useState(false);
  useEffect(() => {
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const mobile = matchMedia('(max-width: 700px)');
    const update = () => {
      setReduced(motion.matches);
      setSmall(mobile.matches);
    };
    update();
    motion.addEventListener('change', update);
    mobile.addEventListener('change', update);
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    const init = requestAnimationFrame(() => setSupported(Boolean(gl)));
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    const observer = new IntersectionObserver(
      ([entry]) => setVisible(entry.isIntersecting),
      { threshold: 0.05 },
    );
    if (host.current) observer.observe(host.current);
    return () => {
      cancelAnimationFrame(init);
      observer.disconnect();
      motion.removeEventListener('change', update);
      mobile.removeEventListener('change', update);
    };
  }, []);
  return (
    <>
      <div
        className={`universe-stage ${ready ? 'scene-ready' : ''}`}
        ref={host}
        aria-hidden="true"
      >
        <div className="universe-fallback">
          <CellVisual />
        </div>
        {supported && (
          <SceneBoundary
            onFail={() => {
              setSupported(false);
              setReady(false);
            }}
          >
            <Suspense fallback={null}>
              <UniverseScene
                active={!paused && !reduced && visible}
                small={small}
                onReady={() => setReady(true)}
                onLost={() => {
                  setSupported(false);
                  setReady(false);
                }}
              />
            </Suspense>
          </SceneBoundary>
        )}
      </div>
      <div className="universe-bottom container">
        <a href="#universe" className="scroll-cue">
          <ArrowDown size={15} />
          <span>SCROLL TO DISCOVER</span>
        </a>
        <span className="scene-caption">
          A LIVING UNIVERSE · ARTISTIC VISUALIZATION
        </span>
        {supported && !reduced && (
          <button
            className="motion-button"
            onClick={() => setPaused(!paused)}
            aria-label={
              paused ? 'Play scene animation' : 'Pause scene animation'
            }
          >
            {paused ? <Play size={14} /> : <Pause size={14} />}
            <span>{paused ? 'Resume motion' : 'Pause motion'}</span>
          </button>
        )}
      </div>
    </>
  );
}
