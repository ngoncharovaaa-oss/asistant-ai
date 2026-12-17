# -*- coding: utf-8 -*-
"""Аутентификация боевой версии AsiStantAI: PBKDF2-пароль и подписанная сессия."""
from __future__ import annotations

import base64
import hashlib
import hmac
import json
import os
import re
import secrets
import threading
import time
from pathlib import Path

PBKDF2_ITERATIONS = 310_000
SESSION_TTL = 14 * 24 * 3600


def _b64e(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).rstrip(b"=").decode("ascii")


def _b64d(text: str) -> bytes:
    pad = "=" * (-len(text) % 4)
    return base64.urlsafe_b64decode(text + pad)


def hash_password(password: str, salt: bytes | None = None, iterations: int = PBKDF2_ITERATIONS) -> str:
    salt = salt or secrets.token_bytes(16)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt, iterations)
    return f"pbkdf2_sha256${iterations}${salt.hex()}${digest.hex()}"


def verify_password(password: str, stored: str) -> bool:
    try:
        algo, iterations, salt_hex, digest_hex = stored.split("$")
        if algo != "pbkdf2_sha256":
            return False
        digest = hashlib.pbkdf2_hmac(
            "sha256", password.encode("utf-8"), bytes.fromhex(salt_hex), int(iterations)
        )
        return hmac.compare_digest(digest.hex(), digest_hex)
    except Exception:
        return False


class AuthStore:
    def __init__(self, data_dir: Path, login: str = "admin", env_password: str = ""):
        self.data_dir = data_dir
        data_dir.mkdir(parents=True, exist_ok=True)
        self.auth_path = data_dir / "auth.json"
        self.secret_path = data_dir / "secret.key"
        self.initial_path = data_dir / "initial-password.txt"
        self._secret = self._load_secret()
        self.data = self._load()
        if not self.data:
            self._bootstrap(login.strip() or "admin", env_password)

    def _load_secret(self) -> bytes:
        if self.secret_path.exists():
            value = self.secret_path.read_text(encoding="utf-8").strip()
            if value:
                try:
                    return bytes.fromhex(value)
                except ValueError:
                    pass
        secret = secrets.token_bytes(32)
        self.secret_path.write_text(secret.hex(), encoding="utf-8")
        self._restrict(self.secret_path)
        return secret

    @staticmethod
    def _restrict(path: Path) -> None:
        try:
            os.chmod(path, 0o600)
        except OSError:
            pass

    def _load(self) -> dict:
        if not self.auth_path.exists():
            return {}
        try:
            data = json.loads(self.auth_path.read_text(encoding="utf-8"))
        except (json.JSONDecodeError, OSError):
            return {}
        if not data.get("login") or not data.get("password_hash"):
            return {}
        return data

    def _save(self) -> None:
        self.auth_path.write_text(
            json.dumps(self.data, ensure_ascii=False, indent=2), encoding="utf-8"
        )
        self._restrict(self.auth_path)

    def _bootstrap(self, login: str, env_password: str) -> None:
        initial = False
        password = env_password.strip()
        if not password:
            password = secrets.token_urlsafe(12)
            initial = True
        now = time.strftime("%Y-%m-%dT%H:%M:%S")
        self.data = {
            "login": login,
            "password_hash": hash_password(password),
            "initial_password": initial,
            "created_at": now,
            "changed_at": "" if initial else now,
        }
        self._save()
        if initial:
            self.initial_path.write_text(
                "AsiStantAI — начальный пароль администратора\n"
                f"Логин: {login}\n"
                f"Пароль: {password}\n"
                "Войдите в веб-версию и смените пароль в меню профиля.\n"
                "После смены пароля этот файл удаляется автоматически.\n",
                encoding="utf-8",
            )
            self._restrict(self.initial_path)

    @property
    def login(self) -> str:
        return self.data.get("login", "")

    @property
    def initial_password(self) -> bool:
        return bool(self.data.get("initial_password"))

    def revoke_sessions(self) -> None:
        self.data["session_epoch"] = int(self.data.get("session_epoch") or 1) + 1
        self._save()

    def check(self, login: str, password: str) -> bool:
        ok_login = hmac.compare_digest(login.strip().lower(), self.login.strip().lower())
        ok_password = verify_password(password, self.data.get("password_hash", ""))
        return ok_login and ok_password

    def change_password(self, current: str, new: str) -> tuple[bool, str]:
        if not verify_password(current, self.data.get("password_hash", "")):
            return False, "bad_current_password"
        if len(new) < 8:
            return False, "password_too_short"
        if new == current:
            return False, "password_same"
        self.data["password_hash"] = hash_password(new)
        self.data["initial_password"] = False
        self.data["changed_at"] = time.strftime("%Y-%m-%dT%H:%M:%S")
        self.data["session_epoch"] = int(self.data.get("session_epoch") or 1) + 1
        self._save()
        try:
            if self.initial_path.exists():
                self.initial_path.unlink()
        except OSError:
            pass
        return True, "ok"

    def sign_session(self, ttl: int = SESSION_TTL) -> str:
        now = int(time.time())
        payload = _b64e(
            json.dumps(
                {
                    "sub": self.login,
                    "iat": now,
                    "exp": now + ttl,
                    "v": int(self.data.get("session_epoch") or 1),
                    "n": secrets.token_hex(8),
                },
                separators=(",", ":"),
            ).encode("utf-8")
        )
        sig = hmac.new(self._secret, payload.encode("ascii"), hashlib.sha256).hexdigest()
        return f"{payload}.{sig}"

    def verify_session(self, token: str | None) -> str | None:
        if not token or "." not in token:
            return None
        payload, _, sig = token.partition(".")
        expected = hmac.new(self._secret, payload.encode("ascii"), hashlib.sha256).hexdigest()
        if not hmac.compare_digest(sig, expected):
            return None
        try:
            data = json.loads(_b64d(payload))
        except Exception:
            return None
        if int(data.get("exp", 0)) < int(time.time()):
            return None
        if int(data.get("v", 0)) != int(self.data.get("session_epoch") or 1):
            return None
        sub = str(data.get("sub") or "")
        if not hmac.compare_digest(sub.lower(), self.login.lower()):
            return None
        return sub


class ConnectAccountStore:
    """Аккаунты пользователей публичной страницы /connect/.

    Хранит логин, PBKDF2-хеш пароля и идентификатор рабочей области;
    сессия — подписанная HMAC-cookie со своим сроком и отзывом по epoch.
    """

    SESSION_TTL = 30 * 24 * 3600
    MIN_PASSWORD = 8
    MAX_PASSWORD = 200
    LANGS = ("ru", "en")
    AVATARS = ("asya", "custom")
    _LOGIN_RE = re.compile(r"^[A-Za-z0-9][A-Za-z0-9._@+-]{2,63}$")

    def __init__(self, data_dir: Path, secret: bytes | None = None):
        self.data_dir = data_dir
        data_dir.mkdir(parents=True, exist_ok=True)
        self.path = data_dir / "connect_accounts.json"
        self.secret_path = data_dir / "secret.key"
        self._lock = threading.RLock()
        self._secret = secret or self._load_secret()
        self._dummy_hash = hash_password(secrets.token_urlsafe(16))
        self.users = self._load()

    def _load_secret(self) -> bytes:
        if self.secret_path.exists():
            value = self.secret_path.read_text(encoding="utf-8").strip()
            if value:
                try:
                    return bytes.fromhex(value)
                except ValueError:
                    pass
        secret = secrets.token_bytes(32)
        self.secret_path.write_text(secret.hex(), encoding="utf-8")
        self._restrict(self.secret_path)
        return secret

    @staticmethod
    def _restrict(path: Path) -> None:
        try:
            os.chmod(path, 0o600)
        except OSError:
            pass

    def _load(self) -> dict:
        if not self.path.exists():
            return {}
        try:
            data = json.loads(self.path.read_text(encoding="utf-8"))
        except (json.JSONDecodeError, OSError):
            return {}
        users = data.get("users") if isinstance(data, dict) else None
        return users if isinstance(users, dict) else {}

    def _save(self) -> None:
        tmp = self.path.with_suffix(".tmp")
        tmp.write_text(
            json.dumps({"users": self.users}, ensure_ascii=False, indent=2),
            encoding="utf-8",
        )
        self._restrict(tmp)
        os.replace(tmp, self.path)

    @staticmethod
    def normalize(login: str) -> str:
        value = (login or "").strip()
        if not ConnectAccountStore._LOGIN_RE.match(value):
            return ""
        return value.lower()

    @staticmethod
    def normalize_lang(lang: str | None) -> str:
        value = (lang or "").strip().lower()
        return value if value in ConnectAccountStore.LANGS else "ru"

    @staticmethod
    def normalize_avatar(avatar: str | None) -> str:
        value = (avatar or "").strip().lower()
        return value if value in ConnectAccountStore.AVATARS else "asya"

    def register(
        self,
        login: str,
        password: str,
        adopt_ws: str = "",
        lang: str = "ru",
        avatar: str = "asya",
        avatar_v: str = "",
    ) -> tuple[dict | None, str]:
        key = self.normalize(login)
        if not key:
            return None, "bad_login"
        password = password or ""
        if len(password) < self.MIN_PASSWORD:
            return None, "password_too_short"
        if len(password) > self.MAX_PASSWORD:
            return None, "password_too_long"
        if password.strip().lower() == key:
            return None, "password_same"
        with self._lock:
            if key in self.users:
                return None, "login_taken"
            used = {str(u.get("ws") or "") for u in self.users.values()}
            ws = adopt_ws if adopt_ws and adopt_ws not in used else secrets.token_hex(16)
            self.users[key] = {
                "login": login.strip(),
                "password_hash": hash_password(password),
                "ws": ws,
                "session_epoch": 1,
                "created_at": time.strftime("%Y-%m-%dT%H:%M:%S"),
                "lang": self.normalize_lang(lang),
                "avatar": self.normalize_avatar(avatar),
                "avatar_v": str(avatar_v or ""),
            }
            self._save()
            return dict(self.users[key]), "ok"

    def update_profile(
        self,
        login: str,
        lang: str | None = None,
        avatar: str | None = None,
        avatar_v: str | None = None,
    ) -> dict | None:
        key = self.normalize(login)
        with self._lock:
            entry = self.users.get(key) if key else None
            if not entry:
                return None
            if lang is not None:
                entry["lang"] = self.normalize_lang(lang)
            if avatar is not None:
                entry["avatar"] = self.normalize_avatar(avatar)
                if avatar == "asya":
                    entry["avatar_v"] = ""
                elif avatar_v is not None:
                    entry["avatar_v"] = str(avatar_v)
            self._save()
            return dict(entry)

    def authenticate(self, login: str, password: str) -> dict | None:
        key = self.normalize(login)
        with self._lock:
            entry = self.users.get(key) if key else None
            stored = entry.get("password_hash", "") if entry else self._dummy_hash
            ok = verify_password(password or "", stored)
            if not entry or not ok:
                return None
            return dict(entry)

    def revoke_sessions(self, login: str) -> None:
        key = self.normalize(login)
        with self._lock:
            entry = self.users.get(key)
            if not entry:
                return
            entry["session_epoch"] = int(entry.get("session_epoch") or 1) + 1
            self._save()

    def sign_session(self, entry: dict, ttl: int = SESSION_TTL) -> str:
        now = int(time.time())
        payload = _b64e(
            json.dumps(
                {
                    "sub": self.normalize(entry.get("login", "")),
                    "iat": now,
                    "exp": now + ttl,
                    "v": int(entry.get("session_epoch") or 1),
                    "n": secrets.token_hex(8),
                },
                separators=(",", ":"),
            ).encode("utf-8")
        )
        sig = hmac.new(self._secret, payload.encode("ascii"), hashlib.sha256).hexdigest()
        return f"{payload}.{sig}"

    def verify_session(self, token: str | None) -> dict | None:
        if not token or "." not in token:
            return None
        payload, _, sig = token.partition(".")
        expected = hmac.new(self._secret, payload.encode("ascii"), hashlib.sha256).hexdigest()
        if not hmac.compare_digest(sig, expected):
            return None
        try:
            data = json.loads(_b64d(payload))
        except Exception:
            return None
        if int(data.get("exp", 0)) < int(time.time()):
            return None
        key = str(data.get("sub") or "")
        with self._lock:
            entry = self.users.get(key)
            if not entry:
                return None
            if int(data.get("v", 0)) != int(entry.get("session_epoch") or 1):
                return None
            return dict(entry)
