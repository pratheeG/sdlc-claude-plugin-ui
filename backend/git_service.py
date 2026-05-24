import asyncio
import subprocess
import tempfile
import os
import logging
from pathlib import Path
from typing import Optional

logger = logging.getLogger(__name__)


def clone_repo(git_url: str, target_dir: Optional[str] = None) -> str:
    """Clone a git repo and return the target directory path."""
    if target_dir is None:
        target_dir = tempfile.mkdtemp(prefix="sdlc-clone-")
    subprocess.run(
        ["git", "clone", "--depth", "1", git_url, target_dir],
        check=True,
        capture_output=True,
        text=True,
    )
    logger.info("Cloned %s → %s", git_url, target_dir)
    return target_dir


def get_git_diff(project_dir: str) -> str:
    """Return the full diff of uncommitted changes."""
    result = subprocess.run(
        ["git", "diff", "HEAD"],
        cwd=project_dir,
        capture_output=True,
        text=True,
    )
    if result.returncode != 0:
        # No commits yet — diff against empty tree
        result = subprocess.run(
            ["git", "diff", "--cached"],
            cwd=project_dir,
            capture_output=True,
            text=True,
        )
    return result.stdout


def get_changed_files(project_dir: str) -> list[dict]:
    """Return a list of changed files with status."""
    result = subprocess.run(
        ["git", "status", "--porcelain"],
        cwd=project_dir,
        capture_output=True,
        text=True,
    )
    files = []
    for line in result.stdout.splitlines():
        if len(line) < 3:
            continue
        status_code = line[:2].strip()
        filename = line[3:]
        status_map = {"M": "modified", "A": "added", "D": "deleted", "?": "untracked"}
        status = status_map.get(status_code[0], "modified")
        files.append({"filename": filename, "status": status})
    return files


def pick_folder_windows() -> str:
    """
    Open a native folder-picker dialog using tkinter (cross-platform, no STA issues).
    Falls back to a PowerShell dialog on failure.
    """
    # Primary: tkinter (always available with CPython, runs in this process)
    try:
        import tkinter as tk
        from tkinter import filedialog

        root = tk.Tk()
        root.withdraw()                      # Hide the root window
        root.attributes("-topmost", True)    # Bring dialog to front
        root.update()
        path = filedialog.askdirectory(
            parent=root,
            title="Select your project folder",
        )
        root.destroy()
        return path or ""
    except Exception as e:
        logger.warning("tkinter folder picker failed (%s), trying PowerShell fallback", e)

    # Fallback: PowerShell with -STA flag (required for Windows Forms)
    ps_script = "\n".join([
        "Add-Type -AssemblyName System.Windows.Forms",
        "[System.Windows.Forms.Application]::EnableVisualStyles()",
        "$fb = New-Object System.Windows.Forms.FolderBrowserDialog",
        "$fb.Description = 'Select your project folder'",
        "$fb.ShowNewFolderButton = $true",
        "if ($fb.ShowDialog() -eq [System.Windows.Forms.DialogResult]::OK) {",
        "    Write-Output $fb.SelectedPath",
        "}",
    ])
    result = subprocess.run(
        ["powershell", "-NoProfile", "-STA", "-Command", ps_script],
        capture_output=True,
        text=True,
        timeout=120,
    )
    return result.stdout.strip()


def is_git_repo(path: str) -> bool:
    result = subprocess.run(
        ["git", "rev-parse", "--git-dir"],
        cwd=path,
        capture_output=True,
    )
    return result.returncode == 0
