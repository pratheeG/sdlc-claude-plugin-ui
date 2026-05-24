from backend.types import SDLCState, ProjectConfig

ALLOWED_TOOLS = ["Bash"]


def build_prompt(state: SDLCState, config: ProjectConfig, args: str) -> str:
    card_id = state.current_card or ""
    branch = state.branch or ""
    test_count = state.test_count or 0
    coverage = state.coverage_pct or 0

    return f"""You are an SDLC agent performing Stage 4: Commit & Pull Request.

Your working directory is the project folder. You have access to Bash tools.

## Pre-checks
- Current card: {card_id}
- Branch: {branch}
- Tests: {test_count} | Coverage: {coverage:.0f}%
- Verify tests are passing before committing.

## Instructions

### 1. Stage and commit
Use Conventional Commits format:
```
feat({card_id.lower()}): <what was added>

- <feature 1>
- <feature 2>

Coverage: {coverage:.0f}%
Refs: {card_id}
```

Run: `git add -A && git commit -m "..."`

### 2. Push the branch
Run: `git push -u origin {branch}`

### 3. Create a GitHub Pull Request
Use `gh pr create` with:
- **Title**: `[{card_id}] <Jira card summary>`
- **Body**:
  ```
  ## Summary
  - <bullet 1>
  - <bullet 2>

  ## Jira Card
  {card_id}

  ## Test Coverage
  - Tests: {test_count}
  - Coverage: {coverage:.0f}%

  ## Definition of Done
  - [ ] Unit tests written (TDD)
  - [ ] Integration tests passing
  - [ ] Coverage ≥ 80%
  - [ ] Code reviewed
  ```

### 4. Update state
After PR is created, update `.claude/sdlc-state.json`:
```json
{{
  "stage": "commit",
  "pr_url": "<github pr url>",
  "pr_number": <number>,
  "commit_sha": "<sha>",
  "timestamp": "<ISO timestamp>"
}}
```

Commit and push now.
"""
