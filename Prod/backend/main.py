# -*- coding: utf-8 -*-
"""Боевая версия AsiStantAI: веб-кабинет и мобильная PWA поверх движка.

Запуск из папки Prod:  python backend/main.py
Переменные окружения (или Prod/.env): ASISTANT_PROD_HOST, ASISTANT_PROD_PORT,
ASISTANT_PROD_LOGIN, ASISTANT_PROD_PASSWORD, ASISTANT_COOKIE_SECURE,
ASISTANT_SEED_DEMO, ASISTANT_ENGINE_DIR.
"""
from __future__ import annotations

import mimetypes
import os
import shutil
import sqlite3
import sys
import threading
import time
from collections import defaultdict, deque
from pathlib import Path

from fastapi import FastAPI, HTTPException, Request, Response
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

PROD_DIR = Path(__file__).resolve().parents[1]
PROJECT_DIR = PROD_DIR.parent
if str(PROD_DIR) not in sys.path:
    sys.path.insert(0, str(PROD_DIR))


def _load_env_file(path: Path) -> None:
    if not path.exists():
        return
    for raw in path.read_text(encoding="utf-8").splitlines():
        line = raw.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        key = key.strip()
        if key and key not in os.environ:
            os.environ[key] = value.strip()


_load_env_file(PROD_DIR / ".env")

DATA_DIR = Path(os.environ.get("ASISTANT_PROD_DATA", str(PROD_DIR / "data"))).expanduser().resolve()
DATA_DIR.mkdir(parents=True, exist_ok=True)
DB_PATH = DATA_DIR / "asistant.db"
OUT_DIR = Path(os.environ.get("ASISTANT_PROD_OUT", str(PROD_DIR / "out"))).expanduser().resolve()
OUT_DIR.mkdir(parents=True, exist_ok=True)

WEB_DIR = PROD_DIR / "web"
MOBILE_DIR = PROD_DIR / "mobile"

ENGINE_DIR = Path(
    os.environ.get("ASISTANT_ENGINE_DIR", str(PROJECT_DIR / "repo-stub"))
).expanduser().resolve()
if str(ENGINE_DIR) not in sys.path:
    sys.path.insert(0, str(ENGINE_DIR))

from backend.auth import AuthStore, SESSION_TTL  # noqa: E402


def _seed_database() -> None:
    if DB_PATH.exists():
        return
    if os.environ.get("ASISTANT_SEED_DEMO", "1").strip().lower() in {"0", "false", "no"}:
        return
    source = ENGINE_DIR / "data" / "asistant.db"
    if not source.exists():
        return
    src = sqlite3.connect(str(source))
    dst = sqlite3.connect(str(DB_PATH))
    try:
        src.backup(dst)
    finally:
        dst.close()
        src.close()


_seed_database()

try:
    from app import api as engine_api
except Exception as exc:  # pragma: no cover - защита от неверного пути к движку
    raise RuntimeError(f"Не удалось загрузить движок AsiStantAI из {ENGINE_DIR}: {exc}") from exc

engine_api.settings.db_path = DB_PATH
engine_api.settings.out_dir = OUT_DIR

DATASET_DIR = DATA_DIR / "dataset"


def _seed_dataset(source: Path) -> None:
    """Своя копия демо-датасета Prod без упоминаний организатора."""
    if DATASET_DIR.exists() or not source.exists():
        return
    DATASET_DIR.mkdir(parents=True, exist_ok=True)
    for name in ("inbox.csv", "calendar.ics", "org_structure.csv", "tasks.csv", "leader_profile.md", "contacts.csv"):
        src = source / name
        if src.is_file():
            shutil.copy2(src, DATASET_DIR / name)
    for folder in ("meetings", "protocols"):
        src = source / folder
        if src.is_dir():
            shutil.copytree(src, DATASET_DIR / folder)
    profile = DATASET_DIR / "leader_profile.md"
    if profile.exists():
        text = profile.read_text(encoding="utf-8")
        text = text.replace("Это вымышленный профиль для хакатона;", "Это вымышленный демонстрационный профиль;")
        profile.write_text(text, encoding="utf-8")
    calendar = DATASET_DIR / "calendar.ics"
    if calendar.exists():
        text = calendar.read_text(encoding="utf-8")
        text = text.replace("-//Kuznitsa//Synthetic//RU", "-//AsiStantAI//Synthetic//RU")
        calendar.write_text(text, encoding="utf-8")


def _sanitize_runs() -> None:
    if not DB_PATH.exists():
        return
    conn = sqlite3.connect(str(DB_PATH))
    try:
        has_runs = conn.execute(
            "SELECT 1 FROM sqlite_master WHERE type='table' AND name='runs'"
        ).fetchone()
        if has_runs:
            conn.execute("UPDATE runs SET dataset = 'demo' WHERE lower(dataset) LIKE '%kuznitsa%'")
            conn.commit()
    finally:
        conn.close()


_engine_dataset_dir = engine_api.settings.data_dir
_seed_dataset(_engine_dataset_dir)
engine_api.settings.data_dir = DATASET_DIR
_sanitize_runs()

# У движка своя документация, встроенный дашборд и ассеты — в боевой версии их нет:
# на "/" отдаётся новый кабинет, /api/* проксируется в движок.
engine_api.app.router.routes[:] = [
    route
    for route in engine_api.app.router.routes
    if getattr(route, "path", None)
    not in {
        "/",
        "/docs",
        "/docs/oauth2-redirect",
        "/redoc",
        "/openapi.json",
        "/assets/{name}",
        "/favicon.svg",
        "/favicon.ico",
        "/apple-touch-icon.png",
    }
]

COOKIE_NAME = "asistant_session"
auth = AuthStore(
    DATA_DIR,
    login=os.environ.get("ASISTANT_PROD_LOGIN", "admin"),
    env_password=os.environ.get("ASISTANT_PROD_PASSWORD", ""),
)

_failed: dict[str, deque[float]] = defaultdict(deque)
_failed_lock = threading.Lock()
MAX_FAILED = 8
FAILED_WINDOW = 300


def _client_ip(request: Request) -> str:
    forwarded = request.headers.get("x-forwarded-for", "")
    if forwarded:
        return forwarded.split(",")[0].strip()
    return request.client.host if request.client else "unknown"


def _too_many_failures(ip: str) -> bool:
    now = time.time()
    with _failed_lock:
        queue = _failed[ip]
        while queue and now - queue[0] > FAILED_WINDOW:
            queue.popleft()
        return len(queue) >= MAX_FAILED


def _register_failure(ip: str) -> None:
    with _failed_lock:
        _failed[ip].append(time.time())


def _clear_failures(ip: str) -> None:
    with _failed_lock:
        _failed.pop(ip, None)


def _session_user(request: Request) -> str | None:
    token = request.cookies.get(COOKIE_NAME)
    return auth.verify_session(token) if token else None


def _is_https(request: Request) -> bool:
    flag = os.environ.get("ASISTANT_COOKIE_SECURE", "auto").strip().lower()
    if flag in {"1", "true", "yes"}:
        return True
    if flag in {"0", "false", "no"}:
        return False
    proto = request.headers.get("x-forwarded-proto", request.url.scheme)
    return proto.split(",")[0].strip().lower() == "https"


mimetypes.add_type("application/manifest+json", ".webmanifest")

app = FastAPI(title="AsiStantAI", version="1.0.0-prod", docs_url=None, redoc_url=None, openapi_url=None)


class LoginIn(BaseModel):
    login: str = Field(min_length=1, max_length=100)
    password: str = Field(min_length=1, max_length=200)


class PasswordIn(BaseModel):
    current_password: str = Field(min_length=1, max_length=200)
    new_password: str = Field(min_length=1, max_length=200)


@app.middleware("http")
async def guard(request: Request, call_next):
    path = request.url.path
    if path == "/api" or path.startswith("/api/"):
        public = path == "/api/health" or path.startswith("/api/auth/")
        if not public:
            user = _session_user(request)
            if not user:
                return JSONResponse({"detail": "unauthorized"}, status_code=401)
            request.state.user = user
    response = await call_next(request)
    response.headers.setdefault("X-Content-Type-Options", "nosniff")
    response.headers.setdefault("X-Frame-Options", "SAMEORIGIN")
    response.headers.setdefault("Referrer-Policy", "same-origin")
    if path in {
        "/",
        "/m",
        "/m/",
        "/m/index.html",
        "/m/app.js",
        "/m/styles.css",
        "/m/manifest.webmanifest",
        "/m/sw.js",
    }:
        response.headers["Cache-Control"] = "no-cache"
    return response


@app.post("/api/auth/login")
def login(payload: LoginIn, request: Request, response: Response) -> dict:
    ip = _client_ip(request)
    if _too_many_failures(ip):
        raise HTTPException(status_code=429, detail="too_many_attempts")
    if not auth.check(payload.login, payload.password):
        _register_failure(ip)
        raise HTTPException(status_code=401, detail="bad_credentials")
    _clear_failures(ip)
    response.set_cookie(
        COOKIE_NAME,
        auth.sign_session(),
        max_age=SESSION_TTL,
        httponly=True,
        samesite="lax",
        secure=_is_https(request),
        path="/",
    )
    return {"ok": True, "login": auth.login, "initial_password": auth.initial_password}


@app.post("/api/auth/logout")
def logout(request: Request, response: Response) -> dict:
    auth.revoke_sessions()
    response.delete_cookie(
        COOKIE_NAME, path="/", secure=_is_https(request), httponly=True, samesite="lax"
    )
    return {"ok": True}


@app.get("/api/auth/me")
def me(request: Request) -> dict:
    user = _session_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="unauthorized")
    return {
        "authenticated": True,
        "login": user,
        "initial_password": auth.initial_password,
        "name": os.environ.get("ASISTANT_PROD_NAME", "Руководитель"),
    }


@app.post("/api/auth/password")
def change_password(payload: PasswordIn, request: Request, response: Response) -> dict:
    user = _session_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="unauthorized")
    ok, reason = auth.change_password(payload.current_password, payload.new_password)
    if not ok:
        raise HTTPException(status_code=400, detail=reason)
    response.set_cookie(
        COOKIE_NAME,
        auth.sign_session(),
        max_age=SESSION_TTL,
        httponly=True,
        samesite="lax",
        secure=_is_https(request),
        path="/",
    )
    return {"ok": True}


@app.get("/healthz")
def healthz() -> dict:
    return {"ok": True, "service": "asistant-prod"}


@app.get("/", include_in_schema=False)
def web_index() -> FileResponse:
    return FileResponse(WEB_DIR / "index.html", media_type="text/html; charset=utf-8")


app.mount("/web", StaticFiles(directory=str(WEB_DIR), html=True), name="web")
app.mount("/m", StaticFiles(directory=str(MOBILE_DIR), html=True), name="mobile")
app.mount("/", engine_api.app)


def main() -> None:
    import uvicorn

    host = os.environ.get("ASISTANT_PROD_HOST", "127.0.0.1")
    port = int(os.environ.get("ASISTANT_PROD_PORT", "8020"))
    uvicorn.run(app, host=host, port=port, log_level=os.environ.get("ASISTANT_PROD_LOG", "info"))


if __name__ == "__main__":
    main()
