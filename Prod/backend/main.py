# -*- coding: utf-8 -*-
"""Боевая версия AsiStantAI: веб-кабинет и мобильная PWA поверх движка.

Запуск из папки Prod:  python backend/main.py
Переменные окружения (или Prod/.env): ASISTANT_PROD_HOST, ASISTANT_PROD_PORT,
ASISTANT_PROD_LOGIN, ASISTANT_PROD_PASSWORD, ASISTANT_COOKIE_SECURE,
ASISTANT_SEED_DEMO, ASISTANT_ENGINE_DIR.
"""
from __future__ import annotations

import base64
import binascii
import imaplib
import json
import mimetypes
import os
import re
import secrets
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
CONNECT_DIR = PROD_DIR / "connect"

ENGINE_DIR = Path(
    os.environ.get("ASISTANT_ENGINE_DIR", str(PROJECT_DIR / "repo-stub"))
).expanduser().resolve()
if str(ENGINE_DIR) not in sys.path:
    sys.path.insert(0, str(ENGINE_DIR))

from backend.auth import AuthStore, ConnectAccountStore, SESSION_TTL  # noqa: E402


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

from app.config import Settings as EngineSettings  # noqa: E402
from app.links import LinkError, load as links_load, set_link  # noqa: E402
from app.live import ChannelError, Channels, mailbox_store, providers_public  # noqa: E402
from app.mailboxes import MailboxError  # noqa: E402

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
connect_accounts = ConnectAccountStore(DATA_DIR)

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


# ---------- «Мои каналы»: публичная страница /connect/ ----------
# У каждого браузера своя рабочая область users/<token>, привязанная к
# HttpOnly-cookie. Ящики, ссылки Zoom/Телемоста и Telegram-бот хранятся
# там же, данные руководителя и других пользователей не видны и не меняются.

CONNECT_COOKIE = "asistant_connect"
CONNECT_SESSION_COOKIE = "asistant_connect_session"
CONNECT_SESSION_TTL = ConnectAccountStore.SESSION_TTL
CONNECT_USERS_DIR = DATA_DIR / "users"
CONNECT_MAX_MAILBOXES = 5
CONNECT_COOKIE_TTL = 365 * 24 * 3600
CONNECT_POST_LIMIT = 40
CONNECT_POST_WINDOW = 600
_WORKSPACE_RE = re.compile(r"^[0-9a-f]{32}$")
_MB_ID_RE = re.compile(r"^mb[0-9a-f]{6}$")
_TG_TOKEN_RE = re.compile(r"^\d{5,15}:[A-Za-z0-9_-]{20,120}$")
_TG_CHAT_RE = re.compile(r"^(-?\d{5,20}|@[A-Za-z][A-Za-z0-9_]{3,31})$")
_HOST_RE = re.compile(
    r"^(?=.{4,253}$)[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?(\.[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?)+$"
)
_BLOCKED_HOST_PREFIXES = ("0.", "10.", "127.", "169.254.", "192.168.")

_connect_posts: dict[str, deque[float]] = defaultdict(deque)
_connect_lock = threading.Lock()


def _connect_rate_ok(ip: str) -> bool:
    now = time.time()
    with _connect_lock:
        queue = _connect_posts[ip]
        while queue and now - queue[0] > CONNECT_POST_WINDOW:
            queue.popleft()
        if len(queue) >= CONNECT_POST_LIMIT:
            return False
        queue.append(now)
        return True


def _connect_rate_limit(request: Request) -> None:
    if not _connect_rate_ok(_client_ip(request)):
        raise HTTPException(
            status_code=429,
            detail="Слишком много запросов. Подождите несколько минут и повторите.",
        )


def _connect_account(request: Request) -> dict | None:
    token = request.cookies.get(CONNECT_SESSION_COOKIE)
    return connect_accounts.verify_session(token) if token else None


def _account_public(account: dict | None) -> dict:
    if not account:
        return {
            "authenticated": False,
            "login": "",
            "lang": "ru",
            "avatar": "asya",
            "avatar_url": "",
        }
    lang = ConnectAccountStore.normalize_lang(account.get("lang"))
    avatar = ConnectAccountStore.normalize_avatar(account.get("avatar"))
    version = str(account.get("avatar_v") or "")
    if avatar == "custom":
        url = "/api/connect/avatar" + (f"?v={version}" if version else "")
    else:
        url = "/web/assets/asya.jpg"
    return {
        "authenticated": True,
        "login": str(account.get("login") or ""),
        "lang": lang,
        "avatar": avatar,
        "avatar_url": url,
    }


_AVATAR_MAX_BYTES = 400 * 1024


def _decode_avatar(image: str) -> tuple[bytes, str] | None:
    """Проверяет data URL фото и возвращает (байты, media type) или None."""
    value = (image or "").strip()
    if "," not in value or not value.startswith("data:image/"):
        return None
    header, _, body = value.partition(",")
    mime = header[5:].split(";", 1)[0].strip().lower()
    if mime not in ("image/jpeg", "image/jpg", "image/png", "image/webp"):
        return None
    if "base64" not in header.lower():
        return None
    try:
        raw = base64.b64decode(re.sub(r"\s+", "", body), validate=True)
    except (binascii.Error, ValueError):
        return None
    if not raw or len(raw) > _AVATAR_MAX_BYTES:
        return None
    if raw.startswith(b"\xff\xd8\xff"):
        return raw, "image/jpeg"
    if raw.startswith(b"\x89PNG\r\n\x1a\n"):
        return raw, "image/png"
    if len(raw) >= 12 and raw[:4] == b"RIFF" and raw[8:12] == b"WEBP":
        return raw, "image/webp"
    return None


def _save_avatar(ws_dir: Path, raw: bytes) -> bool:
    try:
        ws_dir.mkdir(parents=True, exist_ok=True)
        tmp = ws_dir / "avatar.tmp"
        tmp.write_bytes(raw)
        try:
            os.chmod(tmp, 0o600)
        except OSError:
            pass
        os.replace(tmp, ws_dir / "avatar.img")
        return True
    except OSError:
        return False


def _delete_avatar(ws_dir: Path) -> None:
    try:
        (ws_dir / "avatar.img").unlink()
    except OSError:
        pass


def _sniff_image(data: bytes) -> str:
    if data.startswith(b"\x89PNG\r\n\x1a\n"):
        return "image/png"
    if len(data) >= 12 and data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        return "image/webp"
    return "image/jpeg"


def _set_workspace_cookie(request: Request, response: Response, token: str) -> None:
    response.set_cookie(
        CONNECT_COOKIE,
        token,
        max_age=CONNECT_COOKIE_TTL,
        httponly=True,
        samesite="lax",
        secure=_is_https(request),
        path="/",
    )


def _set_account_cookies(request: Request, response: Response, entry: dict) -> None:
    _set_workspace_cookie(request, response, str(entry.get("ws") or ""))
    response.set_cookie(
        CONNECT_SESSION_COOKIE,
        connect_accounts.sign_session(entry),
        max_age=CONNECT_SESSION_TTL,
        httponly=True,
        samesite="lax",
        secure=_is_https(request),
        path="/",
    )


def _workspace_token(request: Request, response: Response) -> str:
    account = _connect_account(request)
    if account:
        token = str(account.get("ws") or "")
        if not _WORKSPACE_RE.match(token):
            token = secrets.token_hex(16)
    else:
        token = request.cookies.get(CONNECT_COOKIE, "")
        if not _WORKSPACE_RE.match(token or ""):
            token = secrets.token_hex(16)
    _set_workspace_cookie(request, response, token)
    return token


def _workspace_dir(token: str, create: bool = False) -> Path:
    path = CONNECT_USERS_DIR / token
    if create:
        path.mkdir(parents=True, exist_ok=True)
        try:
            os.chmod(path, 0o700)
        except OSError:
            pass
    return path


def _host_allowed(host: str) -> bool:
    value = (host or "").strip().lower()
    if not _HOST_RE.match(value):
        return False
    if value == "localhost" or value.endswith(".local") or value.endswith(".internal"):
        return False
    if value.startswith(_BLOCKED_HOST_PREFIXES):
        return False
    if value.startswith("172."):
        try:
            return not 16 <= int(value.split(".")[1]) <= 31
        except (IndexError, ValueError):
            return False
    return True


def _tg_load(ws_dir: Path) -> dict[str, str]:
    file = ws_dir / "telegram.json"
    data: dict = {}
    if file.exists():
        try:
            loaded = json.loads(file.read_text(encoding="utf-8"))
            if isinstance(loaded, dict):
                data = loaded
        except (OSError, ValueError):
            data = {}
    return {
        "token": str(data.get("token") or ""),
        "chat_id": str(data.get("chat_id") or ""),
        "username": str(data.get("username") or ""),
    }


def _tg_save(ws_dir: Path, token: str, chat_id: str, username: str) -> None:
    file = ws_dir / "telegram.json"
    if not token:
        try:
            if file.exists():
                file.unlink()
        except OSError:
            pass
        return
    ws_dir.mkdir(parents=True, exist_ok=True)
    payload = {"token": token, "chat_id": chat_id, "username": username}
    tmp = file.with_suffix(".tmp")
    tmp.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
    try:
        os.chmod(tmp, 0o600)
    except OSError:
        pass
    os.replace(tmp, file)


def _ws_settings(ws_dir: Path, tg: dict[str, str] | None = None) -> EngineSettings:
    env: dict[str, str] = {}
    if tg and tg.get("token"):
        env["TELEGRAM_BOT_TOKEN"] = tg["token"]
        if tg.get("chat_id"):
            env["TELEGRAM_CHAT_ID"] = tg["chat_id"]
            env["TELEGRAM_ALLOWED_CHATS"] = tg["chat_id"]
    return EngineSettings(
        data_dir=ws_dir,
        profiles_dir=engine_api.settings.profiles_dir,
        out_dir=ws_dir / "out",
        db_path=ws_dir / "asistant.db",
        env=env,
    )


def _connect_channels(settings: EngineSettings) -> Channels:
    return Channels(
        settings,
        imap_factory=lambda host, port: imaplib.IMAP4_SSL(host, port, timeout=12),
    )


def _connect_state(ws_dir: Path, account: dict | None = None) -> dict:
    settings = _ws_settings(ws_dir)
    links = links_load(settings)
    tg = _tg_load(ws_dir)
    mailboxes = [mb.public() for mb in mailbox_store(settings).list()]
    return {
        "mailboxes": mailboxes,
        "zoom": {"configured": bool(links.get("zoom")), "link": links.get("zoom", "")},
        "telemost": {"configured": bool(links.get("telemost")), "link": links.get("telemost", "")},
        "telegram": {
            "configured": bool(tg["token"]),
            "chat_id": tg["chat_id"],
            "username": tg["username"],
        },
        "providers": providers_public(),
        "max_mailboxes": CONNECT_MAX_MAILBOXES,
        "account": _account_public(account),
    }


def _tg_error(exc: ChannelError) -> HTTPException:
    text = str(exc).lower()
    if "network error" in text or "timed out" in text or "urlopen" in text:
        return HTTPException(
            status_code=502,
            detail="Не удалось связаться с api.telegram.org. Проверьте соединение и повторите.",
        )
    return HTTPException(
        status_code=400,
        detail="Telegram не принял токен бота. Скопируйте токен из @BotFather целиком (вид 123456789:AA…).",
    )


def _tg_chat_from_updates(ch: Channels) -> str:
    try:
        updates = ch.tg_updates(timeout=0)
    except ChannelError:
        return ""
    for update in reversed(updates or []):
        if not isinstance(update, dict):
            continue
        chat = None
        message = (
            update.get("message")
            or update.get("edited_message")
            or update.get("channel_post")
            or update.get("my_chat_member")
        )
        if isinstance(message, dict):
            chat = message.get("chat")
        if not chat and isinstance(update.get("callback_query"), dict):
            inner = update["callback_query"].get("message")
            if isinstance(inner, dict):
                chat = inner.get("chat")
        if isinstance(chat, dict) and chat.get("id") is not None:
            return str(chat["id"])
    return ""


class ConnectMailboxIn(BaseModel):
    provider: str = Field(default="gmail", max_length=30)
    label: str = Field(default="", max_length=80)
    address: str = Field(default="", max_length=200)
    password: str = Field(default="", max_length=300)
    from_name: str = Field(default="", max_length=120)
    imap_host: str = Field(default="", max_length=200)
    imap_port: int | None = Field(default=None, ge=1, le=65535)
    smtp_host: str = Field(default="", max_length=200)
    smtp_port: int | None = Field(default=None, ge=1, le=65535)


class ConnectLinkIn(BaseModel):
    provider: str = Field(default="", max_length=16)
    link: str = Field(default="", max_length=500)


class ConnectTelegramIn(BaseModel):
    token: str = Field(default="", max_length=200)
    chat_id: str = Field(default="", max_length=64)


class ConnectAccountIn(BaseModel):
    login: str = Field(default="", max_length=100)
    password: str = Field(default="", max_length=200)
    lang: str = Field(default="ru", max_length=8)
    avatar: str = Field(default="asya", max_length=16)
    avatar_image: str = Field(default="", max_length=600000)


class ConnectProfileIn(BaseModel):
    lang: str = Field(default="", max_length=8)
    avatar: str = Field(default="", max_length=16)
    avatar_image: str = Field(default="", max_length=600000)


@app.middleware("http")
async def guard(request: Request, call_next):
    path = request.url.path
    if path == "/api" or path.startswith("/api/"):
        public = (
            path == "/api/health"
            or path.startswith("/api/auth/")
            or path.startswith("/api/connect/")
        )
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
        "/connect",
        "/connect/",
        "/connect/index.html",
        "/connect/app.js",
        "/connect/styles.css",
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


@app.get("/api/connect/state")
def connect_state(request: Request, response: Response) -> dict:
    token = _workspace_token(request, response)
    return {
        "ok": True,
        "state": _connect_state(_workspace_dir(token), _connect_account(request)),
    }


def _connect_fail_key(request: Request) -> str:
    return "connect:" + _client_ip(request)


@app.post("/api/connect/register")
def connect_register(
    payload: ConnectAccountIn, request: Request, response: Response
) -> dict:
    _connect_rate_limit(request)
    fail_key = _connect_fail_key(request)
    if _too_many_failures(fail_key):
        raise HTTPException(
            status_code=429,
            detail="Слишком много попыток. Подождите несколько минут и повторите.",
        )
    current = request.cookies.get(CONNECT_COOKIE, "")
    adopt = ""
    if _WORKSPACE_RE.match(current or "") and _workspace_dir(current).exists():
        adopt = current
    lang = ConnectAccountStore.normalize_lang(payload.lang)
    avatar = ConnectAccountStore.normalize_avatar(payload.avatar)
    avatar_bytes = b""
    if avatar == "custom":
        if not payload.avatar_image:
            raise HTTPException(
                status_code=400, detail="Загрузите своё фото или выберите аватар Аси."
            )
        decoded = _decode_avatar(payload.avatar_image)
        if not decoded:
            raise HTTPException(
                status_code=400,
                detail="Не удалось сохранить фото. Выберите JPG, PNG или WebP до 5 МБ.",
            )
        avatar_bytes, _ = decoded
    avatar_v = str(int(time.time())) if avatar_bytes else ""
    entry, reason = connect_accounts.register(
        payload.login,
        payload.password,
        adopt_ws=adopt,
        lang=lang,
        avatar=avatar,
        avatar_v=avatar_v,
    )
    if not entry:
        messages = {
            "bad_login": "Логин — от 3 до 64 символов: латиница, цифры и . _ @ + -",
            "password_too_short": "Пароль должен быть не короче 8 символов.",
            "password_too_long": "Пароль слишком длинный.",
            "password_same": "Пароль не должен совпадать с логином.",
            "login_taken": "Этот логин уже зарегистрирован. Войдите под ним или выберите другой.",
        }
        raise HTTPException(
            status_code=409 if reason == "login_taken" else 400,
            detail=messages.get(reason, "Не удалось создать аккаунт."),
        )
    _clear_failures(fail_key)
    _set_account_cookies(request, response, entry)
    ws_dir = _workspace_dir(str(entry["ws"]), create=True)
    if avatar_bytes and not _save_avatar(ws_dir, avatar_bytes):
        raise HTTPException(
            status_code=400, detail="Не удалось сохранить фото. Попробуйте ещё раз."
        )
    return {
        "ok": True,
        "account": _account_public(entry),
        "state": _connect_state(ws_dir, entry),
    }


@app.post("/api/connect/login")
def connect_login(
    payload: ConnectAccountIn, request: Request, response: Response
) -> dict:
    _connect_rate_limit(request)
    fail_key = _connect_fail_key(request)
    if _too_many_failures(fail_key):
        raise HTTPException(
            status_code=429,
            detail="Слишком много попыток входа. Подождите несколько минут и повторите.",
        )
    entry = connect_accounts.authenticate(payload.login, payload.password)
    if not entry:
        _register_failure(fail_key)
        raise HTTPException(status_code=401, detail="Неверный логин или пароль.")
    _clear_failures(fail_key)
    _set_account_cookies(request, response, entry)
    ws_dir = _workspace_dir(str(entry["ws"]))
    return {
        "ok": True,
        "account": _account_public(entry),
        "state": _connect_state(ws_dir, entry),
    }


@app.post("/api/connect/logout")
def connect_logout(request: Request, response: Response) -> dict:
    account = _connect_account(request)
    if account:
        connect_accounts.revoke_sessions(account["login"])
    response.delete_cookie(
        CONNECT_SESSION_COOKIE,
        path="/",
        secure=_is_https(request),
        httponly=True,
        samesite="lax",
    )
    fresh = secrets.token_hex(16)
    _set_workspace_cookie(request, response, fresh)
    return {
        "ok": True,
        "account": _account_public(None),
        "state": _connect_state(_workspace_dir(fresh), None),
    }


@app.get("/api/connect/avatar")
def connect_avatar(request: Request) -> Response:
    account = _connect_account(request)
    token = str(account.get("ws") or "") if account else request.cookies.get(CONNECT_COOKIE, "")
    if not _WORKSPACE_RE.match(token or ""):
        raise HTTPException(status_code=404, detail="Аватар не загружен.")
    path = _workspace_dir(token) / "avatar.img"
    if not path.exists():
        raise HTTPException(status_code=404, detail="Аватар не загружен.")
    data = path.read_bytes()
    return Response(
        content=data,
        media_type=_sniff_image(data),
        headers={"Cache-Control": "private, no-cache", "X-Content-Type-Options": "nosniff"},
    )


@app.post("/api/connect/profile")
def connect_profile(
    payload: ConnectProfileIn, request: Request, response: Response
) -> dict:
    _connect_rate_limit(request)
    account = _connect_account(request)
    if not account:
        raise HTTPException(status_code=401, detail="Войдите в аккаунт, чтобы изменить профиль.")
    lang_in = (payload.lang or "").strip().lower()
    lang = None
    if lang_in:
        if lang_in not in ConnectAccountStore.LANGS:
            raise HTTPException(status_code=400, detail="Язык не поддерживается.")
        lang = lang_in
    avatar_in = (payload.avatar or "").strip().lower()
    avatar = None
    if avatar_in:
        if avatar_in not in ConnectAccountStore.AVATARS:
            raise HTTPException(status_code=400, detail="Неизвестный вариант аватара.")
        avatar = avatar_in
    token = _workspace_token(request, response)
    ws_dir = _workspace_dir(token, create=True)
    avatar_bytes = b""
    avatar_v = None
    if avatar == "custom":
        if payload.avatar_image:
            decoded = _decode_avatar(payload.avatar_image)
            if not decoded:
                raise HTTPException(
                    status_code=400,
                    detail="Не удалось сохранить фото. Выберите JPG, PNG или WebP до 5 МБ.",
                )
            avatar_bytes, _ = decoded
            avatar_v = str(int(time.time()))
        elif not (ws_dir / "avatar.img").exists():
            raise HTTPException(
                status_code=400, detail="Загрузите своё фото или выберите аватар Аси."
            )
    elif avatar == "asya":
        _delete_avatar(ws_dir)
    if avatar_bytes and not _save_avatar(ws_dir, avatar_bytes):
        raise HTTPException(status_code=400, detail="Не удалось сохранить фото. Попробуйте ещё раз.")
    entry = connect_accounts.update_profile(
        account["login"], lang=lang, avatar=avatar, avatar_v=avatar_v
    )
    if not entry:
        raise HTTPException(status_code=401, detail="Войдите в аккаунт, чтобы изменить профиль.")
    return {
        "ok": True,
        "account": _account_public(entry),
        "state": _connect_state(ws_dir, entry),
    }


@app.post("/api/connect/mailbox")
def connect_add_mailbox(
    payload: ConnectMailboxIn, request: Request, response: Response
) -> dict:
    _connect_rate_limit(request)
    token = _workspace_token(request, response)
    ws_dir = _workspace_dir(token, create=True)
    settings = _ws_settings(ws_dir)
    store = mailbox_store(settings)
    if len(store.list()) >= CONNECT_MAX_MAILBOXES:
        raise HTTPException(
            status_code=400,
            detail=f"В рабочей области уже {CONNECT_MAX_MAILBOXES} ящиков — удалите лишний.",
        )
    provider = payload.provider.strip().lower()
    if provider not in providers_public():
        raise HTTPException(status_code=400, detail="Неизвестный почтовый провайдер.")
    imap_host = payload.imap_host.strip()
    smtp_host = payload.smtp_host.strip()
    if provider == "custom":
        if not _host_allowed(imap_host) or not _host_allowed(smtp_host):
            raise HTTPException(
                status_code=400,
                detail="Укажите корректные IMAP- и SMTP-серверы (например imap.example.ru и smtp.example.ru).",
            )
    else:
        imap_host, smtp_host = "", ""
    password = payload.password.strip()
    if provider == "gmail":
        password = password.replace(" ", "")
    if not password:
        raise HTTPException(status_code=400, detail="Нужен пароль приложения.")
    try:
        mb = store.add(
            address=payload.address,
            password=password,
            provider=provider,
            label=payload.label,
            from_name=payload.from_name,
            imap_host=imap_host,
            imap_port=payload.imap_port,
            smtp_host=smtp_host,
            smtp_port=payload.smtp_port,
        )
    except MailboxError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from None
    check = _connect_channels(settings).check_mail(mb.id)
    return {
        "ok": True,
        "mailbox": mb.public(),
        "check": check,
        "state": _connect_state(ws_dir, _connect_account(request)),
    }


@app.post("/api/connect/mailbox/{mailbox_id}/check")
def connect_check_mailbox(
    mailbox_id: str, request: Request, response: Response
) -> dict:
    _connect_rate_limit(request)
    token = _workspace_token(request, response)
    ws_dir = _workspace_dir(token)
    if not _MB_ID_RE.match(mailbox_id or ""):
        raise HTTPException(status_code=404, detail="Ящик не найден в этой рабочей области.")
    settings = _ws_settings(ws_dir)
    mb = mailbox_store(settings).get(mailbox_id)
    if not mb:
        raise HTTPException(status_code=404, detail="Ящик не найден в этой рабочей области.")
    check = _connect_channels(settings).check_mail(mailbox_id)
    return {"ok": True, "check": check, "mailbox": mb.public()}


@app.delete("/api/connect/mailbox/{mailbox_id}")
def connect_delete_mailbox(
    mailbox_id: str, request: Request, response: Response
) -> dict:
    _connect_rate_limit(request)
    token = _workspace_token(request, response)
    ws_dir = _workspace_dir(token)
    if not _MB_ID_RE.match(mailbox_id or ""):
        raise HTTPException(status_code=404, detail="Ящик не найден в этой рабочей области.")
    settings = _ws_settings(ws_dir)
    if not mailbox_store(settings).remove(mailbox_id):
        raise HTTPException(status_code=404, detail="Ящик не найден в этой рабочей области.")
    return {"ok": True, "state": _connect_state(ws_dir, _connect_account(request))}


@app.post("/api/connect/link")
def connect_save_link(payload: ConnectLinkIn, request: Request, response: Response) -> dict:
    _connect_rate_limit(request)
    provider = payload.provider.strip().lower()
    hints = {
        "zoom": "Нужна ссылка на комнату Zoom: https://zoom.us/j/… , https://us02web.zoom.us/my/… и т. п.",
        "telemost": "Нужна ссылка на встречу Телемоста: https://telemost.yandex.ru/j/…",
    }
    if provider not in hints:
        raise HTTPException(status_code=400, detail="Поддерживаются только Zoom и Телемост.")
    token = _workspace_token(request, response)
    ws_dir = _workspace_dir(token, create=True)
    settings = _ws_settings(ws_dir)
    try:
        saved = set_link(settings, provider, payload.link)
    except LinkError:
        raise HTTPException(status_code=400, detail=hints[provider]) from None
    return {"ok": True, "saved": saved, "state": _connect_state(ws_dir, _connect_account(request))}


@app.post("/api/connect/telegram")
def connect_telegram(
    payload: ConnectTelegramIn, request: Request, response: Response
) -> dict:
    _connect_rate_limit(request)
    token = _workspace_token(request, response)
    tg_token = payload.token.strip()
    chat_id = payload.chat_id.strip()
    if not _TG_TOKEN_RE.match(tg_token):
        raise HTTPException(
            status_code=400,
            detail="Токен выглядит неверно. Нужен токен бота из @BotFather вида 123456789:AA…",
        )
    if chat_id and not _TG_CHAT_RE.match(chat_id):
        raise HTTPException(
            status_code=400,
            detail="chat_id — это число (например -1001234567890) или @имя_канала.",
        )
    ws_dir = _workspace_dir(token, create=True)
    probe = _connect_channels(_ws_settings(ws_dir, {"token": tg_token, "chat_id": chat_id}))
    try:
        info = probe.tg_check()
    except ChannelError as exc:
        raise _tg_error(exc)
    detected = ""
    if not chat_id:
        detected = _tg_chat_from_updates(probe)
        chat_id = detected
    username = str(info.get("username") or "")
    _tg_save(ws_dir, tg_token, chat_id, username)
    warning = ""
    if not chat_id:
        warning = (
            "Токен принят, но chat_id пока не найден: отправьте боту любое сообщение "
            "(например /start) и нажмите «Проверить»."
        )
    return {
        "ok": True,
        "username": username,
        "chat_id": chat_id,
        "detected_chat": detected,
        "warning": warning,
        "state": _connect_state(ws_dir, _connect_account(request)),
    }


@app.post("/api/connect/telegram/check")
def connect_telegram_check(request: Request, response: Response) -> dict:
    _connect_rate_limit(request)
    token = _workspace_token(request, response)
    ws_dir = _workspace_dir(token)
    tg = _tg_load(ws_dir)
    if not tg["token"]:
        raise HTTPException(status_code=400, detail="Бот ещё не подключён.")
    probe = _connect_channels(_ws_settings(ws_dir, tg))
    try:
        info = probe.tg_check()
    except ChannelError as exc:
        raise _tg_error(exc)
    username = str(info.get("username") or tg["username"])
    chat_id = tg["chat_id"]
    detected = ""
    if not chat_id:
        detected = _tg_chat_from_updates(probe)
        chat_id = detected
    if username != tg["username"] or chat_id != tg["chat_id"]:
        _tg_save(ws_dir, tg["token"], chat_id, username)
    warning = ""
    if not chat_id:
        warning = (
            "Токен рабочий, но chat_id не найден: отправьте боту любое сообщение "
            "и нажмите «Проверить» ещё раз."
        )
    return {
        "ok": True,
        "username": username,
        "chat_id": chat_id,
        "detected_chat": detected,
        "warning": warning,
        "state": _connect_state(ws_dir, _connect_account(request)),
    }


@app.delete("/api/connect/telegram")
def connect_telegram_delete(request: Request, response: Response) -> dict:
    _connect_rate_limit(request)
    token = _workspace_token(request, response)
    ws_dir = _workspace_dir(token)
    _tg_save(ws_dir, "", "", "")
    return {"ok": True, "state": _connect_state(ws_dir, _connect_account(request))}


@app.get("/", include_in_schema=False)
def web_index() -> FileResponse:
    return FileResponse(WEB_DIR / "index.html", media_type="text/html; charset=utf-8")


@app.get("/connect", include_in_schema=False)
def connect_index() -> FileResponse:
    return FileResponse(CONNECT_DIR / "index.html", media_type="text/html; charset=utf-8")


app.mount("/web", StaticFiles(directory=str(WEB_DIR), html=True), name="web")
app.mount("/m", StaticFiles(directory=str(MOBILE_DIR), html=True), name="mobile")
app.mount("/connect", StaticFiles(directory=str(CONNECT_DIR), html=True), name="connect")
app.mount("/", engine_api.app)


def main() -> None:
    import uvicorn

    host = os.environ.get("ASISTANT_PROD_HOST", "127.0.0.1")
    port = int(os.environ.get("ASISTANT_PROD_PORT", "8020"))
    uvicorn.run(app, host=host, port=port, log_level=os.environ.get("ASISTANT_PROD_LOG", "info"))


if __name__ == "__main__":
    main()
