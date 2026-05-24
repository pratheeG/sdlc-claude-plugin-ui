# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Architecture

**Frontend**: React 18 + TypeScript + Vite + Tailwind CSS  
**Backend**: Python FastAPI with WebSocket support  
**Agent**: Spawns the `claude` CLI in `--print --output-format stream-json` mode, streaming events to the browser over WebSocket

```
Browser (React, port 5173)
    ↕  HTTP REST + WebSocket (proxied to :3001)
FastAPI backend (port 3001)
    ↕  child_process: claude --print --output-format stream-json
Claude Code CLI (operates on the linked local project folder)
```

## Commands

### Development
```bash
# Install frontend deps
npm install

# Install Python backend deps
pip install -r requirements.txt

# Start frontend (Vite dev server on :5173)
npm run dev

# Start backend (FastAPI on :3001) — separate terminal
python -m uvicorn backend.main:app --reload --port 3001
```

### Production build
```bash
npm run build          # Vite builds to dist/
# Serve dist/ via any static host; run uvicorn without --reload
```

## Key files

| Path | Purpose |
|------|---------|
| `backend/main.py` | FastAPI app entry point, WebSocket endpoint |
| `backend/websocket_manager.py` | WebSocket message router; spawns Claude Code per stage |
| `backend/claude_code_service.py` | `stream_claude_code()` — async generator over claude CLI stdout |
| `backend/skills/*.py` | Each file exports `build_prompt(state, config, args) -> str` |
| `backend/state_service.py` | In-memory + `.claude/sdlc-state.json` persistence |
| `backend/git_service.py` | git clone, diff, changed-files, Windows folder picker |
| `src/hooks/useWebSocket.ts` | Module-level singleton WebSocket; feeds Zustand store |
| `src/store/sdlcStore.ts` | Single Zustand store (state, messages, diff, isRunning) |
| `src/pages/*.tsx` | One page per SDLC stage |

## SDLC pipeline stages

| Stage | Trigger | Key output |
|-------|---------|-----------|
| Ingest | Git URL / Confluence URL / local folder | `sdlc-state.json` with stories + acceptance criteria |
| Plan | Jira project key | Jira cards created; `cards[]` in state |
| Build | Jira card ID | Feature branch + TDD tests + impl; `branch`, `coverage_pct` |
| Commit | (no args) | Git commit + GitHub PR; `pr_url`, `pr_number` |
| Review | (no args) | PR review posted; `review_result` |
| Fix | (no args) | Auto-fix loop (max 5 iterations); `final_status` |

State flows through `.claude/sdlc-state.json` in the **linked project folder** (not this repo).

## Environment variables

Copy `.env.example` → `.env` and fill in:
- `ANTHROPIC_API_KEY` — required for Claude Code CLI
- `ATLASSIAN_URL`, `ATLASSIAN_EMAIL`, `ATLASSIAN_API_TOKEN` — for Jira (Plan stage)
- `GITHUB_TOKEN` — for PR creation (Commit stage)

## Adding / modifying a skill

Edit `backend/skills/<stage>.py` — only the `build_prompt()` function matters. It receives the current `SDLCState`, `ProjectConfig`, and the user-supplied `args` string, and must return a complete prompt string for the Claude Code CLI.

## WebSocket protocol

**Client → server**:
```json
{ "type": "run-stage", "stage": "ingest", "args": "https://confluence.../page" }
{ "type": "cancel" }
{ "type": "get-state" }
{ "type": "get-diff" }
```

**Server → client**:
```json
{ "type": "stream",         "payload": { "event_type": "text|tool_use|tool_result|error", "content": "...", "tool_name": "Bash" } }
{ "type": "stage-start",    "payload": { "stage": "build" } }
{ "type": "stage-complete", "payload": { "stage": "build", "state": { ... } } }
{ "type": "error",          "payload": { "message": "..." } }
{ "type": "diff",           "payload": { "diff": "...", "files": [...] } }
```
