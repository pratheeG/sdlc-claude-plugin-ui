import { Play, Square, ThumbsUp, ThumbsDown, ExternalLink } from 'lucide-react';
import { useSDLCStore } from '../store/sdlcStore';
import { useWebSocket } from '../hooks/useWebSocket';
import { AgentOutput } from '../components/AgentOutput';
import { DiffViewer } from '../components/DiffViewer';
import clsx from 'clsx';

export function ReviewPage() {
  const { sdlcState, isRunning, setCurrentStep } = useSDLCStore();
  const { runStage, cancel } = useWebSocket();

  const handleRun = () => runStage('review');

  const reviewResult = sdlcState.review_result;
  const isApproved = reviewResult === 'APPROVE';
  const hasChanges = reviewResult === 'REQUEST_CHANGES';

  return (
    <div className="flex flex-col h-full p-6 gap-4">
      {/* Header */}
      <div className="flex items-center gap-4 flex-wrap">
        {sdlcState.pr_url && (
          <a href={sdlcState.pr_url} target="_blank" rel="noopener noreferrer"
            className="flex items-center gap-2 text-xs px-3 py-1.5 bg-[#12122a] border border-slate-800 rounded-lg text-yellow-400 hover:text-yellow-300">
            <ExternalLink size={12} /> PR #{sdlcState.pr_number}
          </a>
        )}

        {reviewResult && (
          <div className={clsx(
            'flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-medium',
            isApproved ? 'bg-green-950/30 border-green-900 text-green-400' : 'bg-red-950/30 border-red-900 text-red-400'
          )}>
            {isApproved ? <ThumbsUp size={12} /> : <ThumbsDown size={12} />}
            {isApproved ? 'Approved' : `Changes requested (${sdlcState.issues_count} issues)`}
          </div>
        )}

        <div className="ml-auto">
          {isRunning ? (
            <button onClick={cancel} className="flex items-center gap-2 px-4 py-2 bg-red-600 hover:bg-red-500 text-white rounded-lg text-sm font-medium transition-colors">
              <Square size={14} /> Stop
            </button>
          ) : (
            <button onClick={handleRun} className="flex items-center gap-2 px-4 py-2 bg-yellow-600 hover:bg-yellow-500 text-white rounded-lg text-sm font-medium transition-colors">
              <Play size={14} /> Start Review
            </button>
          )}
        </div>
      </div>

      {/* Checklist */}
      <div className="grid grid-cols-3 gap-2 text-xs">
        {[
          { label: 'Tests passing', value: sdlcState.tests_passing },
          { label: 'CI passing', value: sdlcState.ci_passing },
          { label: 'Review done', value: !!reviewResult },
        ].map(({ label, value }) => (
          <div key={label} className={clsx(
            'flex items-center gap-2 px-3 py-2 rounded-lg border',
            value === true ? 'bg-green-950/20 border-green-900 text-green-400' :
            value === false ? 'bg-red-950/20 border-red-900 text-red-400' :
            'bg-slate-900 border-slate-800 text-slate-500'
          )}>
            <span>{value === true ? '✅' : value === false ? '❌' : '⏳'}</span>
            <span>{label}</span>
          </div>
        ))}
      </div>

      <div className="flex-1 min-h-0 grid grid-cols-2 gap-4">
        <AgentOutput />
        <DiffViewer />
      </div>

      {reviewResult && (
        <div className="flex gap-3">
          {hasChanges && (
            <button onClick={() => setCurrentStep('fix')}
              className="flex-1 py-2 bg-red-600 hover:bg-red-500 text-white rounded-lg text-sm font-medium transition-colors">
              Run Auto-Fix →
            </button>
          )}
          {isApproved && (
            <div className="flex-1 py-2 bg-green-800/50 text-green-400 rounded-lg text-sm font-medium text-center border border-green-900">
              ✅ Ready to merge!
            </div>
          )}
        </div>
      )}
    </div>
  );
}
