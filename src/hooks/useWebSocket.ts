import { useEffect, useRef, useCallback } from 'react';
import { useSDLCStore } from '../store/sdlcStore';
import type { WsIncoming, SDLCStage } from '../types/sdlc';

const WS_URL = 'ws://localhost:3001/ws';

const STAGE_ORDER: SDLCStage[] = ['ingest', 'plan', 'build', 'commit', 'review', 'fix'];

// Module-level singleton so all callers share one connection
let _ws: WebSocket | null = null;
let _reconnectTimer: number | null = null;
const _pendingMessages: string[] = [];

function getStore() {
  return useSDLCStore.getState();
}

function handleMessage(data: WsIncoming) {
  const store = getStore();
  switch (data.type) {
    case 'stream': {
      const { event_type, content, tool_name } = data.payload;
      store.addMessage({ event_type: event_type as never, content, tool_name });
      break;
    }
    case 'stage-start':
      store.setIsRunning(true);
      store.addMessage({ event_type: 'system', content: `▶ Starting ${data.payload.stage} stage…` });
      break;

    case 'stage-complete': {
      store.setIsRunning(false);
      const completedStage = data.payload.stage as SDLCStage;
      const incomingState = data.payload.state;

      // Guarantee sdlcState.stage is at least as advanced as what just completed.
      const stateStageIdx = STAGE_ORDER.indexOf((incomingState.stage ?? '') as SDLCStage);
      const completedIdx  = STAGE_ORDER.indexOf(completedStage);
      if (completedIdx > stateStageIdx) {
        incomingState.stage = completedStage;
      }

      store.setSdlcState(incomingState);
      store.setCurrentStep(completedStage);
      store.addMessage({ event_type: 'system', content: `✅ ${completedStage} stage complete.` });

      // Auto-refresh state from the API after a short delay.
      // Claude may flush sdlc-state.json slightly after the process exits.
      setTimeout(async () => {
        try {
          const res = await fetch('/api/sdlc/state');
          if (res.ok) {
            const fresh = await res.json();
            // Only update if the refreshed state has more data (e.g. cards populated)
            const freshStageIdx = STAGE_ORDER.indexOf((fresh.stage ?? '') as SDLCStage);
            const currentIdx = STAGE_ORDER.indexOf(
              (useSDLCStore.getState().sdlcState.stage ?? '') as SDLCStage
            );
            if (freshStageIdx >= currentIdx) {
              useSDLCStore.getState().setSdlcState(fresh);
            }
          }
        } catch { /* ignore — user can hit Refresh manually */ }
      }, 1500);

      break;
    }

    case 'error':
      store.setIsRunning(false);
      store.addMessage({ event_type: 'error', content: `❌ ${data.payload.message}` });
      break;

    case 'cancelled':
      store.setIsRunning(false);
      store.addMessage({ event_type: 'system', content: '⏹ Agent cancelled.' });
      break;

    case 'state':
      store.setSdlcState(data.payload);
      break;

    case 'diff':
      store.setDiff(data.payload.diff, data.payload.files);
      break;
  }
}

function connect() {
  if (_ws && (_ws.readyState === WebSocket.OPEN || _ws.readyState === WebSocket.CONNECTING)) return;

  const ws = new WebSocket(WS_URL);
  _ws = ws;

  ws.onopen = () => {
    while (_pendingMessages.length > 0) {
      ws.send(_pendingMessages.shift()!);
    }
    ws.send(JSON.stringify({ type: 'get-state' }));
  };

  ws.onmessage = (ev) => {
    try {
      handleMessage(JSON.parse(ev.data));
    } catch {
      // ignore malformed
    }
  };

  ws.onclose = () => {
    _ws = null;
    if (_reconnectTimer) clearTimeout(_reconnectTimer);
    _reconnectTimer = window.setTimeout(connect, 3000);
  };

  ws.onerror = () => ws.close();
}

function rawSend(msg: object) {
  const str = JSON.stringify(msg);
  if (_ws?.readyState === WebSocket.OPEN) {
    _ws.send(str);
  } else {
    _pendingMessages.push(str);
    connect();
  }
}

export function useWebSocket() {
  const initialized = useRef(false);

  useEffect(() => {
    if (!initialized.current) {
      initialized.current = true;
      connect();
    }
  }, []);

  const runStage = useCallback((stage: string, args?: string) => {
    rawSend({ type: 'run-stage', stage, args: args ?? '' });
  }, []);

  const cancel = useCallback(() => rawSend({ type: 'cancel' }), []);

  const requestDiff = useCallback(() => rawSend({ type: 'get-diff' }), []);

  return { runStage, cancel, requestDiff };
}
