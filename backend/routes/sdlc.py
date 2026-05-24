from fastapi import APIRouter, HTTPException
from backend import state_service

router = APIRouter()


@router.get("/state")
async def get_state():
    cfg = state_service.get_project_config()
    if not cfg:
        raise HTTPException(status_code=400, detail="No project configured")
    state = state_service.load_state()
    return state.model_dump(exclude_none=True)


@router.get("/stages")
async def get_stages():
    """Return the ordered list of SDLC stages with metadata."""
    return {
        "stages": [
            {"id": "ingest", "label": "Ingest", "description": "Analyse requirements from Git URL or docs", "color": "#3b82f6"},
            {"id": "plan", "label": "Plan", "description": "Generate Jira stories and sub-tasks", "color": "#8b5cf6"},
            {"id": "build", "label": "Build", "description": "TDD implementation (Red → Green → Refactor)", "color": "#f59e0b"},
            {"id": "commit", "label": "Commit", "description": "Commit code and open GitHub PR", "color": "#10b981"},
            {"id": "review", "label": "Review", "description": "Agent reviews diff and posts comments", "color": "#eab308"},
            {"id": "fix", "label": "Fix", "description": "Autonomous fix loop until CI is green", "color": "#ef4444"},
        ]
    }
