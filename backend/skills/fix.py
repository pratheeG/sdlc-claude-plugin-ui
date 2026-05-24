from backend.types import SDLCState, ProjectConfig

ALLOWED_TOOLS = ["Read", "Write", "Edit", "Bash"]


def build_prompt(state: SDLCState, config: ProjectConfig, args: str) -> str:
    pr_number = state.pr_number or ""
    card_id = state.current_card or ""
    branch = state.branch or ""
    issues_count = state.issues_count or 0

    return f"""You are an SDLC agent performing Stage 6: Autonomous Fix Loop.

Your working directory is the project folder. You have access to Read, Write, Edit, Bash tools.

## Context
- PR: #{pr_number} | Card: {card_id} | Branch: {branch}
- Unresolved issues from review: {issues_count}

## Exit Condition (ALL three must be true before stopping)
✅ Local tests: 100% passing
✅ CI checks: all green
✅ Reviews: no unresolved REQUEST_CHANGES

## Safety guardrail: stop after 5 iterations maximum.

## Per Iteration
1. **Diagnose**
   - Collect unresolved review comments: `gh pr review list {pr_number}`
   - Collect failing test names and errors
   - Collect CI failures: `gh run list --branch {branch}`
   - Triage and deduplicate root causes

2. **Fix** (most impactful first)
   - Read relevant source files
   - Apply minimal targeted fixes — do NOT refactor unrelated code
   - Fix tests only if they test implementation details (not behaviour)
   - Run affected tests in isolation

3. **Verify**
   - Run the full test suite
   - All tests must pass before committing

4. **Commit & Push**
   - `git add -A && git commit -m "fix({card_id.lower()}): <concise description>"`
   - `git push`

5. **Wait for CI** (poll every 30 seconds, up to 3 minutes)
   - `gh run watch`

6. **Re-check reviews**
   - Verify all comments are now resolved

## Update state after completion
```json
{{
  "stage": "fix",
  "iterations": <count>,
  "final_status": "production-ready",
  "timestamp": "<ISO timestamp>"
}}
```

Begin the fix loop now.
"""
