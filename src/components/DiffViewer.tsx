import { useState } from 'react';
import { GitCommit, FileText, FilePlus, FileMinus, RefreshCw } from 'lucide-react';
import { useSDLCStore } from '../store/sdlcStore';
import { useWebSocket } from '../hooks/useWebSocket';
import clsx from 'clsx';

function parseDiffBlocks(raw: string) {
  const files: { header: string; lines: { type: 'add' | 'remove' | 'context' | 'header'; text: string }[] }[] = [];
  let current: (typeof files)[0] | null = null;

  for (const line of raw.split('\n')) {
    if (line.startsWith('diff --git') || line.startsWith('--- ') || line.startsWith('+++ ')) {
      if (line.startsWith('diff --git')) {
        current = { header: line.replace('diff --git a/', '').split(' b/')[0], lines: [] };
        files.push(current);
      }
      continue;
    }
    if (!current) continue;
    if (line.startsWith('@@')) {
      current.lines.push({ type: 'header', text: line });
    } else if (line.startsWith('+')) {
      current.lines.push({ type: 'add', text: line });
    } else if (line.startsWith('-')) {
      current.lines.push({ type: 'remove', text: line });
    } else {
      current.lines.push({ type: 'context', text: line });
    }
  }

  return files;
}

const statusIcon = (s: string) => {
  if (s === 'added' || s === 'untracked') return <FilePlus size={13} className="text-green-400" />;
  if (s === 'deleted') return <FileMinus size={13} className="text-red-400" />;
  return <FileText size={13} className="text-yellow-400" />;
};

export function DiffViewer() {
  const { diff, changedFiles } = useSDLCStore();
  const { requestDiff } = useWebSocket();
  const [selectedFile, setSelectedFile] = useState<string | null>(null);

  const blocks = parseDiffBlocks(diff);
  const displayBlock = selectedFile
    ? blocks.find((b) => b.header.includes(selectedFile.split('/').pop()!))
    : blocks[0];

  return (
    <div className="flex flex-col h-full bg-[#0a0a1f] rounded-xl border border-slate-800 overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-2 bg-[#12122a] border-b border-slate-800">
        <div className="flex items-center gap-2 text-xs text-slate-400">
          <GitCommit size={14} />
          <span>Code Changes</span>
          {changedFiles.length > 0 && (
            <span className="text-slate-500">({changedFiles.length} files)</span>
          )}
        </div>
        <button
          onClick={requestDiff}
          className="flex items-center gap-1 text-xs text-slate-600 hover:text-slate-400 transition-colors"
        >
          <RefreshCw size={12} />
          Refresh
        </button>
      </div>

      {changedFiles.length === 0 ? (
        <div className="flex-1 flex items-center justify-center text-slate-600 text-xs flex-col gap-2">
          <GitCommit size={32} className="opacity-30" />
          <p>No changes yet. Run Build or Fix to see code changes here.</p>
          <button
            onClick={requestDiff}
            className="mt-2 px-3 py-1 bg-slate-800 rounded text-slate-400 hover:bg-slate-700 transition-colors"
          >
            Check for changes
          </button>
        </div>
      ) : (
        <div className="flex flex-1 overflow-hidden">
          {/* File list */}
          <div className="w-48 flex-shrink-0 border-r border-slate-800 overflow-y-auto">
            {changedFiles.map((f) => (
              <button
                key={f.filename}
                onClick={() => setSelectedFile(f.filename)}
                className={clsx(
                  'flex items-center gap-2 w-full px-3 py-2 text-xs text-left truncate hover:bg-slate-800 transition-colors',
                  selectedFile === f.filename && 'bg-slate-800 text-slate-100',
                  selectedFile !== f.filename && 'text-slate-400'
                )}
              >
                {statusIcon(f.status)}
                <span className="truncate">{f.filename.split('/').pop()}</span>
              </button>
            ))}
          </div>

          {/* Diff content */}
          <div className="flex-1 overflow-auto font-mono text-[0.72rem] leading-5">
            {displayBlock ? (
              <div>
                <div className="px-3 py-1.5 bg-slate-900 text-slate-400 border-b border-slate-800 text-xs">
                  {displayBlock.header}
                </div>
                {displayBlock.lines.map((line, i) => (
                  <div
                    key={i}
                    className={clsx(
                      'px-3 whitespace-pre',
                      line.type === 'add' && 'diff-add',
                      line.type === 'remove' && 'diff-remove',
                      line.type === 'context' && 'diff-context',
                      line.type === 'header' && 'text-indigo-400 bg-indigo-950/30'
                    )}
                  >
                    {line.text || ' '}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-slate-600 text-xs p-4">Select a file to view diff.</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
