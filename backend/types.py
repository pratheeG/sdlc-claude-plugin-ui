from typing import Optional, List, Dict, Any
from pydantic import BaseModel
from enum import Enum


class SDLCStage(str, Enum):
    setup = "setup"
    ingest = "ingest"
    plan = "plan"
    build = "build"
    commit = "commit"
    review = "review"
    fix = "fix"


class ProjectConfig(BaseModel):
    local_folder: str
    git_url: Optional[str] = None
    jira_project_key: Optional[str] = None
    confluence_url: Optional[str] = None


class JiraCard(BaseModel):
    id: str
    summary: str
    points: int
    labels: List[str]
    url: str
    subtasks: List[str]


class SDLCState(BaseModel):
    stage: str = "setup"
    # Ingest outputs
    source: Optional[str] = None
    epic: Optional[str] = None
    stories: Optional[List[str]] = None
    acceptance_criteria: Optional[List[str]] = None
    nfr: Optional[List[str]] = None
    out_of_scope: Optional[List[str]] = None
    open_questions: Optional[List[str]] = None
    answered_questions: Optional[Dict[str, str]] = None
    # Plan outputs
    jira_project: Optional[str] = None
    cards: Optional[List[Dict[str, Any]]] = None
    # Build outputs
    current_card: Optional[str] = None
    branch: Optional[str] = None
    test_count: Optional[int] = None
    coverage_pct: Optional[float] = None
    # Commit outputs
    pr_url: Optional[str] = None
    pr_number: Optional[int] = None
    commit_sha: Optional[str] = None
    # Review outputs
    review_result: Optional[str] = None
    issues_count: Optional[int] = None
    ci_passing: Optional[bool] = None
    tests_passing: Optional[bool] = None
    # Fix outputs
    iterations: Optional[int] = None
    final_status: Optional[str] = None
    # Meta
    timestamp: Optional[str] = None


class WsMessage(BaseModel):
    type: str
    payload: Optional[Dict[str, Any]] = None


class RunStageRequest(BaseModel):
    stage: str
    args: Optional[str] = None
