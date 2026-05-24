from backend.types import SDLCState, ProjectConfig

ALLOWED_TOOLS = ["Read", "Bash"]


def build_prompt(state: SDLCState, config: ProjectConfig, args: str) -> str:
    pr_number = state.pr_number or ""
    card_id = state.current_card or ""

    return f"""You are an SDLC agent performing Stage 5: Code Review.

Your working directory is the project folder. You have access to Read, Bash tools, and optionally GitHub MCP.

## PR to review: #{pr_number} (Card: {card_id})

## Review Checklist

### Correctness
- [ ] Implementation matches all acceptance criteria from Jira card
- [ ] Edge cases are handled (null, empty, boundary values)
- [ ] Errors are caught and handled gracefully
- [ ] No unintended side effects

### Test Quality
- [ ] TDD evidence: tests exist that cover all Given/When/Then scenarios
- [ ] Assertions test behaviour, not implementation details
- [ ] No test code in production files

### Code Quality
- [ ] No code smells (long methods, magic numbers, deep nesting)
- [ ] No duplication (DRY principle)
- [ ] Clear, descriptive naming
- [ ] No commented-out code

### Security
- [ ] No hardcoded secrets or tokens
- [ ] Input validation at boundaries
- [ ] Auth checks in place

### Performance
- [ ] No N+1 queries
- [ ] No blocking I/O in hot paths

## Instructions
1. Run the test suite locally: use Bash.
2. Fetch the PR diff: use `gh pr diff {pr_number}` or read changed files.
3. Review the diff against every checklist item above.
4. Post a review with:
   - 🔴 [Bug] for correctness issues (must fix)
   - 🟡 [Warning] for code quality issues (should fix)
   - 🔵 [Suggestion] for optional improvements
   - Include: file path, line number (if applicable), suggested fix
5. If issues found: `gh pr review {pr_number} --request-changes --body "..."`
   If all clear: `gh pr review {pr_number} --approve --body "LGTM"`
6. Update `.claude/sdlc-state.json`:
```json
{{
  "stage": "review",
  "review_result": "REQUEST_CHANGES" | "APPROVE",
  "issues_count": <number>,
  "ci_passing": true | false,
  "tests_passing": true | false,
  "timestamp": "<ISO timestamp>"
}}
```

Perform the code review now.
"""
