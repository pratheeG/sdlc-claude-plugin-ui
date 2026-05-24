import asyncio
import json
import logging
import os
import shutil
import subprocess
import threading
from typing import AsyncGenerator, Optional
from dataclasses import dataclass

logger = logging.getLogger(__name__)


@dataclass
class ClaudeEvent:
    type: str       # "text" | "tool_use" | "tool_result" | "error" | "done"
    content: str
    tool_name: Optional[str] = None


def _get_claude_executable() -> str:
    for candidate in ["claude", "claude.exe"]:
        if shutil.which(candidate):
            return candidate
    raise RuntimeError(
        "Claude Code CLI not found. Install it from https://claude.ai/code "
        "and ensure it is in your PATH."
    )


async def stream_claude_code(
    prompt: str,
    project_dir: str,
    extra_args: Optional[list[str]] = None,
) -> AsyncGenerator[ClaudeEvent, None]:
    """
    Spawn `claude --print --output-format stream-json <prompt>` in a background
    thread (avoids Windows asyncio subprocess limitations) and yield ClaudeEvent
    objects parsed from each newline-delimited JSON line.
    """
    exe = _get_claude_executable()
    # Prompt is sent via stdin — avoids Windows argument-length limits and
    # shell-escaping issues with multi-line prompt strings.
    args = [exe, "--print", "--verbose", "--output-format", "stream-json"]
    if extra_args:
        args.extend(extra_args)

    env = {**os.environ}
    loop = asyncio.get_event_loop()

    # asyncio.Queue is the bridge between the reader thread and this async generator
    q: asyncio.Queue = asyncio.Queue()

    def _reader() -> None:
        """Runs in a daemon thread; pushes (kind, value) tuples into the queue."""
        try:
            proc = subprocess.Popen(
                args,
                cwd=project_dir,
                stdout=subprocess.PIPE,
                stderr=subprocess.PIPE,
                stdin=subprocess.PIPE,   # prompt delivered via stdin
                env=env,
                encoding="utf-8",
                errors="replace",
                bufsize=1,
            )
            assert proc.stdout is not None
            assert proc.stderr is not None
            assert proc.stdin is not None

            # Write prompt then close stdin so the CLI knows input is done
            proc.stdin.write(prompt)
            proc.stdin.close()

            for raw_line in proc.stdout:
                line = raw_line.rstrip("\n")
                if line:
                    loop.call_soon_threadsafe(q.put_nowait, ("line", line))

            stderr_text = proc.stderr.read().strip()
            if stderr_text:
                loop.call_soon_threadsafe(q.put_nowait, ("stderr", stderr_text))

            proc.wait()
        except Exception as exc:
            loop.call_soon_threadsafe(q.put_nowait, ("error", str(exc)))
        finally:
            loop.call_soon_threadsafe(q.put_nowait, ("done", None))

    logger.info("Spawning Claude Code: cwd=%s", project_dir)
    threading.Thread(target=_reader, daemon=True).start()

    while True:
        kind, value = await q.get()

        if kind == "done":
            break

        if kind == "line" and value:
            try:
                event = json.loads(value)
                parsed = _parse_event(event)
                if parsed:
                    yield parsed
            except json.JSONDecodeError:
                yield ClaudeEvent(type="text", content=value)

        elif kind in ("stderr", "error") and value:
            yield ClaudeEvent(type="error", content=value)

    yield ClaudeEvent(type="done", content="")


def _parse_event(event: dict) -> Optional[ClaudeEvent]:
    etype = event.get("type")

    if etype == "assistant":
        message = event.get("message", {})
        content_blocks = message.get("content", [])
        parts: list[str] = []
        tool_name: Optional[str] = None
        for block in content_blocks:
            btype = block.get("type")
            if btype == "text":
                parts.append(block.get("text", ""))
            elif btype == "tool_use":
                tool_name = block.get("name", "")
                inp = block.get("input", {})
                parts.append(f"[{tool_name}] {json.dumps(inp, ensure_ascii=False)}")
        if parts:
            return ClaudeEvent(
                type="tool_use" if tool_name else "text",
                content="\n".join(parts),
                tool_name=tool_name,
            )

    elif etype == "tool":
        raw = event.get("content", "")
        content = raw if isinstance(raw, str) else json.dumps(raw, ensure_ascii=False)
        return ClaudeEvent(type="tool_result", content=content[:2000])

    elif etype == "result":
        result_text = event.get("result", "")
        if result_text:
            return ClaudeEvent(type="text", content=result_text)

    return None
