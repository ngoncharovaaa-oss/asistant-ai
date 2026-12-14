# -*- coding: utf-8 -*-
"""Аутентификация боевой версии AsiStantAI: PBKDF2-пароль и подписанная сессия."""
from __future__ import annotations

import base64
import hashlib
import hmac
import json
import os
import secrets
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
