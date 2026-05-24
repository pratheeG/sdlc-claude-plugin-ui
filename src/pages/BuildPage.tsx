import { useState } from 'react';
import { Play, Square, GitBranch, TestTube, BarChart3, AlertCircle, ArrowRight, Zap } from 'lucide-react';
import { useSDLCStore } from '../store/sdlcStore';
import { useWebSocket } from '../hooks/useWebSocket';
import { AgentOutput } from '../components/AgentOutput';
import { DiffViewer } from '../components/DiffViewer';
import clsx from 'clsx';

export function BuildPage() {
  const { sdlcState, isRunning, setCurrentStep, isQuickMode } = useSDLCStore();
  const { runStage, cancel } = useWebSocket();

  // Card-based mode: start empty so user must always pick explicitly
  const [cardId, setCardId] = useState('');
  // Quick-dev mode: free text description
  const [description, setDescription] = useState('');

  const cards = sdlcState.cards || [];
  const selectedCard = cards.find((c) => c.id === cardId);

  const canRun = isQuickMode ? description.trim().length > 10 : cardId.trim().length > 0;

  const handleRun = () => {
    if (!canRun) return;
    if (isQuickMode) {
      // Pass description prefixed with a sentinel so the backend prompt builder
      // knows this is a description, not a Jira card ID
      runStage('build', `DESCRIPTION::${description.trim()}`);
    } else {
      runStage('build', cardId.trim());
    }
  };

  const hasRun = ['build', 'commit', 'review', 'fix'].includes(sdlcState.stage);

  return (
    <div className="flex flex-col h-full p-6 gap-4">
      {/* ── Input row ── */}
      <div className="flex items-start gap-4 flex-wrap flex-shrink-0">

        {isQuickMode ? (
          /* ── Quick-dev: free-text description ── */
          <div className="flex-1 min-w-80">
            <label className="block text-xs font-medium text-slate-400 mb-1.5">
              <span className="inline-flex items-center gap-1 text-amber-400"><Zap size={11} /> Quick Dev</span>
              {' '}— describe the feature to build
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={
                'e.g. "Add a POST /api/discounts endpoint that validates a discount code ' +
                'against the database and returns the discount percentage. ' +
                'Must return 404 if the code does not exist."'
              }
              className={clsx(
                'w-full bg-[#12122a] border rounded-lg px-3 py-2 text-sm text-slate-100',
                'placeholder-slate-600 focus:outline-none resize-none',
                description.trim().length > 10 ? 'border-amber-600' : 'border-slate-700 focus:border-amber-500'
              )}
            />
            {description.trim().length > 0 && description.trim().length <= 10 && (
              <p className="mt-1 text-xs text-slate-600">
                Please describe the feature in more detail (at least a sentence).
              </p>
            )}
          </div>
        ) : (
          /* ── Normal mode: Jira card selector ── */
          <div className="flex-1 min-w-72">
            <label className="block text-xs font-medium text-slate-400 mb-1.5">
              Jira card to implement <span className="text-red-400">*</span>
            </label>
            {cards.length > 0 ? (
              <select
                value={cardId}
                onChange={(e) => setCardId(e.target.value)}
                className={clsx(
                  'w-full bg-[#12122a] border rounded-lg px-3 py-2 text-sm text-slate-100',
                  'focus:outline-none focus:border-yellow-500',
                  cardId ? 'border-yellow-600' : 'border-slate-700'
                )}
              >
                <option value="">— select a card —</option>
                {cards.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.id}  ·  {c.summary.length > 50 ? c.summary.slice(0, 50) + '…' : c.summary}
                  </option>
                ))}
              </select>
            ) : (
              <input
                type="text"
                value={cardId}
                onChange={(e) => setCardId(e.target.value.trim())}
                placeholder="e.g. PROJ-42"
                className={clsx(
                  'w-full bg-[#12122a] border rounded-lg px-3 py-2 text-sm text-slate-100',
                  'placeholder-slate-600 focus:outline-none focus:border-yellow-500',
                  cardId ? 'border-yellow-600' : 'border-slate-700'
                )}
              />
            )}

            {cardId && (
              <div className="mt-1.5 flex items-center gap-2">
                <span className="px-2 py-0.5 bg-yellow-900/40 border border-yellow-700 rounded text-xs font-mono text-yellow-400">
                  {cardId}
                </span>
                {selectedCard && (
                  <span className="text-xs text-slate-400 truncate">{selectedCard.summary}</span>
                )}
              </div>
            )}
            {!cardId && (
              <p className="mt-1 flex items-center gap-1 text-xs text-slate-600">
                <AlertCircle size={11} /> Select a card before running Build.
              </p>
            )}
          </div>
        )}

        {/* TDD legend + run button */}
        <div className="flex flex-col gap-2 pt-5">
          <div className="hidden lg:flex gap-2 text-xs text-slate-600">
            {['🔴 Red', '🟢 Green', '🔵 Refactor'].map((p) => (
              <span key={p} className="px-2 py-1 bg-[#12122a] border border-slate-800 rounded">{p}</span>
            ))}
          </div>
          <div className="flex gap-2">
            {isRunning ? (
              <button onClick={cancel}
                className="flex items-center gap-2 px-4 py-2 bg-red-600 hover:bg-red-500 text-white rounded-lg text-sm font-medium transition-colors">
                <Square size={14} /> Stop
              </button>
            ) : (
              <button
                onClick={handleRun}
                disabled={!canRun}
                className="flex items-center gap-2 px-4 py-2 bg-amber-600 hover:bg-amber-500 disabled:opacity-40 disabled:cursor-not-allowed text-white rounded-lg text-sm font-medium transition-colors"
              >
                <Play size={14} /> Start TDD
              </button>
            )}
          </div>
        </div>
      </div>

      {/* ── Stats ── */}
      {(sdlcState.branch || sdlcState.test_count !== undefined) && (
        <div className="flex gap-3 flex-shrink-0 flex-wrap">
          {sdlcState.branch && (
            <div className="flex items-center gap-2 px-3 py-1.5 bg-[#12122a] border border-slate-800 rounded-lg text-xs">
              <GitBranch size={12} className="text-yellow-400" />
              <span className="text-slate-300 font-mono">{sdlcState.branch}</span>
            </div>
          )}
          {sdlcState.test_count !== undefined && (
            <div className="flex items-center gap-2 px-3 py-1.5 bg-[#12122a] border border-slate-800 rounded-lg text-xs">
              <TestTube size={12} className="text-green-400" />
              <span className="text-slate-300">{sdlcState.test_count} tests</span>
            </div>
          )}
          {sdlcState.coverage_pct !== undefined && (
            <div className={clsx(
              'flex items-center gap-2 px-3 py-1.5 border rounded-lg text-xs',
              sdlcState.coverage_pct >= 80
                ? 'bg-green-950/30 border-green-900 text-green-400'
                : 'bg-red-950/30 border-red-900 text-red-400'
            )}>
              <BarChart3 size={12} />
              <span>{sdlcState.coverage_pct.toFixed(0)}% coverage</span>
            </div>
          )}
        </div>
      )}

      {/* ── Main split ── */}
      <div className="flex-1 min-h-0 grid grid-cols-2 gap-4">
        <AgentOutput />
        <DiffViewer />
      </div>

      {/* ── Continue ── */}
      {hasRun && (
        <button
          onClick={() => setCurrentStep('commit')}
          className="flex-shrink-0 flex items-center justify-center gap-2 py-2 bg-amber-600 hover:bg-amber-500 text-white rounded-lg text-sm font-medium transition-colors"
        >
          Continue to Commit <ArrowRight size={15} />
        </button>
      )}
    </div>
  );
}
