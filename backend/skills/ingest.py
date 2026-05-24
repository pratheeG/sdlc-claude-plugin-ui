from backend.types import SDLCState, ProjectConfig

ALLOWED_TOOLS = [
    "Read", "Write", "Bash", "WebFetch",
    "mcp__claude_ai_Atlassian_Rovo__getConfluencePage",
    "mcp__claude_ai_Atlassian_Rovo__searchConfluenceUsingCql",
    "mcp__claude_ai_Atlassian_Rovo__getPagesInConfluenceSpace",
    "mcp__claude_ai_Atlassian_Rovo__fetch",
]


def build_prompt(state: SDLCState, config: ProjectConfig, args: str) -> str:
    source = args.strip() or config.git_url or config.confluence_url or "the current project folder"
    return f"""You are an SDLC agent performing Stage 1: Requirements Ingestion.

Your working directory is the project folder. You have access to Read, Write, Bash, and WebFetch tools.

## Task
Analyse the requirements from: {source}

## Instructions
1. If the source is a URL:
   - If it is a Confluence page, use WebFetch to retrieve the page content.
   - If it is a GitHub/GitLab repo URL, use Bash to inspect the README, docs/ folder, and any spec files.
2. If the source is a local file path, use Read to open it.
3. Extract the following structured information:
   - **Epic / Feature name**
   - **User stories** (as "As a <role>, I want <goal>, so that <benefit>")
   - **Acceptance criteria** (Given / When / Then format, min 3 per story)
   - **Non-functional requirements** (performance, security, scalability)
   - **Out of scope** items
   - **Dependencies** (services, APIs, libraries)
4. Generate a list of **clarifying questions** for any ambiguities.
5. Present your findings in a clear, structured format.
6. Save the extracted information to `.claude/sdlc-state.json` with this exact schema:

```json
{{
  "stage": "ingest",
  "source": "<url or path>",
  "epic": "<epic name>",
  "stories": ["<story 1>", "<story 2>"],
  "acceptance_criteria": ["Given... When... Then..."],
  "nfr": ["<nfr 1>"],
  "out_of_scope": ["<item 1>"],
  "open_questions": ["<question 1>"],
  "answered_questions": {{}},
  "timestamp": "<ISO timestamp>"
}}
```

Create the `.claude/` directory if it does not exist.

Begin the requirements analysis now.
"""
