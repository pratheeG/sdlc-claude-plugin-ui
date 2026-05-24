import json
from backend.types import SDLCState, ProjectConfig

ALLOWED_TOOLS = [
    "Read", "Write", "Bash",
    "mcp__claude_ai_Atlassian_Rovo__createJiraIssue",
    "mcp__claude_ai_Atlassian_Rovo__getVisibleJiraProjects",
    "mcp__claude_ai_Atlassian_Rovo__getJiraProjectIssueTypesMetadata",
    "mcp__claude_ai_Atlassian_Rovo__getJiraIssueTypeMetaWithFields",
]


def build_prompt(state: SDLCState, config: ProjectConfig, args: str) -> str:
    jira_key = args.strip() or config.jira_project_key or "PROJ"
    stories_json = json.dumps(state.stories or [], indent=2)
    criteria_json = json.dumps(state.acceptance_criteria or [], indent=2)
    nfr_json = json.dumps(state.nfr or [], indent=2)

    return f"""You are an SDLC agent performing Stage 2: Jira Story Generation.

Your working directory is the project folder. You have access to Read, Write, and Bash tools.
You also have access to the Jira MCP server (via mcp__atlassian tools) if configured.

## Context (from ingest stage)
Epic: {state.epic or "Unknown"}
Stories:
{stories_json}

Acceptance Criteria:
{criteria_json}

NFRs:
{nfr_json}

Jira Project Key: {jira_key}

## Decomposition Rules
- Split by microservice/module → one story per service
- Split by layer (API vs UI) → separate stories
- Split by integration boundary → separately deployable items
- One story = one independently deployable unit

## For each story, create a Jira card with:
- **Summary**: ≤72 chars, prefixed with [ServiceName] or [API]/[UI]
- **Story Points**: Fibonacci scale (1, 2, 3, 5, 8, 13)
- **Labels**: Always include `ai-generated`, `tdd`, plus layer tags
- **Priority**: High (has dependencies), Medium (independent), Low (cleanup)
- **Description** in Jira Wiki Markup:
  ```
  h3. User Story
  As a <role>, I want <goal>, so that <benefit>.

  h3. Acceptance Criteria
  *Given* <context>
  *When* <action>
  *Then* <expected outcome>
  (minimum 3 scenarios)

  h3. Definition of Done
  * Unit tests written (TDD — red first)
  * Integration tests passing
  * Code reviewed and approved
  * Coverage ≥ 80%
  ```

## Sub-tasks per story type
- **API**: TEST → IMPL → IMPL(integration) → REFACTOR → DOCS
- **UI**: TEST → IMPL(components) → IMPL(API integration) → REFACTOR → UX
- **Full-stack**: TEST(API) → IMPL(backend) → TEST(UI) → IMPL(frontend) → REFACTOR
- **Migration/Infra**: TEST(rollback) → IMPL(migration) → IMPL(updates) → VERIFY

## Instructions
1. Try to create Jira issues using the mcp__atlassian__createJiraIssue tool if available.
2. If Jira MCP is not available, write the planned cards to `.claude/sdlc-plan.json` as a fallback.
3. After creating all cards, update `.claude/sdlc-state.json`:

```json
{{
  "stage": "plan",
  "jira_project": "{jira_key}",
  "cards": [
    {{
      "id": "PROJ-42",
      "summary": "[API] Add discount validation endpoint",
      "points": 5,
      "labels": ["ai-generated", "tdd", "layer:api"],
      "url": "https://...",
      "subtasks": ["PROJ-43", "PROJ-44"]
    }}
  ],
  "timestamp": "<ISO timestamp>"
}}
```

Generate and create the Jira stories now.
"""
