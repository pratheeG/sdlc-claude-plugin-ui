import { useState, useCallback } from 'react';
import { Play, Square, ExternalLink, Tag, RefreshCw, ArrowRight, AlertCircle } from 'lucide-react';
import { useSDLCStore } from '../store/sdlcStore';
import { useWebSocket } from '../hooks/useWebSocket';
import { AgentOutput } from '../components/AgentOutput';
import clsx from 'clsx';

const POINTS_COLOR: Record<number, string> = {
  1: 'text-green-400', 2: 'text-green-400',
  3: 'text-blue-400',  5: 'text-yellow-400',
  8: 'text-orange-400', 13: 'text-red-400',
};

/** Pull Jira card IDs mentioned anywhere in the agent output messages. */
function extractCardIdsFromMessages(messages: { content: string }[], projectKey: string): string[] {
  if (!projectKey) return [];
  const re = new RegExp(`${projectKey}-\\d+`, 'g');
  const seen = new Set<string>();
  for (const msg of messages) {
    for (const id of msg.content.matchAll(re)) seen.add(id[0]);
  }
  return [...seen].sort();
}

export function PlanPage() {
  const { sdlcState, isRunning, projectConfig, setCurrentStep, setSdlcState, messages } = useSDLCStore();
  const { runStage, cancel } = useWebSocket();

  const [jiraKey, setJiraKey] = useState(projectConfig?.jira_project_key || '');
  const [refreshing, setRefreshing] = useState(false);
  const [hasRun, setHasRun] = useState(false);

  const handleRun = () => { setHasRun(true); runStage('plan', jiraKey); };

  const refreshState = useCallback(async () => {
    setRefreshing(true);
    try {
      const res = await fetch('/api/sdlc/state');
      if (res.ok) {
        const fresh = await res.json();
        setSdlcState(fresh);
      }
    } finally {
      setRefreshing(false);
    }
  }, [setSdlcState]);

  const cards = sdlcState.cards || [];

  // Fallback: card IDs visible in the agent output even when state.cards is empty
  const detectedIds = cards.length === 0
    ? extractCardIdsFromMessages(messages, jiraKey || sdlcState.jira_project || '')
    : [];

  const planRan = hasRun && !isRunning;
  const isComplete = ['plan', 'build', 'commit', 'review', 'fix'].includes(sdlcState.stage);

  return (
    <div className="flex flex-col h-full p-6 gap-4">
      {/* Config row */}
      <div className="flex items-end gap-4 flex-wrap flex-shrink-0">
        <div className="w-48">
          <label className="block text-xs font-medium text-slate-400 mb-1.5">Jira project key</label>
          <input
            type="text"
            value={jiraKey}
            onChange={(e) => setJiraKey(e.target.value.toUpperCase())}
            placeholder="PROJ"
            className="w-full bg-[#12122a] border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-100 placeholder-slate-600 focus:outline-none focus:border-purple-500 uppercase"
          />
        </div>

        <div className="flex gap-2">
          {isRunning ? (
            <button onClick={cancel}
              className="flex items-center gap-2 px-4 py-2 bg-red-600 hover:bg-red-500 text-white rounded-lg text-sm font-medium transition-colors">
              <Square size={14} /> Stop
            </button>
          ) : (
            <button onClick={handleRun}
              className="flex items-center gap-2 px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-lg text-sm font-medium transition-colors">
              <Play size={14} /> {hasRun ? 'Re-run' : 'Generate Stories'}
            </button>
          )}

          {planRan && (
            <button
              onClick={refreshState}
              disabled={refreshing}
              title="Reload state from backend"
              className="flex items-center gap-2 px-3 py-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 rounded-lg text-sm transition-colors disabled:opacity-50"
            >
              <RefreshCw size={14} className={refreshing ? 'animate-spin' : ''} />
              Refresh
            </button>
          )}
        </div>
      </div>

      {/* Main split */}
      <div className="flex-1 min-h-0 grid grid-cols-2 gap-4">
        <AgentOutput />

        {/* Cards panel */}
        <div className="flex flex-col bg-[#0a0a1f] rounded-xl border border-slate-800 overflow-hidden">
          <div className="flex items-center justify-between px-4 py-2 bg-[#12122a] border-b border-slate-800">
            <span className="text-xs text-slate-400">
              Jira Stories ({cards.length})
            </span>
            {planRan && cards.length === 0 && (
              <button
                onClick={refreshState}
                disabled={refreshing}
                className="flex items-center gap-1 text-xs text-purple-400 hover:text-purple-300 disabled:opacity-50"
              >
                <RefreshCw size={11} className={refreshing ? 'animate-spin' : ''} /> Reload
              </button>
            )}
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-2">
            {/* State has cards — show them */}
            {cards.length > 0 && cards.map((card) => (
              <div key={card.id} className="bg-[#12122a] rounded-lg border border-slate-800 p-3">
                <div className="flex items-start justify-between gap-2 mb-2">
                  <span className="text-xs font-mono text-purple-400">{card.id}</span>
                  <span className={clsx('text-xs font-bold', POINTS_COLOR[card.points] || 'text-slate-400')}>
                    {card.points}sp
                  </span>
                </div>
                <p className="text-sm text-slate-200 mb-2">{card.summary}</p>
                <div className="flex flex-wrap gap-1 mb-2">
                  {card.labels?.map((l) => (
                    <span key={l} className="flex items-center gap-0.5 px-1.5 py-0.5 bg-slate-800 rounded text-xs text-slate-400">
                      <Tag size={9} />{l}
                    </span>
                  ))}
                </div>
                {card.url && (
                  <a href={card.url} target="_blank" rel="noopener noreferrer"
                    className="flex items-center gap-1 text-xs text-purple-500 hover:text-purple-400">
                    <ExternalLink size={11} /> View in Jira
                  </a>
                )}
              </div>
            ))}

            {/* Fallback: card IDs parsed from agent output */}
            {cards.length === 0 && detectedIds.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center gap-2 p-2 bg-yellow-950/30 border border-yellow-900/50 rounded-lg text-xs text-yellow-400">
                  <AlertCircle size={12} />
                  Cards were created in Jira but the state file was not updated.
                  Click <strong>Refresh</strong> to load them.
                </div>
                {detectedIds.map((id) => (
                  <div key={id} className="bg-[#12122a] rounded-lg border border-slate-700 px-3 py-2 flex items-center gap-2">
                    <span className="text-xs font-mono text-purple-400">{id}</span>
                    <span className="text-xs text-slate-500">— detected in agent output</span>
                  </div>
                ))}
              </div>
            )}

            {/* Nothing yet */}
            {cards.length === 0 && detectedIds.length === 0 && (
              <p className="text-slate-600 text-xs text-center mt-8">
                {planRan
                  ? 'No cards loaded yet — click Refresh above.'
                  : 'Stories will appear here once generated.'}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Continue — shown once plan has run, regardless of cards in state */}
      {(isComplete || planRan) && (
        <button
          onClick={() => setCurrentStep('build')}
          className="flex-shrink-0 flex items-center justify-center gap-2 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-lg text-sm font-medium transition-colors"
        >
          Continue to Build <ArrowRight size={15} />
        </button>
      )}
    </div>
  );
}
