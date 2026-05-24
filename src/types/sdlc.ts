export type SDLCStage = 'setup' | 'ingest' | 'plan' | 'build' | 'commit' | 'review' | 'fix';

export interface StageInfo {
  id: SDLCStage;
  label: string;
  description: string;
  color: string;
}

export const STAGES: StageInfo[] = [
  { id: 'ingest', label: 'Ingest', description: 'Analyse requirements', color: '#3b82f6' },
  { id: 'plan', label: 'Plan', description: 'Generate Jira stories', color: '#8b5cf6' },
  { id: 'build', label: 'Build', description: 'TDD implementation', color: '#f59e0b' },
  { id: 'commit', label: 'Commit', description: 'Commit & open PR', color: '#10b981' },
  { id: 'review', label: 'Review', description: 'Agent code review', color: '#eab308' },
  { id: 'fix', label: 'Fix', description: 'Auto-fix loop', color: '#ef4444' },
];

export interface JiraCard {
  id: string;
  summary: string;
  points: number;
  labels: string[];
  url: string;
  subtasks: string[];
}

export interface SDLCState {
  stage: string;
  // Ingest
  source?: string;
  epic?: string;
  stories?: string[];
  acceptance_criteria?: string[];
  nfr?: string[];
  out_of_scope?: string[];
  open_questions?: string[];
  answered_questions?: Record<string, string>;
  // Plan
  jira_project?: string;
  cards?: JiraCard[];
  // Build
  current_card?: string;
  branch?: string;
  test_count?: number;
  coverage_pct?: number;
  // Commit
  pr_url?: string;
  pr_number?: number;
  commit_sha?: string;
  // Review
  review_result?: 'REQUEST_CHANGES' | 'APPROVE';
  issues_count?: number;
  ci_passing?: boolean;
  tests_passing?: boolean;
  // Fix
  iterations?: number;
  final_status?: string;
  timestamp?: string;
}

export interface ProjectConfig {
  local_folder: string;
  git_url?: string;
  jira_project_key?: string;
  confluence_url?: string;
}

export interface AgentMessage {
  id: string;
  event_type: 'text' | 'tool_use' | 'tool_result' | 'error' | 'system';
  content: string;
  tool_name?: string;
  timestamp: number;
}

export interface FileDiff {
  filename: string;
  status: 'added' | 'modified' | 'deleted' | 'untracked';
}

export type WsIncoming =
  | { type: 'stream'; payload: { event_type: string; content: string; tool_name?: string } }
  | { type: 'stage-start'; payload: { stage: string } }
  | { type: 'stage-complete'; payload: { stage: string; state: SDLCState } }
  | { type: 'error'; payload: { message: string } }
  | { type: 'cancelled' }
  | { type: 'state'; payload: SDLCState }
  | { type: 'diff'; payload: { diff: string; files: FileDiff[] } };
