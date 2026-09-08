'use client';
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type SubmitEvent,
} from 'react';
import Link from 'next/link';
import {
  Orbit,
  Sparkles,
  Microscope,
  Leaf,
  ScanLine,
  Plus,
  ArrowUp,
  ArrowUpRight,
  ArrowLeft,
  Compass,
  FlaskConical,
  Atom,
  Dna,
  MessageSquare,
  Square,
  RotateCcw,
  ChevronRight,
  ShieldCheck,
  User,
} from 'lucide-react';
import {
  SidebarProvider,
  Sidebar,
  SidebarHeader,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarInset,
  SidebarTrigger,
  useSidebar,
} from '@/components/ui/sidebar';
import { MicroscopeAnalyzer } from './microscope-analyzer';
import { chatEventSchema, type ChatMessage } from '@/lib/bioai';

type Tool = 'chat' | 'microscope';
type Turn = {
  id: string;
  question: string;
  answer: string;
  status: 'loading' | 'complete' | 'error' | 'stopped';
  error?: string;
};
const prompts = [
  {
    icon: Atom,
    tag: 'DISCOVERY 01',
    title: 'Meet your microscopic neighbors',
    text: 'What makes bacteria different from human cells? Explain it simply.',
    color: 'lilac',
  },
  {
    icon: Dna,
    tag: 'DISCOVERY 02',
    title: 'Unlock the code of life',
    text: 'Explain how DNA stores information using an everyday analogy.',
    color: 'pink',
  },
  {
    icon: FlaskConical,
    tag: 'QUICK CHALLENGE',
    title: 'Test your biology instincts',
    text: 'Give me one beginner-friendly multiple-choice question about cells. Wait for my answer before explaining it.',
    color: 'blue',
  },
];
export function BioWorkspace({
  initialTool = 'chat',
  localMode = false,
  previewMode = false,
}: {
  initialTool?: Tool;
  localMode?: boolean;
  previewMode?: boolean;
}) {
  return (
    <SidebarProvider className="bio-workspace">
      <WorkspaceContent
        initialTool={initialTool}
        localMode={localMode}
        previewMode={previewMode}
      />
    </SidebarProvider>
  );
}
function WorkspaceContent({
  initialTool,
  localMode,
  previewMode,
}: {
  initialTool: Tool;
  localMode: boolean;
  previewMode: boolean;
}) {
  const [tool, setTool] = useState<Tool>(initialTool);
  const [labVisited, setLabVisited] = useState(initialTool === 'microscope');
  const [turns, setTurns] = useState<Turn[]>([]);
  const [draft, setDraft] = useState('');
  const [discoveries, setDiscoveries] = useState(0);
  const [notice, setNotice] = useState('');
  const busy = useRef(false);
  const requestId = useRef(0);
  const request = useRef<AbortController | null>(null);
  const composer = useRef<HTMLTextAreaElement>(null);
  const transcript = useRef<HTMLDivElement>(null);
  const follow = useRef(true);
  const { setOpenMobile, isMobile } = useSidebar();
  const loading = turns.some((turn) => turn.status === 'loading');
  useEffect(
    () => () => {
      requestId.current++;
      request.current?.abort();
    },
    [],
  );
  useEffect(() => {
    if (follow.current && transcript.current)
      transcript.current.scrollTop = transcript.current.scrollHeight;
  }, [turns]);
  function selectTool(next: Tool) {
    setTool(next);
    if (next === 'microscope') setLabVisited(true);
    if (isMobile) setOpenMobile(false);
  }
  function newChat() {
    requestId.current++;
    request.current?.abort();
    busy.current = false;
    setTurns([]);
    setDraft('');
    setNotice('');
    follow.current = true;
    selectTool('chat');
    composer.current?.focus();
  }
  function stagePrompt(text: string) {
    setDraft(text);
    setNotice('');
    composer.current?.focus();
  }
  const updateTurn = useCallback(
    (id: string, change: Partial<Turn>) =>
      setTurns((previous) =>
        previous.map((turn) =>
          turn.id === id ? { ...turn, ...change } : turn,
        ),
      ),
    [],
  );
  async function send(question: string, retryId?: string) {
    if (previewMode) return;
    const clean = question.trim();
    if (busy.current || !clean) return;
    if (clean.length > 4000) {
      setNotice('Keep your question under 4,000 characters.');
      return;
    }
    const current = ++requestId.current;
    const abort = new AbortController();
    request.current = abort;
    busy.current = true;
    setNotice('');
    setDraft('');
    follow.current = true;
    const id = retryId || crypto.randomUUID();
    const previousTurns = retryId
      ? turns.slice(
          0,
          turns.findIndex((turn) => turn.id === retryId),
        )
      : turns;
    const history: ChatMessage[] = previousTurns
      .filter((turn) => turn.status === 'complete')
      .slice(-6)
      .flatMap((turn) => [
        { role: 'user' as const, content: turn.question },
        { role: 'assistant' as const, content: turn.answer },
      ]);
    if (retryId)
      updateTurn(id, { answer: '', status: 'loading', error: undefined });
    else
      setTurns((previous) => [
        ...previous,
        { id, question: clean, answer: '', status: 'loading' },
      ]);
    const timeout = setTimeout(() => abort.abort(), 310000);
    let answer = '';
    let completed = false;
    try {
      const response = await fetch('/api/bioai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: [...history, { role: 'user', content: clean }],
        }),
        signal: abort.signal,
      });
      if (!response.ok) {
        const data: unknown = await response.json();
        throw new Error(
          data &&
            typeof data === 'object' &&
            'error' in data &&
            typeof data.error === 'string'
            ? data.error
            : 'BioAI could not respond. Please try again.',
        );
      }
      const reader = response.body?.getReader();
      if (!reader)
        throw new Error('The answer could not be loaded. Please try again.');
      const decoder = new TextDecoder();
      let buffer = '';
      while (true) {
        const { value, done } = await reader.read();
        if (current !== requestId.current) {
          await reader.cancel();
          return;
        }
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        let boundary;
        while ((boundary = buffer.indexOf('\n')) >= 0) {
          const line = buffer.slice(0, boundary);
          buffer = buffer.slice(boundary + 1);
          if (!line.trim()) continue;
          const event = chatEventSchema.parse(JSON.parse(line));
          if (event.type === 'error') throw new Error(event.message);
          if (event.type === 'delta') {
            answer += event.text;
            if (answer.length > 12000)
              throw new Error(
                'This answer was too long. Try a narrower question.',
              );
            updateTurn(id, { answer });
          } else if (event.type === 'done') completed = true;
        }
      }
      if (!completed || !answer.trim())
        throw new Error('The answer was interrupted. Please try again.');
      if (current === requestId.current) {
        updateTurn(id, { status: 'complete' });
        setDiscoveries((value) => value + 1);
      }
    } catch (error) {
      if (current === requestId.current) {
        updateTurn(id, {
          status: 'error',
          error: abort.signal.aborted
            ? 'This took longer than expected. Please try again.'
            : error instanceof Error && error.name === 'Error'
              ? error.message
              : 'BioAI could not finish the answer. Please try again.',
        });
      }
    } finally {
      clearTimeout(timeout);
      if (current === requestId.current) busy.current = false;
    }
  }
  function stop() {
    requestId.current++;
    request.current?.abort();
    busy.current = false;
    setTurns((previous) =>
      previous.map((turn) =>
        turn.status === 'loading' ? { ...turn, status: 'stopped' } : turn,
      ),
    );
  }
  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    void send(draft);
  }
  return (
    <>
      <Sidebar className="bio-sidebar" collapsible="offcanvas">
        <SidebarHeader className="bio-sidebar-header">
          <Link href="/" className="brand">
            <Orbit size={25} />
            <span>
              BIO<span>UNIVERSE</span>
            </span>
          </Link>
          <button className="new-exploration" onClick={newChat}>
            <Plus size={18} />
            <span>New chat</span>
            <span className="new-chat-spark">✦</span>
          </button>
        </SidebarHeader>
        <SidebarContent>
          <SidebarGroup>
            <SidebarGroupLabel>YOUR EXPLORATION SPACE</SidebarGroupLabel>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton
                  isActive={tool === 'chat'}
                  onClick={() => selectTool('chat')}
                  className="bio-tool"
                >
                  <Sparkles />
                  <span>BioAI</span>
                  <span className="tool-live">CHAT</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroup>
          <SidebarGroup>
            <SidebarGroupLabel>ANALYSIS LABS</SidebarGroupLabel>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton
                  className="bio-tool"
                  isActive={tool === 'microscope'}
                  onClick={() => selectTool('microscope')}
                >
                  <Microscope />
                  <span>Microscope Analysis</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton className="bio-tool coming" disabled>
                  <Leaf />
                  <span>Plant Analysis</span>
                  <span className="tool-soon">SOON</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton className="bio-tool coming" disabled>
                  <ScanLine />
                  <span>X-Ray Analysis</span>
                  <span className="tool-soon">SOON</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroup>
          {turns.length > 0 && (
            <SidebarGroup>
              <SidebarGroupLabel>THIS EXPLORATION</SidebarGroupLabel>
              <SidebarMenu>
                <SidebarMenuItem>
                  <SidebarMenuButton
                    className="current-conversation"
                    onClick={() => selectTool('chat')}
                  >
                    <MessageSquare />
                    <span>{turns[0].question}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              </SidebarMenu>
            </SidebarGroup>
          )}
          <div className="sidebar-discovery">
            <span className="small-star">✧</span>
            <h3>Stay curious.</h3>
            <p>Every good discovery starts with a question.</p>
            <button
              onClick={() => {
                selectTool('chat');
                stagePrompt(
                  'Tell me one surprising fact about the microscopic world, and explain why it matters.',
                );
              }}
            >
              Find my next discovery <ArrowUpRight size={14} />
            </button>
          </div>
        </SidebarContent>
        <SidebarFooter className="bio-sidebar-footer">
          <div className="explorer-profile">
            <span className="explorer-avatar">
              <Compass size={22} />
            </span>
            <div>
              <strong>Curious explorer</strong>
              <span>
                {discoveries === 0
                  ? 'Your journey starts here'
                  : `${discoveries} ${discoveries === 1 ? 'answer' : 'answers'} explored this visit`}
              </span>
            </div>
            <span className="profile-star">✦</span>
          </div>
          <Link href="/" className="back-universe">
            <ArrowLeft size={14} /> Back to the universe
          </Link>
        </SidebarFooter>
      </Sidebar>
      <SidebarInset id="main" className="bio-main">
        <header className="workspace-topbar">
          <div className="workspace-title">
            <SidebarTrigger />
            <span>{tool === 'chat' ? 'BioAI' : 'Microscope Analysis'}</span>
            <span className="workspace-beta">BETA</span>
          </div>
          <span className="explorer-mode">
            <Compass size={14} /> EXPLORER MODE
          </span>
          <Link href="/about" className="workspace-about">
            About BioUniverse <ArrowUpRight size={14} />
          </Link>
        </header>
        {previewMode && (
          <p className="online-preview-note" role="status">
            Online preview · Explore the site. Live chat and image analysis
            currently run only on the creator’s laptop.
          </p>
        )}
        <section
          className={`bio-chat-area ${turns.length ? 'has-conversation' : ''}`}
          hidden={tool !== 'chat'}
          aria-label="BioAI chat"
        >
          {turns.length === 0 ? (
            <div className="chat-welcome">
              <span className="welcome-orbit">
                <Orbit size={43} strokeWidth={1.2} />
                <span>✦</span>
              </span>
              <span className="eyebrow">
                A LITTLE CURIOSITY GOES A LONG WAY
              </span>
              <h1>
                What will you <span>discover?</span>
              </h1>
              <p>
                Your biology companion. Ask a question, explore an idea,
                <br className="desktop-break" /> or step into the microscope
                lab.
              </p>
            </div>
          ) : (
            <div
              className="chat-transcript"
              ref={transcript}
              onScroll={() => {
                const el = transcript.current;
                if (el)
                  follow.current =
                    el.scrollHeight - el.scrollTop - el.clientHeight < 100;
              }}
              aria-label="Conversation"
            >
              <div className="transcript-inner">
                {turns.map((turn, index) => (
                  <article className="chat-turn" key={turn.id}>
                    <div className="user-message">
                      <span className="message-avatar">
                        <User size={16} />
                      </span>
                      <div>
                        <span className="message-author">You</span>
                        <p>{turn.question}</p>
                      </div>
                    </div>
                    <div className="assistant-message">
                      <span className="message-avatar ai-avatar">
                        <Orbit size={19} />
                      </span>
                      <div className="assistant-content">
                        <span className="message-author">
                          BioAI <span>✦</span>
                        </span>
                        {turn.answer && (
                          <div className="answer-text">{turn.answer}</div>
                        )}
                        {turn.status === 'loading' && (
                          <output
                            className="chat-thinking"
                            aria-label="BioAI is thinking"
                          >
                            <i />
                            <i />
                            <i />
                            <span className="sr-only">
                              BioAI is preparing an answer
                            </span>
                          </output>
                        )}
                        {turn.status === 'error' && (
                          <div className="chat-error" role="alert">
                            <p>{turn.error}</p>
                            {turn.answer && (
                              <span>This answer is incomplete.</span>
                            )}
                            {index === turns.length - 1 && (
                              <button
                                disabled={loading}
                                onClick={() =>
                                  void send(turn.question, turn.id)
                                }
                              >
                                <RotateCcw size={14} /> Try again
                              </button>
                            )}
                          </div>
                        )}
                        {turn.status === 'stopped' && (
                          <p className="answer-stopped">
                            Response stopped.
                            {index === turns.length - 1 && (
                              <button
                                disabled={loading}
                                onClick={() =>
                                  void send(turn.question, turn.id)
                                }
                              >
                                {' '}
                                Try again
                              </button>
                            )}
                          </p>
                        )}
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          )}
          <div className="chat-bottom">
            <form className="chat-composer" onSubmit={submit}>
              <label htmlFor="bio-question" className="sr-only">
                Ask BioAI a biology question
              </label>
              <textarea
                id="bio-question"
                ref={composer}
                placeholder="Ask BioAI anything about biology…"
                value={draft}
                onChange={(event) => {
                  setDraft(event.target.value);
                  setNotice('');
                }}
                maxLength={4000}
                rows={2}
                onKeyDown={(event) => {
                  if (
                    event.key === 'Enter' &&
                    !event.shiftKey &&
                    !event.nativeEvent.isComposing
                  ) {
                    event.preventDefault();
                    if (!loading) void send(draft);
                  }
                }}
              />
              <div className="composer-bottom">
                <button
                  type="button"
                  className="composer-lab"
                  onClick={() => selectTool('microscope')}
                >
                  <Plus size={18} />
                  <span>Analyze an image</span>
                </button>
                <span className="composer-label">
                  <Sparkles size={13} /> Biology, made simple
                </span>
                {loading ? (
                  <button
                    type="button"
                    className="send-question"
                    onClick={stop}
                    aria-label="Stop response"
                  >
                    <Square size={17} fill="currentColor" />
                  </button>
                ) : (
                  <button
                    className="send-question"
                    type="submit"
                    aria-label="Send question"
                    disabled={previewMode || !draft.trim()}
                  >
                    <ArrowUp size={21} />
                  </button>
                )}
              </div>
            </form>
            {notice && (
              <p className="composer-notice" role="alert">
                {notice}
              </p>
            )}
            {turns.length === 0 && (
              <>
                <div className="discovery-prompts">
                  {prompts.map(({ icon: Icon, tag, title, text, color }) => (
                    <button
                      className={`discovery-prompt ${color}`}
                      key={tag}
                      onClick={() => stagePrompt(text)}
                    >
                      <div>
                        <Icon size={19} />
                        <span>{tag}</span>
                        <ArrowUpRight size={14} />
                      </div>
                      <strong>{title}</strong>
                    </button>
                  ))}
                </div>
                <button
                  className="lab-invitation"
                  onClick={() => selectTool('microscope')}
                >
                  <span>
                    <Microscope size={17} /> Have an image to explore?
                  </span>
                  <strong>
                    Enter the microscope lab <ChevronRight size={14} />
                  </strong>
                </button>
              </>
            )}
            <p className="chat-fineprint">
              <ShieldCheck size={12} /> Educational exploration, not medical
              advice.{' '}
              {localMode
                ? 'Local AI · No API credits. Questions stay on this computer.'
                : 'Questions are sent to the AI service.'}{' '}
              Chats last for this visit.
            </p>
          </div>
        </section>
        {labVisited && (
          <section
            hidden={tool !== 'microscope'}
            className="workspace-lab"
            aria-label="Microscope lab"
          >
            <div className="lab-page-heading">
              <span className="eyebrow">
                <FlaskConical size={14} /> YOUR MICROSCOPE LAB
              </span>
              <h1>A closer look at life.</h1>
              <p>
                Upload a microscopy image. Explore what’s visible, one finding
                at a time.
              </p>
            </div>
            <MicroscopeAnalyzer
              localMode={localMode}
              previewMode={previewMode}
            />
            <p className="lab-disclaimer">
              Educational and research prototype. AI image interpretations are
              not clinical diagnoses and should not replace professional or
              laboratory confirmation.
            </p>
          </section>
        )}
      </SidebarInset>
    </>
  );
}
