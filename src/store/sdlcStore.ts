import { create } from 'zustand';
import type { SDLCStage, SDLCState, ProjectConfig, AgentMessage, FileDiff } from '../types/sdlc';

interface SDLCStore {
  // UI navigation
  currentStep: SDLCStage;
  setCurrentStep: (step: SDLCStage) => void;

  // Quick dev mode — skip Ingest & Plan, jump straight to Build
  isQuickMode: boolean;
  setQuickMode: (v: boolean) => void;

  // Project configuration
  projectConfig: ProjectConfig | null;
  setProjectConfig: (cfg: ProjectConfig) => void;

  // Pipeline state (mirrors sdlc-state.json)
  sdlcState: SDLCState;
  setSdlcState: (state: SDLCState) => void;

  // Agent output
  messages: AgentMessage[];
  addMessage: (msg: Omit<AgentMessage, 'id' | 'timestamp'>) => void;
  clearMessages: () => void;

  // Agent running status
  isRunning: boolean;
  setIsRunning: (v: boolean) => void;

  // Code diff
  diff: string;
  changedFiles: FileDiff[];
  setDiff: (diff: string, files: FileDiff[]) => void;
}

export const useSDLCStore = create<SDLCStore>((set) => ({
  currentStep: 'setup',
  setCurrentStep: (step) => set({ currentStep: step }),

  isQuickMode: false,
  setQuickMode: (v) => set({ isQuickMode: v }),

  projectConfig: null,
  setProjectConfig: (cfg) => set({ projectConfig: cfg }),

  sdlcState: { stage: 'setup' },
  setSdlcState: (state) => set({ sdlcState: state }),

  messages: [],
  addMessage: (msg) =>
    set((s) => ({
      messages: [
        ...s.messages,
        { ...msg, id: crypto.randomUUID(), timestamp: Date.now() },
      ],
    })),
  clearMessages: () => set({ messages: [] }),

  isRunning: false,
  setIsRunning: (v) => set({ isRunning: v }),

  diff: '',
  changedFiles: [],
  setDiff: (diff, files) => set({ diff, changedFiles: files }),
}));
