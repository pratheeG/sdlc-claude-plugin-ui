import { useEffect } from 'react';
import { Bot, FolderGit2, RotateCcw, Settings } from 'lucide-react';
import { useSDLCStore } from './store/sdlcStore';
import { useWebSocket } from './hooks/useWebSocket';
import { StepProgress } from './components/StepProgress';
import { SetupPage } from './pages/SetupPage';
import { IngestPage } from './pages/IngestPage';
import { PlanPage } from './pages/PlanPage';
import { BuildPage } from './pages/BuildPage';
import { CommitPage } from './pages/CommitPage';
import { ReviewPage } from './pages/ReviewPage';
import { FixPage } from './pages/FixPage';
import type { SDLCStage } from './types/sdlc';

function Header() {
  const { projectConfig, setCurrentStep, sdlcState, isRunning } = useSDLCStore();

  const reset = async () => {
    if (!confirm('Reset the SDLC pipeline? This clears the state file.')) return;
    await fetch('/api/project/reset', { method: 'POST' });
    window.location.reload();
  };

  return (
    <header className="flex items-center justify-between px-6 py-3 bg-[#0a0a1f] border-b border-slate-800">
      <div className="flex items-center gap-3">
        <div className="w-7 h-7 rounded-lg bg-indigo-600 flex items-center justify-center">
          <Bot size={16} />
        </div>
        <span className="font-semibold text-slate-100">SDLC Agent</span>
        <span className="text-slate-600 text-xs">powered by Claude Code</span>
      </div>

      <div className="flex items-center gap-3">
        {isRunning && (
          <span className="flex items-center gap-1.5 text-xs text-indigo-400">
            <span className="animate-pulse inline-block w-1.5 h-1.5 rounded-full bg-indigo-400" />
            Agent running
          </span>
        )}
        {projectConfig && (
          <button
            onClick={() => setCurrentStep('setup')}
            className="flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-300 px-2 py-1.5 rounded-lg hover:bg-slate-800 transition-colors"
          >
            <FolderGit2 size={13} />
            <span className="max-w-32 truncate">{projectConfig.local_folder.split(/[\\/]/).pop()}</span>
          </button>
        )}
        {sdlcState.stage !== 'setup' && (
          <button
            onClick={reset}
            title="Reset pipeline"
            className="flex items-center gap-1.5 text-xs text-slate-600 hover:text-red-400 px-2 py-1.5 rounded-lg hover:bg-slate-800 transition-colors"
          >
            <RotateCcw size={13} />
          </button>
        )}
        <button
          onClick={() => setCurrentStep('setup')}
          className="p-1.5 text-slate-600 hover:text-slate-300 rounded-lg hover:bg-slate-800 transition-colors"
        >
          <Settings size={14} />
        </button>
      </div>
    </header>
  );
}

const PAGE_MAP: Record<SDLCStage | 'commit', React.ComponentType> = {
  setup: SetupPage,
  ingest: IngestPage,
  plan: PlanPage,
  build: BuildPage,
  commit: CommitPage,
  review: ReviewPage,
  fix: FixPage,
};

export default function App() {
  const { currentStep, setProjectConfig, setSdlcState, setCurrentStep } = useSDLCStore();

  // Initialise shared WebSocket singleton
  useWebSocket();

  // Restore server-side project state on load
  useEffect(() => {
    fetch('/api/project/status')
      .then((r) => r.json())
      .then((data) => {
        if (data.configured && data.config) {
          setProjectConfig(data.config);
          if (data.state) {
            setSdlcState(data.state);
            const stage = data.state.stage as SDLCStage;
            if (stage && stage !== 'setup') {
              setCurrentStep(stage);
            }
          }
        }
      })
      .catch(() => {});
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const Page = PAGE_MAP[currentStep as keyof typeof PAGE_MAP] || SetupPage;

  return (
    <div className="flex flex-col h-screen overflow-hidden">
      <Header />
      {currentStep !== 'setup' && <StepProgress />}
      <main className="flex-1 min-h-0 overflow-hidden">
        <Page />
      </main>
    </div>
  );
}
