import { useState, useEffect } from 'react';
import { Play, Square, Link, FileSearch, HelpCircle, ArrowRight, RefreshCw, MessageSquarePlus } from 'lucide-react';
import { useSDLCStore } from '../store/sdlcStore';
import { useWebSocket } from '../hooks/useWebSocket';
import { AgentOutput } from '../components/AgentOutput';
import clsx from 'clsx';

export function IngestPage() {
  const { sdlcState, isRunning, projectConfig, setCurrentStep } = useSDLCStore();
  const { runStage, cancel } = useWebSocket();

  const [source, setSource] = useState(projectConfig?.confluence_url || projectConfig?.git_url || '');
  const [sourceType, setSourceType] = useState<'url' | 'folder'>('url');

  // Per-question answers (used when open_questions is populated in state)
  const [answers, setAnswers] = useState<Record<number, string>>({});
  // Free-form additional context (always available after first run)
  const [freeContext, setFreeContext] = useState('');
  const [hasRun, setHasRun] = useState(false);

  const questions = sdlcState.open_questions ?? [];

  useEffect(() => {
    if (questions.length > 0) {
      setAnswers((prev) => {
        const next = { ...prev };
        questions.forEach((_, i) => { if (!(i in next)) next[i] = ''; });
        return next;
      });
    }
  }, [questions.length]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleRun = (extraContext?: string) => {
    setHasRun(true);
    const baseArgs = sourceType === 'url' ? source.trim() : '';
    const full = extraContext ? `${baseArgs}\n\n${extraContext}` : baseArgs;
    runStage('ingest', full);
  };

  const handleRerun = () => {
    const parts: string[] = [];

    // Include structured Q&A answers if questions were parsed
    if (questions.length > 0) {
      const qa = questions
        .map((q, i) => `Q: ${q}\nA: ${answers[i]?.trim() || '(no answer)'}`)
        .join('\n\n');
      parts.push(`The user has answered the clarifying questions:\n\n${qa}`);
    }

    // Include free-form context regardless
    if (freeContext.trim()) {
      parts.push(`Additional context from the user:\n${freeContext.trim()}`);
    }

    handleRun(parts.join('\n\n---\n\n') || undefined);
  };

  const ingestDone = hasRun && !isRunning;
  const hasQuestions = questions.length > 0;
  const canRerun = freeContext.trim().length > 0 ||
    (hasQuestions && questions.some((_, i) => answers[i]?.trim()));

  return (
    <div className="flex flex-col h-full overflow-y-auto">
      <div className="flex flex-col gap-5 p-6">

        {/* ── Source row ── */}
        <div className="flex items-end gap-4 flex-wrap">
          <div className="flex-1 min-w-64">
            <label className="block text-xs font-medium text-slate-400 mb-1.5">Requirements source</label>
            <div className="flex gap-2">
              <div className="flex border border-slate-700 rounded-lg overflow-hidden text-xs flex-shrink-0">
                <button
                  onClick={() => setSourceType('url')}
                  className={clsx('px-3 py-2 flex items-center gap-1',
                    sourceType === 'url' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-slate-200')}
                >
                  <Link size={12} /> URL
                </button>
                <button
                  onClick={() => setSourceType('folder')}
                  className={clsx('px-3 py-2 flex items-center gap-1',
                    sourceType === 'folder' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-slate-200')}
                >
                  <FileSearch size={12} /> Folder
                </button>
              </div>
              {sourceType === 'url' ? (
                <input
                  type="text"
                  value={source}
                  onChange={(e) => setSource(e.target.value)}
                  placeholder="https://confluence.../page or https://github.com/..."
                  className="flex-1 bg-[#12122a] border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-100 placeholder-slate-600 focus:outline-none focus:border-blue-500"
                />
              ) : (
                <div className="flex-1 px-3 py-2 bg-[#12122a] border border-slate-700 rounded-lg text-sm text-slate-400 truncate">
                  {projectConfig?.local_folder}
                </div>
              )}
            </div>
          </div>

          {isRunning ? (
            <button onClick={cancel}
              className="flex items-center gap-2 px-4 py-2 bg-red-600 hover:bg-red-500 text-white rounded-lg text-sm font-medium transition-colors flex-shrink-0">
              <Square size={14} /> Stop
            </button>
          ) : (
            <button onClick={() => handleRun()}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-sm font-medium transition-colors flex-shrink-0">
              <Play size={14} /> {hasRun ? 'Re-run' : 'Run Ingest'}
            </button>
          )}
        </div>

        {/* ── Agent output ── */}
        <div className="h-72 min-h-0">
          <AgentOutput />
        </div>

        {/* ── Results + Q&A panel (visible as soon as first run finishes) ── */}
        {ingestDone && (
          <div className="rounded-xl border border-blue-900/40 bg-[#12122a] overflow-hidden">

            {/* Summary */}
            {(sdlcState.epic || (sdlcState.stories?.length ?? 0) > 0) && (
              <div className="p-4 grid grid-cols-2 gap-4 text-xs border-b border-slate-800">
                {sdlcState.epic && (
                  <div>
                    <p className="text-slate-500 mb-1">Epic</p>
                    <p className="text-slate-200 font-medium">{sdlcState.epic}</p>
                  </div>
                )}
                {(sdlcState.stories?.length ?? 0) > 0 && (
                  <div>
                    <p className="text-slate-500 mb-1">Stories ({sdlcState.stories!.length})</p>
                    <ul className="space-y-0.5">
                      {sdlcState.stories!.slice(0, 3).map((s, i) => (
                        <li key={i} className="text-slate-300 truncate">· {s}</li>
                      ))}
                      {sdlcState.stories!.length > 3 && (
                        <li className="text-slate-500">+ {sdlcState.stories!.length - 3} more</li>
                      )}
                    </ul>
                  </div>
                )}
              </div>
            )}

            {/* Structured Q&A — only when state has parsed questions */}
            {hasQuestions && (
              <div className="p-4 space-y-3 border-b border-slate-800">
                <div className="flex items-center gap-2 text-xs text-yellow-400 font-medium">
                  <HelpCircle size={13} />
                  Clarifying questions from the agent
                </div>
                {questions.map((q, i) => (
                  <div key={i}>
                    <label className="block text-xs text-slate-300 mb-1">
                      <span className="text-yellow-500 mr-1">Q{i + 1}.</span>{q}
                    </label>
                    <textarea
                      rows={2}
                      value={answers[i] ?? ''}
                      onChange={(e) => setAnswers((p) => ({ ...p, [i]: e.target.value }))}
                      placeholder="Your answer…"
                      className="w-full bg-[#0d0d1a] border border-slate-700 focus:border-yellow-600 rounded-lg px-3 py-2 text-sm text-slate-100 placeholder-slate-600 focus:outline-none resize-none"
                    />
                  </div>
                ))}
              </div>
            )}

            {/* Free-form context — always shown */}
            <div className="p-4 space-y-2 border-b border-slate-800">
              <div className="flex items-center gap-2 text-xs text-slate-400 font-medium">
                <MessageSquarePlus size={13} />
                {hasQuestions
                  ? 'Additional context or clarifications'
                  : 'Provide answers or additional context to the agent questions above'}
              </div>
              <textarea
                rows={4}
                value={freeContext}
                onChange={(e) => setFreeContext(e.target.value)}
                placeholder={
                  hasQuestions
                    ? 'Any extra details beyond the individual answers above…'
                    : 'Read the agent output above, then type your answers or clarifications here. The agent will re-run with this context included.'
                }
                className="w-full bg-[#0d0d1a] border border-slate-700 focus:border-blue-600 rounded-lg px-3 py-2 text-sm text-slate-100 placeholder-slate-600 focus:outline-none resize-none"
              />
              <button
                onClick={handleRerun}
                disabled={isRunning || !canRerun}
                className="flex items-center gap-2 px-4 py-2 bg-slate-700 hover:bg-slate-600 disabled:opacity-40 disabled:cursor-not-allowed text-slate-200 rounded-lg text-sm font-medium transition-colors"
              >
                <RefreshCw size={13} />
                Re-run with context
              </button>
            </div>

            {/* Continue */}
            <div className="p-4">
              <button
                onClick={() => setCurrentStep('plan')}
                className="w-full flex items-center justify-center gap-2 py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-sm font-medium transition-colors"
              >
                Continue to Plan <ArrowRight size={15} />
              </button>
              <p className="text-center text-xs text-slate-600 mt-2">
                You can answer questions and re-run, or continue to Plan now.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
