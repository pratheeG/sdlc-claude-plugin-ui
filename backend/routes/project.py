import os
import asyncio
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Optional

from backend.types import ProjectConfig
from backend import state_service, git_service

router = APIRouter()


class SetProjectRequest(BaseModel):
    local_folder: str
    git_url: Optional[str] = None
    jira_project_key: Optional[str] = None
    confluence_url: Optional[str] = None


class PickFolderResponse(BaseModel):
    path: str


@router.post("/setup")
async def setup_project(req: SetProjectRequest):
    """Configure the active project folder."""
    folder = req.local_folder.strip()
    if not os.path.isdir(folder):
        raise HTTPException(status_code=400, detail=f"Directory not found: {folder}")

    config = ProjectConfig(
        local_folder=folder,
        git_url=req.git_url,
        jira_project_key=req.jira_project_key,
        confluence_url=req.confluence_url,
    )
    state_service.set_project_config(config)

    is_git = git_service.is_git_repo(folder)
    state = state_service.load_state()

    return {
        "ok": True,
        "is_git_repo": is_git,
        "state": state.model_dump(exclude_none=True),
    }


@router.post("/pick-folder")
async def pick_folder():
    """Open a native Windows folder-picker dialog."""
    loop = asyncio.get_event_loop()
    path = await loop.run_in_executor(None, git_service.pick_folder_windows)
    if not path:
        raise HTTPException(status_code=400, detail="No folder selected")
    return PickFolderResponse(path=path)


@router.post("/clone")
async def clone_repo(body: dict):
    """Clone a git URL to a temp directory and set it as active project."""
    git_url = body.get("git_url", "").strip()
    if not git_url:
        raise HTTPException(status_code=400, detail="git_url is required")

    loop = asyncio.get_event_loop()
    try:
        target = await loop.run_in_executor(None, git_service.clone_repo, git_url, None)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Clone failed: {e}")

    config = ProjectConfig(local_folder=target, git_url=git_url)
    state_service.set_project_config(config)
    state = state_service.load_state()

    return {
        "ok": True,
        "local_folder": target,
        "state": state.model_dump(exclude_none=True),
    }


@router.get("/status")
async def project_status():
    """Return current project config and SDLC state."""
    cfg = state_service.get_project_config()
    if not cfg:
        return {"configured": False}
    state = state_service.load_state()
    diff_files = git_service.get_changed_files(cfg.local_folder)
    return {
        "configured": True,
        "config": cfg.model_dump(),
        "state": state.model_dump(exclude_none=True),
        "changed_files": diff_files,
    }


@router.get("/diff")
async def get_diff():
    """Return the current git diff."""
    cfg = state_service.get_project_config()
    if not cfg:
        raise HTTPException(status_code=400, detail="No project configured")
    diff = git_service.get_git_diff(cfg.local_folder)
    files = git_service.get_changed_files(cfg.local_folder)
    return {"diff": diff, "files": files}


@router.post("/reset")
async def reset_state():
    """Reset the SDLC pipeline state."""
    state_service.reset_state()
    return {"ok": True}
