import { Check, Zap } from 'lucide-react';
import { STAGES } from '../types/sdlc';
import { useSDLCStore } from '../store/sdlcStore';
import clsx from 'clsx';

const STAGE_ORDER = STAGES.map((s) => s.id);

export function StepProgress() {
  const { currentStep, sdlcState, setCurrentStep, projectConfig, isQuickMode } = useSDLCStore();

  // Use whichever is further along: the state-file stage OR the current UI step.
  const stateIdx   = STAGE_ORDER.indexOf(sdlcState.stage as never);
  const currentIdx = STAGE_ORDER.indexOf(currentStep as never);
  const reachedIdx = Math.max(stateIdx, currentIdx);

  const canNavigateTo = (stageId: string) => {
    if (!projectConfig) return false;
    // Quick-dev mode unlocks every stage so developers can jump freely
    if (isQuickMode) return true;
    const idx = STAGE_ORDER.indexOf(stageId as never);
    return idx <= reachedIdx + 1;
  };

  return (
    <nav className="flex items-center gap-0 overflow-x-auto py-4 px-6 bg-[#12122a] border-b border-slate-800 relative">
      {isQuickMode && (
        <span className="flex items-center gap-1 mr-4 px-2 py-1 bg-amber-900/40 border border-amber-700 rounded text-xs text-amber-400 flex-shrink-0">
          <Zap size={11} /> Quick Dev
        </span>
      )}
      {STAGES.map((stage, idx) => {
        const isCompleted = STAGE_ORDER.indexOf(stage.id) <= reachedIdx;
        const isCurrent   = currentStep === stage.id;
        const isClickable = canNavigateTo(stage.id);

        return (
          <div key={stage.id} className="flex items-center flex-shrink-0">
            {idx > 0 && (
              <div className={clsx('w-8 h-0.5 mx-1', isCompleted ? 'bg-indigo-500' : 'bg-slate-700')} />
            )}

            <button
              onClick={() => isClickable && setCurrentStep(stage.id)}
              disabled={!isClickable}
              className={clsx(
                'flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium transition-all',
                isCurrent && 'ring-2 ring-offset-1 ring-offset-[#12122a]',
                isCompleted
                  ? 'bg-indigo-600 text-white'
                  : isCurrent
                  ? 'bg-slate-800 text-slate-100 border border-slate-600'
                  : 'text-slate-500 hover:text-slate-300',
                !isClickable && 'cursor-not-allowed opacity-40'
              )}
              style={isCurrent ? { borderColor: stage.color } : {}}
            >
              <span
                className={clsx(
                  'w-5 h-5 rounded-full flex items-center justify-center text-xs border',
                  isCompleted
                    ? 'bg-indigo-500 border-indigo-500 text-white'
                    : isCurrent
                    ? 'border-slate-400 text-slate-300'
                    : 'border-slate-600 text-slate-600'
                )}
                style={isCurrent ? { borderColor: stage.color, color: stage.color } : {}}
              >
                {isCompleted ? <Check size={10} /> : idx + 1}
              </span>
              <span className="hidden sm:inline">{stage.label}</span>
            </button>
          </div>
        );
      })}
    </nav>
  );
}
