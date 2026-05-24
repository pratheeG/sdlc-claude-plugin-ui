import { Play, Square, RefreshCw, CheckCircle } from 'lucide-react';
import { useSDLCStore } from '../store/sdlcStore';
import { useWebSocket } from '../hooks/useWebSocket';
import { AgentOutput } from '../components/AgentOutput';
import { DiffViewer } from '../components/DiffViewer';
import clsx from 'clsx';

export function FixPage() {
  const { sdlcState, isRunning } = useSDLCStore();
  const { runStage, cancel } = useWebSocket();

  const handleRun = () => runStage('fix');
  const isDone = sdlcState.final_status === 'production-ready';

  return (
    <div className="flex flex-col h-full p-6 gap-4">
      {/* Header */}
      <div className="flex items-center gap-4 flex-wrap">
        {sdlcState.iterations !== undefined && (
          <div className="flex items-center gap-2 text-xs px-3 py-1.5 bg-[#12122a] border border-slate-800 rounded-lg">
            <RefreshCw size={12} className="text-red-400" />
            <span className="text-slate-400">Iterations:</span>
            <span className="text-slate-200">{sdlcState.iterations}/5</span>
          </div>
        )}

        {isDone && (
          <div className="flex items-center gap-2 px-3 py-1.5 bg-green-950/30 border border-green-900 rounded-lg text-green-400 text-xs font-medium">
            <CheckCircle size={12} /> Production ready
          </div>
        )}

        <div className="ml-auto">
          {isRunning ? (
            <button onClick={cancel} className="flex items-center gap-2 px-4 py-2 bg-red-600 hover:bg-red-500 text-white rounded-lg text-sm font-medium transition-colors">
              <Square size={14} /> Stop
            </button>
          ) : (
            <button
              onClick={handleRun}
              disabled={isDone}
              className={clsx(
                'flex items-center gap-2 px-4 py-2 text-white rounded-lg text-sm font-medium transition-colors',
                isDone ? 'bg-slate-700 cursor-not-allowed' : 'bg-red-600 hover:bg-red-500'
              )}
            >
              <Play size={14} /> {isDone ? 'Already fixed' : 'Start Fix Loop'}
            </button>
          )}
        </div>
      </div>

      {/* Progress bar */}
      {sdlcState.iterations !== undefined && (
        <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
          <div
            className="h-full bg-red-600 transition-all duration-500"
            style={{ width: `${Math.min((sdlcState.iterations / 5) * 100, 100)}%` }}
          />
        </div>
      )}

      <div className="flex-1 min-h-0 grid grid-cols-2 gap-4">
        <AgentOutput />
        <DiffViewer />
      </div>

      {isDone && (
        <div className="flex flex-col items-center gap-2 p-4 bg-green-950/20 border border-green-900 rounded-xl">
          <CheckCircle size={32} className="text-green-400" />
          <p className="text-green-400 font-semibold">All checks pass — ready to merge!</p>
          <p className="text-slate-500 text-xs">
            Completed in {sdlcState.iterations} iteration{sdlcState.iterations !== 1 ? 's' : ''}.
          </p>
        </div>
      )}
    </div>
  );
}
