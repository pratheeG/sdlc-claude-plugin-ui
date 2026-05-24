import { useState } from 'react';
import { FolderOpen, GitBranch, Link, Key, Loader2, CheckCircle, Zap } from 'lucide-react';
import { useSDLCStore } from '../store/sdlcStore';
import clsx from 'clsx';

export function SetupPage() {
  const { setProjectConfig, setCurrentStep, setQuickMode } = useSDLCStore();
  const [localFolder, setLocalFolder] = useState('');
  const [gitUrl, setGitUrl] = useState('');
  const [jiraKey, setJiraKey] = useState('');
  const [confluenceUrl, setConfluenceUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [picking, setPicking] = useState(false);
  const [error, setError] = useState('');
  const [cloneMode, setCloneMode] = useState(false);
  const [cloning, setCloning] = useState(false);

  const pickFolder = async () => {
    setPicking(true);
    try {
      const res = await fetch('/api/project/pick-folder', { method: 'POST' });
      if (!res.ok) throw new Error('No folder selected');
      const { path } = await res.json();
      setLocalFolder(path);
    } catch {
      // User cancelled – no-op
    } finally {
      setPicking(false);
    }
  };

  /** Call /api/project/setup and return true on success */
  const callSetup = async (nextStep: 'ingest' | 'build', quickMode: boolean) => {
    if (!localFolder.trim()) { setError('Please select or enter a project folder'); return false; }
    setLoading(true); setError('');
    try {
      const res = await fetch('/api/project/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          local_folder: localFolder,
          git_url: gitUrl || null,
          jira_project_key: jiraKey || null,
          confluence_url: confluenceUrl || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || 'Setup failed');
      setProjectConfig({
        local_folder: localFolder,
        git_url: gitUrl || undefined,
        jira_project_key: jiraKey || undefined,
        confluence_url: confluenceUrl || undefined,
      });
      setQuickMode(quickMode);
      setCurrentStep(nextStep);
      return true;
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : String(e));
      return false;
    } finally {
      setLoading(false);
    }
  };

  const cloneAndSetup = async () => {
    if (!gitUrl.trim()) { setError('Git URL is required for cloning'); return; }
    setCloning(true); setError('');
    try {
      const res = await fetch('/api/project/clone', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ git_url: gitUrl }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || 'Clone failed');
      setLocalFolder(data.local_folder);
      setProjectConfig({ local_folder: data.local_folder, git_url: gitUrl, jira_project_key: jiraKey, confluence_url: confluenceUrl });
      setQuickMode(false);
      setCurrentStep('ingest');
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setCloning(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto py-10 px-4">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-100 mb-2">Set up your project</h1>
        <p className="text-slate-400 text-sm">
          Link a local git folder to get started. You can run the full SDLC pipeline
          or jump straight to development if you already know what to build.
        </p>
      </div>

      {/* Mode tabs */}
      {!cloneMode && (
        <div className="flex mb-6 border border-slate-700 rounded-lg overflow-hidden">
          <button
            onClick={() => setCloneMode(false)}
            className="flex-1 py-2.5 text-sm font-medium bg-indigo-600 text-white"
          >
            <span className="flex items-center justify-center gap-2"><FolderOpen size={15} /> Local Folder</span>
          </button>
          <button
            onClick={() => setCloneMode(true)}
            className="flex-1 py-2.5 text-sm font-medium text-slate-400 hover:text-slate-200 transition-colors"
          >
            <span className="flex items-center justify-center gap-2"><GitBranch size={15} /> Clone from URL</span>
          </button>
        </div>
      )}
      {cloneMode && (
        <div className="flex mb-6 border border-slate-700 rounded-lg overflow-hidden">
          <button
            onClick={() => setCloneMode(false)}
            className="flex-1 py-2.5 text-sm font-medium text-slate-400 hover:text-slate-200 transition-colors"
          >
            <span className="flex items-center justify-center gap-2"><FolderOpen size={15} /> Local Folder</span>
          </button>
          <button
            onClick={() => setCloneMode(true)}
            className="flex-1 py-2.5 text-sm font-medium bg-indigo-600 text-white"
          >
            <span className="flex items-center justify-center gap-2"><GitBranch size={15} /> Clone from URL</span>
          </button>
        </div>
      )}

      <div className="space-y-4">
        {/* Local folder */}
        {!cloneMode && (
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">Project folder path *</label>
            <div className="flex gap-2">
              <input
                type="text"
                value={localFolder}
                onChange={(e) => setLocalFolder(e.target.value)}
                placeholder="C:\Users\you\projects\my-app"
                className="flex-1 bg-[#12122a] border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-100 placeholder-slate-600 focus:outline-none focus:border-indigo-500"
              />
              <button
                onClick={pickFolder}
                disabled={picking}
                className="flex items-center gap-2 px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-sm text-slate-300 hover:bg-slate-700 transition-colors disabled:opacity-50"
              >
                {picking ? <Loader2 size={14} className="animate-spin" /> : <FolderOpen size={14} />}
                Browse
              </button>
            </div>
          </div>
        )}

        {/* Git URL */}
        <div>
          <label className="block text-xs font-medium text-slate-400 mb-1.5">
            {cloneMode ? 'Git URL to clone *' : 'Git URL (optional)'}
          </label>
          <div className="flex items-center gap-2 bg-[#12122a] border border-slate-700 rounded-lg px-3 py-2">
            <Link size={14} className="text-slate-500 flex-shrink-0" />
            <input
              type="text"
              value={gitUrl}
              onChange={(e) => setGitUrl(e.target.value)}
              placeholder="https://github.com/org/repo.git"
              className="flex-1 bg-transparent text-sm text-slate-100 placeholder-slate-600 focus:outline-none"
            />
          </div>
        </div>

        {/* Jira key — optional for quick-dev mode */}
        <div>
          <label className="block text-xs font-medium text-slate-400 mb-1.5">
            Jira project key <span className="text-slate-600">(optional — needed for Plan stage)</span>
          </label>
          <div className="flex items-center gap-2 bg-[#12122a] border border-slate-700 rounded-lg px-3 py-2">
            <Key size={14} className="text-slate-500 flex-shrink-0" />
            <input
              type="text"
              value={jiraKey}
              onChange={(e) => setJiraKey(e.target.value.toUpperCase())}
              placeholder="PROJ"
              className="flex-1 bg-transparent text-sm text-slate-100 placeholder-slate-600 focus:outline-none uppercase"
            />
          </div>
        </div>

        {/* Confluence URL */}
        <div>
          <label className="block text-xs font-medium text-slate-400 mb-1.5">
            Confluence requirements URL <span className="text-slate-600">(optional)</span>
          </label>
          <div className="flex items-center gap-2 bg-[#12122a] border border-slate-700 rounded-lg px-3 py-2">
            <Link size={14} className="text-slate-500 flex-shrink-0" />
            <input
              type="text"
              value={confluenceUrl}
              onChange={(e) => setConfluenceUrl(e.target.value)}
              placeholder="https://your-domain.atlassian.net/wiki/spaces/..."
              className="flex-1 bg-transparent text-sm text-slate-100 placeholder-slate-600 focus:outline-none"
            />
          </div>
        </div>

        {error && (
          <div className="p-3 bg-red-950/40 border border-red-800 rounded-lg text-red-400 text-sm">
            {error}
          </div>
        )}

        {/* ── Action buttons ── */}
        {cloneMode ? (
          <button
            onClick={cloneAndSetup}
            disabled={cloning}
            className="w-full flex items-center justify-center gap-2 py-3 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-medium rounded-lg transition-colors"
          >
            {cloning
              ? <><Loader2 size={16} className="animate-spin" /> Cloning…</>
              : <><CheckCircle size={16} /> Clone & Configure</>}
          </button>
        ) : (
          <div className="flex flex-col gap-3 pt-1">
            {/* Full pipeline */}
            <button
              onClick={() => callSetup('ingest', false)}
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 py-3 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-medium rounded-lg transition-colors"
            >
              {loading
                ? <><Loader2 size={16} className="animate-spin" /> Setting up…</>
                : <><CheckCircle size={16} /> Configure & Start Full Pipeline</>}
            </button>

            {/* Divider */}
            <div className="flex items-center gap-3">
              <div className="flex-1 h-px bg-slate-800" />
              <span className="text-xs text-slate-600">or</span>
              <div className="flex-1 h-px bg-slate-800" />
            </div>

            {/* Quick dev shortcut */}
            <button
              onClick={() => callSetup('build', true)}
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 py-3 bg-amber-700 hover:bg-amber-600 disabled:opacity-50 text-white font-medium rounded-lg transition-colors"
            >
              <Zap size={16} />
              Skip to Development
            </button>
            <p className="text-center text-xs text-slate-600 -mt-1">
              Skip Ingest &amp; Plan — describe your feature directly in the Build phase.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
