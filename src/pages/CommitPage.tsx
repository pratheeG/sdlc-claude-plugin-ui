import { Play, Square, ExternalLink, GitCommit, Hash } from 'lucide-react';
import { useSDLCStore } from '../store/sdlcStore';
import { useWebSocket } from '../hooks/useWebSocket';
import { AgentOutput } from '../components/AgentOutput';
import { DiffViewer } from '../components/DiffViewer';

export function CommitPage() {
  const { sdlcState, isRunning, setCurrentStep } = useSDLCStore();
  const { runStage, cancel } = useWebSocket();

  const handleRun = () => runStage('commit');

  const isComplete = ['review', 'fix'].includes(sdlcState.stage);

  return (
    <div className="flex flex-col h-full p-6 gap-4">
      {/* Header info */}
      <div className="flex items-center gap-4 flex-wrap">
        <div className="flex items-center gap-2 text-xs px-3 py-1.5 bg-[#12122a] border border-slate-800 rounded-lg">
          <GitCommit size={12} className="text-green-400" />
          <span className="text-slate-400">Card:</span>
          <span className="text-slate-200 font-mono">{sdlcState.current_card || '—'}</span>
        </div>
        <div className="flex items-center gap-2 text-xs px-3 py-1.5 bg-[#12122a] border border-slate-800 rounded-lg">
          <span className="text-slate-400">Branch:</span>
          <span className="text-slate-200 font-mono">{sdlcState.branch || '—'}</span>
        </div>
        <div className="flex items-center gap-2 text-xs px-3 py-1.5 bg-[#12122a] border border-slate-800 rounded-lg">
          <span className="text-slate-400">Tests:</span>
          <span className="text-green-400">{sdlcState.test_count ?? '—'} | {sdlcState.coverage_pct?.toFixed(0) ?? '—'}%</span>
        </div>

        <div className="ml-auto">
          {isRunning ? (
            <button onClick={cancel} className="flex items-center gap-2 px-4 py-2 bg-red-600 hover:bg-red-500 text-white rounded-lg text-sm font-medium transition-colors">
              <Square size={14} /> Stop
            </button>
          ) : (
            <button onClick={handleRun} className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-sm font-medium transition-colors">
              <Play size={14} /> Commit & Push
            </button>
          )}
        </div>
      </div>

      {/* PR info (if created) */}
      {sdlcState.pr_url && (
        <div className="flex items-center gap-3 p-3 bg-emerald-950/30 border border-emerald-900 rounded-lg text-sm">
          <div className="flex-1 flex items-center gap-2">
            <Hash size={14} className="text-emerald-400" />
            <span className="text-emerald-400 font-medium">PR #{sdlcState.pr_number} created</span>
            {sdlcState.commit_sha && (
              <span className="text-slate-500 font-mono text-xs">{sdlcState.commit_sha?.slice(0, 8)}</span>
            )}
          </div>
          <a href={sdlcState.pr_url} target="_blank" rel="noopener noreferrer"
            className="flex items-center gap-1 text-xs text-emerald-400 hover:text-emerald-300">
            <ExternalLink size={12} /> Open PR
          </a>
        </div>
      )}

      <div className="flex-1 min-h-0 grid grid-cols-2 gap-4">
        <AgentOutput />
        <DiffViewer />
      </div>

      {isComplete && (
        <button onClick={() => setCurrentStep('review')}
          className="py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-sm font-medium transition-colors">
          Continue to Review →
        </button>
      )}
    </div>
  );
}
