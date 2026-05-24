import { useRef, useEffect, useState } from 'react';
import { ChevronDown, ChevronRight, Terminal, Wrench, FileText, AlertCircle, Info } from 'lucide-react';
import { useSDLCStore } from '../store/sdlcStore';
import type { AgentMessage } from '../types/sdlc';
import clsx from 'clsx';

function ToolBlock({ msg }: { msg: AgentMessage }) {
  const [expanded, setExpanded] = useState(false);
  const isResult = msg.event_type === 'tool_result';
  const label = isResult ? 'Tool result' : msg.tool_name || 'Tool';

  return (
    <div className={clsx('my-1 rounded border text-xs', isResult ? 'border-slate-700 bg-[#0d0d1a]' : 'border-indigo-800 bg-[#0a0a1f]')}>
      <button
        className="flex items-center gap-2 w-full px-3 py-1.5 text-left"
        onClick={() => setExpanded((v) => !v)}
      >
        {expanded ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
        <Wrench size={12} className={isResult ? 'text-slate-500' : 'text-indigo-400'} />
        <span className={isResult ? 'text-slate-500' : 'text-indigo-300'}>{label}</span>
      </button>
      {expanded && (
        <pre className="px-3 pb-2 text-slate-400 overflow-x-auto whitespace-pre-wrap break-all max-h-48">
          {msg.content}
        </pre>
      )}
    </div>
  );
}

function MessageRow({ msg }: { msg: AgentMessage }) {
  if (msg.event_type === 'tool_use' || msg.event_type === 'tool_result') {
    return <ToolBlock msg={msg} />;
  }

  const icons: Record<string, React.ReactNode> = {
    text: <FileText size={12} className="text-slate-500 mt-0.5 flex-shrink-0" />,
    error: <AlertCircle size={12} className="text-red-400 mt-0.5 flex-shrink-0" />,
    system: <Info size={12} className="text-indigo-400 mt-0.5 flex-shrink-0" />,
  };

  return (
    <div className={clsx('flex gap-2 px-1 py-0.5',
      msg.event_type === 'error' && 'text-red-400',
      msg.event_type === 'system' && 'text-indigo-400',
      msg.event_type === 'text' && 'text-slate-200',
    )}>
      {icons[msg.event_type] || null}
      <pre className="flex-1 whitespace-pre-wrap break-words font-mono text-[0.75rem] leading-relaxed">
        {msg.content}
      </pre>
    </div>
  );
}

export function AgentOutput() {
  const { messages, isRunning, clearMessages } = useSDLCStore();
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  return (
    <div className="flex flex-col h-full bg-[#0a0a1f] rounded-xl border border-slate-800 overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-2 bg-[#12122a] border-b border-slate-800">
        <div className="flex items-center gap-2 text-xs text-slate-400">
          <Terminal size={14} />
          <span>Agent Output</span>
          {isRunning && (
            <span className="flex items-center gap-1 text-indigo-400">
              <span className="animate-pulse">●</span> running
            </span>
          )}
        </div>
        <button
          onClick={clearMessages}
          className="text-xs text-slate-600 hover:text-slate-400 transition-colors"
        >
          Clear
        </button>
      </div>

      {/* Output */}
      <div className="flex-1 overflow-y-auto p-3 agent-output">
        {messages.length === 0 ? (
          <p className="text-slate-600 text-xs text-center mt-8">
            Agent output will appear here when you run a stage.
          </p>
        ) : (
          messages.map((msg) => <MessageRow key={msg.id} msg={msg} />)
        )}
        <div ref={bottomRef} />
      </div>
    </div>
  );
}
