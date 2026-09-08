'use client';
/* Local object URLs are decoded and resized before upload; a remote image optimizer cannot access them. */
/* oxlint-disable next/no-img-element */
import { useEffect, useRef, useState, useCallback } from 'react';
import Link from 'next/link';
import {
  Upload,
  ImagePlus,
  Microscope,
  ArrowRight,
  RotateCcw,
  Trash2,
  ShieldCheck,
  ScanEye,
  Check,
  Info,
} from 'lucide-react';
import {
  Accordion,
  AccordionItem,
  AccordionTrigger,
  AccordionContent,
} from '@/components/ui/accordion';
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from '@/components/ui/select';
import { prepareImage } from '@/lib/image-utils';
import {
  analysisSchema,
  contextSchema,
  contextOptions,
  type Analysis,
  type ImageContext,
} from '@/lib/microscope-schema';
const messages = [
  'Preparing your microscopy image…',
  'Examining visible structures…',
  'Looking at shapes and staining…',
  'Comparing biological characteristics…',
  'Preparing your analysis…',
];
type Selected = {
  file: File;
  preview: string;
  width: number;
  height: number;
  name: string;
};
type Phase =
  | 'idle'
  | 'preparing'
  | 'image_selected'
  | 'analyzing'
  | 'success'
  | 'error'
  | 'poor_image'
  | 'unsupported_image';
export function MicroscopeAnalyzer({
  localMode = false,
  previewMode = false,
}: {
  localMode?: boolean;
  previewMode?: boolean;
}) {
  const [selected, setSelected] = useState<Selected | null>(null);
  const [phase, setPhase] = useState<Phase>('idle');
  const [context, setContext] = useState<ImageContext>(() =>
    contextSchema.parse({}),
  );
  const [result, setResult] = useState<Analysis | null>(null);
  const [error, setError] = useState('');
  const [dragging, setDragging] = useState(false);
  const [step, setStep] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const resultHeading = useRef<HTMLHeadingElement>(null);
  const sequence = useRef(0);
  const controller = useRef<AbortController | null>(null);
  const busy = useRef(false);
  const preview = useRef<string | null>(null);
  const isBusy = phase === 'analyzing' || phase === 'preparing';
  useEffect(
    () => () => {
      sequence.current++;
      controller.current?.abort();
      if (preview.current) URL.revokeObjectURL(preview.current);
    },
    [],
  );
  useEffect(() => {
    if (phase !== 'analyzing') return;
    const timer = setInterval(
      () => setStep((value) => Math.min(value + 1, messages.length - 1)),
      6500,
    );
    return () => clearInterval(timer);
  }, [phase]);
  useEffect(() => {
    if (result) resultHeading.current?.focus();
  }, [result]);
  const reset = useCallback(() => {
    sequence.current++;
    controller.current?.abort();
    busy.current = false;
    if (preview.current) URL.revokeObjectURL(preview.current);
    preview.current = null;
    setSelected(null);
    setResult(null);
    setError('');
    setContext(contextSchema.parse({}));
    setPhase('idle');
    if (input.current) input.current.value = '';
  }, []);
  async function choose(file?: File) {
    if (!file || busy.current) return;
    const current = ++sequence.current;
    setResult(null);
    setError('');
    setPhase('preparing');
    busy.current = true;
    if (preview.current) URL.revokeObjectURL(preview.current);
    preview.current = null;
    setSelected(null);
    try {
      const prepared = await prepareImage(file);
      if (current !== sequence.current) {
        URL.revokeObjectURL(prepared.preview);
        return;
      }
      preview.current = prepared.preview;
      setSelected({ ...prepared, name: file.name });
      setPhase('image_selected');
    } catch (e) {
      if (current === sequence.current) {
        setError(
          e instanceof Error
            ? e.message
            : "We couldn't read this image. Please try another file.",
        );
        setPhase('error');
      }
    } finally {
      if (current === sequence.current) busy.current = false;
      if (input.current) input.current.value = '';
    }
  }
  async function analyze() {
    if (previewMode) return;
    if (!selected || busy.current) return;
    busy.current = true;
    const current = ++sequence.current;
    const abort = new AbortController();
    controller.current = abort;
    setResult(null);
    setError('');
    setStep(0);
    setPhase('analyzing');
    const timeout = setTimeout(() => abort.abort(), 310000);
    try {
      const form = new FormData();
      form.append('image', selected.file);
      form.append('context', JSON.stringify(context));
      const response = await fetch('/api/microscope-analysis', {
        method: 'POST',
        body: form,
        signal: abort.signal,
      });
      const data = await response.json();
      if (!response.ok)
        throw new Error(
          data &&
            typeof data === 'object' &&
            'error' in data &&
            typeof data.error === 'string'
            ? data.error
            : 'Analysis is unavailable. Please try again.',
        );
      const parsed = analysisSchema.parse(data);
      if (current !== sequence.current) return;
      setResult(parsed);
      setPhase(parsed.status);
    } catch (e) {
      if (current === sequence.current) {
        setError(
          abort.signal.aborted
            ? 'This analysis took longer than expected. Please try again.'
            : e instanceof Error && e.name === 'Error'
              ? e.message
              : "BioUniverse couldn't complete the analysis. Please try again.",
        );
        setPhase('error');
      }
    } finally {
      clearTimeout(timeout);
      if (current === sequence.current) busy.current = false;
    }
  }
  // Expose the same visible result through the optional browser agent interface.
  const live = useRef({ phase, result });
  useEffect(() => {
    live.current = { phase, result };
  }, [phase, result]);
  useEffect(() => {
    type Context = {
      registerTool: (
        tool: {
          name: string;
          description: string;
          inputSchema: object;
          annotations: object;
          execute: (input: unknown) => unknown;
        },
        options: { signal: AbortSignal },
      ) => void | Promise<void>;
    };
    const registry = (document as Document & { modelContext?: Context })
      .modelContext;
    if (!registry) return;
    const lifecycle = new AbortController();
    try {
      void Promise.resolve(
        registry.registerTool(
          {
            name: 'read_microscopy_analysis',
            description:
              'Read the current microscopy analysis status and visible findings. Does not upload an image or start analysis.',
            inputSchema: {
              type: 'object',
              properties: {},
              additionalProperties: false,
            },
            annotations: { readOnlyHint: true, untrustedContentHint: true },
            execute(args) {
              if (
                !args ||
                typeof args !== 'object' ||
                Array.isArray(args) ||
                Object.keys(args).length
              )
                throw new Error('Expected an empty object');
              return live.current;
            },
          },
          { signal: lifecycle.signal },
        ),
      ).catch(() => {});
    } catch {
      /* Browsers without WebMCP still support the full UI. */
    }
    return () => lifecycle.abort();
  }, []);
  return (
    <div className="analyzer-workspace">
      <div className="workflow-steps" aria-label="Analysis steps">
        <span className="current">
          <b>01</b> Upload image
        </span>
        <i />
        <span className={selected ? 'current' : ''}>
          <b>02</b> Take a closer look
        </span>
        <i />
        <span className={result ? 'current' : ''}>
          <b>03</b> Explore findings
        </span>
      </div>
      <div className={`analysis-layout ${result ? 'has-results' : ''}`}>
        <section className="upload-panel">
          <div className="panel-title">
            <div>
              <Microscope size={19} />
              <h2>Your microscopy image</h2>
            </div>
            <span>JPG · PNG · WEBP</span>
          </div>
          <input
            ref={input}
            className="sr-only"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => void choose(e.target.files?.[0])}
            aria-label="Choose microscopy image"
            disabled={isBusy}
          />
          {!selected ? (
            <button
              className={`dropzone ${dragging ? 'dragging' : ''}`}
              disabled={isBusy}
              onClick={() => input.current?.click()}
              onDragOver={(e) => {
                e.preventDefault();
                if (!isBusy) setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragging(false);
                if (e.dataTransfer.files.length > 1) {
                  setError('Please choose one image at a time.');
                  return;
                }
                void choose(e.dataTransfer.files[0]);
              }}
            >
              <span className="upload-symbol">
                <ImagePlus size={33} strokeWidth={1.3} />
              </span>
              <strong>
                {phase === 'preparing'
                  ? 'Preparing your image…'
                  : 'Upload a microscopy image'}
              </strong>
              <span>Drag and drop your image here, or click to choose</span>
              <span className="file-rule">
                JPG, JPEG, PNG, or WEBP · Up to 15 MB
              </span>
              <span className="choose-label">
                <Upload size={16} /> Choose image
              </span>
            </button>
          ) : (
            <>
              <div
                className={`image-viewer ${phase === 'analyzing' ? 'scanning' : ''}`}
              >
                <img
                  src={selected.preview}
                  alt="Your uploaded microscopy sample"
                />
                {phase === 'analyzing' && <div className="scan-line" />}
              </div>
              <div className="image-info">
                <div>
                  <strong title={selected.name}>{selected.name}</strong>
                  <span>
                    {selected.width} × {selected.height} pixels
                  </span>
                </div>
                <div className="image-actions">
                  <button
                    disabled={isBusy}
                    onClick={() => input.current?.click()}
                  >
                    <RotateCcw size={15} /> Replace
                  </button>
                  <button
                    disabled={isBusy}
                    onClick={reset}
                    aria-label="Remove image"
                  >
                    <Trash2 size={17} />
                  </button>
                </div>
              </div>
            </>
          )}
          <div className="privacy-note">
            <ShieldCheck size={16} />
            <p>
              {previewMode
                ? 'Online preview: you can preview your image here. Live analysis runs only on the creator’s laptop; your image is not submitted.'
                : localMode
                  ? 'Local AI · Your image is analyzed on this computer. No API credits are used. The first analysis may take a few minutes.'
                  : 'Your image is sent to the AI service when you select Analyze Image. Avoid including identifying information.'}
            </p>
          </div>
          {!result && (
            <>
              <Accordion className="context-accordion">
                <AccordionItem value="context">
                  <AccordionTrigger disabled={isBusy || !selected}>
                    Add image details{' '}
                    <span className="optional">(optional)</span>
                  </AccordionTrigger>
                  <AccordionContent>
                    <p className="context-help">
                      These details can help BioUniverse interpret the image
                      more accurately. It’s fine if you don’t know.
                    </p>
                    <div className="context-grid">
                      {(
                        Object.keys(contextOptions) as Array<
                          keyof typeof contextOptions
                        >
                      ).map((key) => (
                        <div className="context-field" key={key}>
                          <label id={`${key}-label`}>
                            {key === 'microscopyType'
                              ? 'Microscopy type'
                              : key === 'stainingMethod'
                                ? 'Staining method'
                                : 'Magnification'}
                          </label>
                          <Select
                            value={context[key]}
                            onValueChange={(value) =>
                              setContext((prev) => ({
                                ...prev,
                                [key]: value || "I don't know",
                              }))
                            }
                            disabled={isBusy}
                          >
                            <SelectTrigger aria-labelledby={`${key}-label`}>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {contextOptions[key].map((value) => (
                                <SelectItem value={value} key={value}>
                                  {value}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      ))}
                      <div className="context-field wide">
                        <label htmlFor="sample-info">Sample information</label>
                        <textarea
                          id="sample-info"
                          maxLength={500}
                          disabled={isBusy}
                          value={context.sampleInformation}
                          onChange={(e) =>
                            setContext((prev) => ({
                              ...prev,
                              sampleInformation: e.target.value,
                            }))
                          }
                          placeholder="Example: blood smear, bacterial culture, tissue section, water sample…"
                          rows={3}
                        />
                        <span className="character-count">
                          {context.sampleInformation.length}/500
                        </span>
                      </div>
                    </div>
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
              {phase === 'analyzing' ? (
                <output className="analysis-loading" aria-live="polite">
                  <span className="loading-orbit">
                    <ScanEye size={24} />
                  </span>
                  <div>
                    <strong>{messages[step]}</strong>
                    <p>This may take a moment. Your image stays right here.</p>
                  </div>
                  <div className="loading-progress" />
                </output>
              ) : (
                <button
                  className="primary-button analyze-button"
                  disabled={previewMode || !selected || isBusy}
                  onClick={() => void analyze()}
                >
                  Analyze Image <ArrowRight size={18} />
                </button>
              )}
            </>
          )}
          {error && (
            <div className="friendly-error" role="alert">
              <Info size={19} />
              <p>{error}</p>
            </div>
          )}
        </section>
        {result ? (
          <section className="results-panel">
            <span className="eyebrow">
              <Check size={14} />
              {result.status === 'success'
                ? 'ANALYSIS COMPLETE'
                : 'IMAGE REVIEW COMPLETE'}
            </span>
            <h2 tabIndex={-1} ref={resultHeading} className="result-summary">
              {result.overallSummary}
            </h2>
            <div className="quality">
              <span>
                Image quality{' '}
                <b className={`confidence ${result.imageQuality.rating}`}>
                  {result.imageQuality.rating}
                </b>
              </span>
              <p>{result.imageQuality.notes}</p>
            </div>
            {result.status !== 'success' && (
              <div className="result-guidance">
                {result.status === 'unsupported_image'
                  ? 'Please choose a microscopy image with visible biological structures.'
                  : 'Try a sharper image with good lighting and a useful field of view.'}
              </div>
            )}
            {result.findings.length > 0 && (
              <>
                <h3 className="findings-title">
                  Possible Findings <span>{result.findings.length}</span>
                </h3>
                <p className="findings-hint">
                  Select a finding to explore the details.
                </p>
                <Accordion className="findings">
                  {result.findings.map((finding) => (
                    <AccordionItem
                      value={finding.id}
                      key={finding.id}
                      className="finding"
                    >
                      <AccordionTrigger>
                        <span className="finding-id">{finding.id}</span>
                        <span className="finding-heading">
                          <strong>{finding.label}</strong>
                          <span className="finding-confidence">
                            Visual confidence: <b>{finding.visualConfidence}</b>
                          </span>
                        </span>
                      </AccordionTrigger>
                      <AccordionContent>
                        <div className="finding-details">
                          <h4>Direct observations</h4>
                          <ul>
                            {finding.directObservations.map((text, i) => (
                              <li key={i}>{text}</li>
                            ))}
                          </ul>
                          <div className="interpretations">
                            <h4>Possible interpretation</h4>
                            {finding.possibleInterpretations.length ? (
                              finding.possibleInterpretations.map((item, i) => (
                                <div key={i}>
                                  <strong>{item.name}</strong>
                                  <p>{item.reason}</p>
                                </div>
                              ))
                            ) : (
                              <p>
                                There is not enough visual evidence to suggest a
                                specific interpretation.
                              </p>
                            )}
                          </div>
                          <div className="educational">
                            <Info size={16} />
                            <p>{finding.educationalExplanation}</p>
                          </div>
                        </div>
                      </AccordionContent>
                    </AccordionItem>
                  ))}
                </Accordion>
              </>
            )}
            <Accordion className="limitations">
              <AccordionItem value="limits">
                <AccordionTrigger>Understanding this result</AccordionTrigger>
                <AccordionContent>
                  <p>
                    Visual confidence describes how strongly visible features
                    support an interpretation. It is not diagnostic confidence.
                  </p>
                  <ul>
                    {result.limitations.map((item, i) => (
                      <li key={i}>{item}</li>
                    ))}
                    <li>
                      Image preparation and staining affect appearance. Several
                      organisms may look similar, and laboratory confirmation
                      may be needed.
                    </li>
                  </ul>
                </AccordionContent>
              </AccordionItem>
            </Accordion>
            <div className="result-actions">
              <button className="primary-button" onClick={reset}>
                Analyze Another Image <RotateCcw size={16} />
              </button>
              <Link href="/" className="text-button">
                Return Home
              </Link>
            </div>
          </section>
        ) : (
          <aside className="analyzer-guide">
            <span className="guide-icon">
              <ScanEye size={28} strokeWidth={1.4} />
            </span>
            <span className="eyebrow">A CLOSER LOOK STARTS HERE</span>
            <h2>
              Small structures.
              <br />
              New understanding.
            </h2>
            <p>
              Explore what’s visible in your image, from cells and
              microorganisms to tissue and artifacts.
            </p>
            <div className="guide-item">
              <span>01</span>
              <div>
                <h3>Start with any microscopy image</h3>
                <p>No need to resize it or know the microscopy settings.</p>
              </div>
            </div>
            <div className="guide-item">
              <span>02</span>
              <div>
                <h3>Observe, then interpret</h3>
                <p>See direct observations alongside possible explanations.</p>
              </div>
            </div>
            <div className="guide-item">
              <span>03</span>
              <div>
                <h3>Make room for uncertainty</h3>
                <p>
                  Not every structure can be identified from an image alone.
                </p>
              </div>
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}
