import re
from backend.types import SDLCState, ProjectConfig

ALLOWED_TOOLS = [
    "Read", "Write", "Edit", "Bash",
    "mcp__claude_ai_Atlassian_Rovo__getJiraIssue",
    "mcp__claude_ai_Atlassian_Rovo__editJiraIssue",
    "mcp__claude_ai_Atlassian_Rovo__addCommentToJiraIssue",
    "mcp__claude_ai_Atlassian_Rovo__transitionJiraIssue",
]

_JIRA_RE = re.compile(r'^[A-Z][A-Z0-9]+-\d+$')
_DESC_PREFIX = "DESCRIPTION::"


def build_prompt(state: SDLCState, config: ProjectConfig, args: str) -> str:
    raw = args.strip()
    if not raw:
        raise ValueError(
            "No card ID or feature description provided. "
            "Select a Jira card or describe the feature before running Build."
        )

    # ── Quick-dev mode: free-text description ──────────────────────────────
    if raw.startswith(_DESC_PREFIX):
        description = raw[len(_DESC_PREFIX):].strip()
        return _description_prompt(description)

    # ── Jira-card mode ─────────────────────────────────────────────────────
    card_id = raw
    if not _JIRA_RE.match(card_id):
        # Looks like a description typed without quick-dev mode — treat it as one
        return _description_prompt(card_id)

    card_summary = ""
    if state.cards:
        match = next((c for c in state.cards if c.get("id") == card_id), None)
        if match:
            card_summary = match.get("summary", "")

    return f"""You are an SDLC agent performing Stage 3: TDD Implementation.

═══════════════════════════════════════════════════════════
  TARGET CARD  →  {card_id}{f"  ({card_summary})" if card_summary else ""}
  DO NOT implement any other card. This ID is fixed.
═══════════════════════════════════════════════════════════

Your working directory is the project folder.
Available tools: Read, Write, Edit, Bash, and Jira MCP.

## Step 0 — Fetch the card
Run: mcp__claude_ai_Atlassian_Rovo__getJiraIssue(issue_id="{card_id}")
Extract acceptance criteria (Given/When/Then), Definition of Done, sub-tasks.

## Step 1 — Create feature branch
```
git checkout -b feature/{card_id.lower()}-<slugified-summary>
```

## Step 2 — 🔴 RED  (failing tests first)
- Write tests covering EVERY Given/When/Then scenario.
- Run test suite — confirm ALL new tests fail before writing implementation.

## Step 3 — 🟢 GREEN  (minimal implementation)
- Write the smallest code to make every failing test pass.
- Re-run tests — all must pass.

## Step 4 — 🔵 REFACTOR
- Remove duplication, apply SOLID, improve naming.
- Re-run tests — all must still pass.
- Run coverage — must reach ≥ 80 %.

## Step 5 — Update state
Merge into `.claude/sdlc-state.json`:
```json
{{
  "stage": "build",
  "current_card": "{card_id}",
  "branch": "feature/{card_id.lower()}-<slug>",
  "test_count": <integer>,
  "coverage_pct": <float>,
  "timestamp": "<ISO-8601>"
}}
```

REMINDER: You are implementing **{card_id}** only. Begin now.
"""


def _description_prompt(description: str) -> str:
    return f"""You are an SDLC agent performing Stage 3: TDD Implementation (Quick Dev mode).

═══════════════════════════════════════════════════════════
  FEATURE TO BUILD:
  {description}
═══════════════════════════════════════════════════════════

Your working directory is the project folder.
Available tools: Read, Write, Edit, Bash.

## Step 0 — Understand the codebase
Read existing source files to understand the tech stack, folder structure,
naming conventions, and test framework in use.

## Step 1 — Create a feature branch
Choose a descriptive slug from the feature description.
```
git checkout -b feature/<descriptive-slug>
```

## Step 2 — 🔴 RED  (failing tests first)
- Derive acceptance criteria from the feature description above.
- Write tests that will pass only when the feature is correctly implemented.
- Run the test suite — confirm ALL new tests fail.
- Do NOT write implementation code in this step.

## Step 3 — 🟢 GREEN  (minimal implementation)
- Write the smallest amount of code to make every failing test pass.
- Re-run tests — all must pass before continuing.

## Step 4 — 🔵 REFACTOR
- Remove duplication, apply SOLID principles, improve naming.
- Re-run tests — all must still pass.
- Run coverage — aim for ≥ 80 %.

## Step 5 — Update state
Write `.claude/sdlc-state.json`:
```json
{{
  "stage": "build",
  "current_card": "QUICK-DEV",
  "branch": "feature/<slug>",
  "test_count": <integer>,
  "coverage_pct": <float>,
  "timestamp": "<ISO-8601>"
}}
```

Begin now.
"""
