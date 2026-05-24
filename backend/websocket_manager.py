import asyncio
import logging
from typing import Optional
from fastapi import WebSocket

from backend import state_service, git_service
from backend.claude_code_service import stream_claude_code
from backend.skills import ingest, plan, build, commit, review, fix

logger = logging.getLogger(__name__)

SKILL_MAP = {
    "ingest": (ingest.build_prompt, ingest.ALLOWED_TOOLS),
    "plan":   (plan.build_prompt,   plan.ALLOWED_TOOLS),
    "build":  (build.build_prompt,  build.ALLOWED_TOOLS),
    "commit": (commit.build_prompt, commit.ALLOWED_TOOLS),
    "review": (review.build_prompt, review.ALLOWED_TOOLS),
    "fix":    (fix.build_prompt,    fix.ALLOWED_TOOLS),
}


class WebSocketManager:
    def __init__(self):
        self._active: dict[WebSocket, Optional[asyncio.Task]] = {}

    async def connect(self, ws: WebSocket) -> None:
        await ws.accept()
        self._active[ws] = None
        logger.info("WebSocket connected. Total: %d", len(self._active))

    def disconnect(self, ws: WebSocket) -> None:
        task = self._active.pop(ws, None)
        if task and not task.done():
            task.cancel()
        logger.info("WebSocket disconnected. Total: %d", len(self._active))

    async def send(self, ws: WebSocket, msg: dict) -> None:
        try:
            await ws.send_json(msg)
        except Exception:
            pass

    async def handle_message(self, ws: WebSocket, data: dict) -> None:
        msg_type = data.get("type")

        if msg_type == "run-stage":
            stage = data.get("stage")
            args = data.get("args", "")
            task = asyncio.create_task(self._run_stage(ws, stage, args))
            self._active[ws] = task

        elif msg_type == "cancel":
            task = self._active.get(ws)
            if task and not task.done():
                task.cancel()
                await self.send(ws, {"type": "cancelled"})

        elif msg_type == "get-state":
            state = state_service.load_state()
            await self.send(ws, {"type": "state", "payload": state.model_dump(exclude_none=True)})

        elif msg_type == "get-diff":
            cfg = state_service.get_project_config()
            if cfg:
                diff = git_service.get_git_diff(cfg.local_folder)
                files = git_service.get_changed_files(cfg.local_folder)
                await self.send(ws, {"type": "diff", "payload": {"diff": diff, "files": files}})

    async def _run_stage(self, ws: WebSocket, stage: str, args: str) -> None:
        cfg = state_service.get_project_config()
        if not cfg:
            await self.send(ws, {"type": "error", "payload": {"message": "No project configured. Please set up a project first."}})
            return

        skill = SKILL_MAP.get(stage)
        if not skill:
            await self.send(ws, {"type": "error", "payload": {"message": f"Unknown stage: {stage}"}})
            return

        prompt_builder, allowed_tools = skill
        state = state_service.load_state()
        try:
            prompt = prompt_builder(state, cfg, args)
        except ValueError as e:
            await self.send(ws, {"type": "error", "payload": {"message": str(e)}})
            return

        # Pre-approve all tools the skill needs so the CLI never prompts
        extra_args = ["--allowedTools", ",".join(allowed_tools)] if allowed_tools else []

        await self.send(ws, {"type": "stage-start", "payload": {"stage": stage}})

        try:
            async for event in stream_claude_code(prompt, cfg.local_folder, extra_args=extra_args):
                if event.type == "done":
                    break
                await self.send(ws, {
                    "type": "stream",
                    "payload": {
                        "event_type": event.type,
                        "content": event.content,
                        "tool_name": event.tool_name,
                    }
                })

            # Reload state after stage completes (agent wrote it)
            updated_state = state_service.load_state()
            await self.send(ws, {
                "type": "stage-complete",
                "payload": {"stage": stage, "state": updated_state.model_dump(exclude_none=True)}
            })

        except asyncio.CancelledError:
            await self.send(ws, {"type": "cancelled"})
        except Exception as e:
            logger.exception("Error running stage %s", stage)
            await self.send(ws, {"type": "error", "payload": {"message": str(e)}})


ws_manager = WebSocketManager()
