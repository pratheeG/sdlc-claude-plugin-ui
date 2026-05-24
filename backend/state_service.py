import json
import os
from pathlib import Path
from typing import Optional
from backend.types import SDLCState, ProjectConfig

_project_config: Optional[ProjectConfig] = None
_sdlc_state: Optional[SDLCState] = None


def set_project_config(config: ProjectConfig) -> None:
    global _project_config
    _project_config = config


def get_project_config() -> Optional[ProjectConfig]:
    return _project_config


def get_state_file_path() -> Optional[Path]:
    if not _project_config:
        return None
    return Path(_project_config.local_folder) / ".claude" / "sdlc-state.json"


def load_state() -> SDLCState:
    global _sdlc_state
    path = get_state_file_path()
    if path and path.exists():
        with open(path) as f:
            data = json.load(f)
        _sdlc_state = SDLCState(**data)
    elif _sdlc_state is None:
        _sdlc_state = SDLCState()
    return _sdlc_state


def save_state(state: SDLCState) -> None:
    global _sdlc_state
    _sdlc_state = state
    path = get_state_file_path()
    if path:
        path.parent.mkdir(parents=True, exist_ok=True)
        with open(path, "w") as f:
            json.dump(state.model_dump(exclude_none=True), f, indent=2)


def reset_state() -> None:
    global _sdlc_state
    _sdlc_state = SDLCState()
    path = get_state_file_path()
    if path and path.exists():
        path.unlink()
