"""Portable single-origin entry point serving both FastAPI /api/* and static Next.js UI.

Works seamlessly in:
1. PyInstaller frozen Windows executable (sys._MEIPASS/static_ui + sys._MEIPASS/data/uci_raw)
2. Lightweight All-OS Python bundle (<bundle_root>/static_ui + <bundle_root>/data/uci_raw)
3. Local development / staging (<repo_root>/portable_build/static_ui)
"""

from __future__ import annotations

import multiprocessing
import os
import socket
import sys
import threading
import time
import webbrowser
from pathlib import Path

import uvicorn
from fastapi.staticfiles import StaticFiles

# Ensure local backend modules (main, schemas, data_loader, stats_engine) are importable
if not getattr(sys, "frozen", False):
    _BACKEND_DIR = Path(__file__).resolve().parent
    if str(_BACKEND_DIR) not in sys.path:
        sys.path.insert(0, str(_BACKEND_DIR))

from main import app  # noqa: E402


def resolve_base_dir() -> Path:
    """Return base directory containing data/ and static_ui/."""
    if getattr(sys, "frozen", False) and hasattr(sys, "_MEIPASS"):
        return Path(sys._MEIPASS)
    return Path(__file__).resolve().parent.parent


def resolve_static_ui_dir() -> Path:
    """Locate the pre-exported Next.js static UI directory."""
    env_dir = os.environ.get("ANOVA_STATIC_UI_DIR")
    if env_dir:
        candidate = Path(env_dir)
        if candidate.is_dir():
            return candidate

    base_dir = resolve_base_dir()
    candidates = [
        base_dir / "static_ui",
        base_dir / "portable_build" / "static_ui",
    ]
    for candidate in candidates:
        if (candidate / "index.html").is_file():
            return candidate

    raise FileNotFoundError(
        "Static UI directory containing index.html not found. Checked: "
        + ", ".join(str(c) for c in candidates)
    )


def find_free_port(start_port: int = 8000, end_port: int = 8020) -> int:
    """Find the first available local TCP port in [start_port, end_port].

    Uses both a connect probe and an exclusive bind check so Windows
    SO_REUSEADDR semantics never report an already-listening port as free.
    """
    for port in range(start_port, end_port + 1):
        with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as probe:
            probe.settimeout(0.2)
            if probe.connect_ex(("127.0.0.1", port)) == 0:
                continue
        with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as sock:
            if hasattr(socket, "SO_EXCLUSIVEADDRUSE"):
                sock.setsockopt(socket.SOL_SOCKET, socket.SO_EXCLUSIVEADDRUSE, 1)
            try:
                sock.bind(("127.0.0.1", port))
                return port
            except OSError:
                continue
    raise RuntimeError(f"No free local port found between {start_port} and {end_port}.")


def _open_browser_delayed(url: str, delay_seconds: float = 1.5) -> None:
    time.sleep(delay_seconds)
    try:
        webbrowser.open(url)
    except Exception:
        pass


def mount_static_frontend() -> Path:
    """Mount static Next.js UI at `/` after all `/api/*` routes."""
    static_dir = resolve_static_ui_dir()
    already_mounted = any(getattr(route, "name", None) == "portable_static_ui" for route in app.routes)
    if not already_mounted:
        app.mount(
            "/",
            StaticFiles(directory=str(static_dir), html=True),
            name="portable_static_ui",
        )
    return static_dir


def main() -> None:
    multiprocessing.freeze_support()
    mount_static_frontend()

    port = find_free_port(8000, 8020)
    url = f"http://127.0.0.1:{port}"

    print("=" * 68, flush=True)
    print("  Student Learning Progress Over Time - Repeated Measures ANOVA", flush=True)
    print(f"  Student Learning Progress App running at {url}", flush=True)
    print(f"  API Swagger Docs: {url}/docs", flush=True)
    print("  Keep this window open; press Ctrl+C to stop.", flush=True)
    print("=" * 68, flush=True)

    if os.environ.get("NO_BROWSER", "").strip() != "1":
        threading.Thread(
            target=_open_browser_delayed,
            args=(url, 1.5),
            daemon=True,
        ).start()

    uvicorn.run(app, host="127.0.0.1", port=port, log_level="warning")


if __name__ == "__main__":
    main()
