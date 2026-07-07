import json
import os
import uuid
from datetime import datetime, timedelta, timezone

import jwt
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from . import db
from .models import AuthToken, Credentials, UserPreferences, UserProfile

JWT_SECRET = os.environ.get("JWT_SECRET", "dev-secret-change-me")
JWT_ALGO = "HS256"
DEMO_EMAIL = "demo@onmyway.ua"

app = FastAPI(title="onMyWay auth-service", version="0.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
def _startup():
    db.init_db()


def _issue_token(email: str) -> AuthToken:
    payload = {
        "sub": email,
        "exp": datetime.now(timezone.utc) + timedelta(days=7),
    }
    token = jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGO)
    return AuthToken(accessToken=token, tokenType="bearer")


@app.post("/auth/register", response_model=AuthToken, status_code=201, tags=["auth"])
def register(body: Credentials):
    with db.get_conn() as conn:
        existing = conn.execute("SELECT id FROM users WHERE email = ?", (body.email,)).fetchone()
        if existing:
            raise HTTPException(status_code=409, detail="user already exists")
        conn.execute(
            "INSERT INTO users (id, email, password_hash, display_name, created_at) VALUES (?, ?, ?, ?, ?)",
            (
                str(uuid.uuid4()),
                body.email,
                db.hash_password(body.password),
                body.email.split("@")[0],
                datetime.now(timezone.utc).isoformat(),
            ),
        )
    return _issue_token(body.email)


@app.post("/auth/login", response_model=AuthToken, tags=["auth"])
def login(body: Credentials):
    with db.get_conn() as conn:
        row = conn.execute(
            "SELECT password_hash FROM users WHERE email = ?", (body.email,)
        ).fetchone()
    # Allow the demo account to enter the MVP flow without a prior signup.
    if body.email == DEMO_EMAIL and row is None:
        return _issue_token(body.email)
    if row is None or not db.verify_password(body.password, row["password_hash"]):
        raise HTTPException(status_code=401, detail="invalid credentials")
    return _issue_token(body.email)


@app.get("/me/profile", response_model=UserProfile, tags=["auth"])
def get_profile():
    with db.get_conn() as conn:
        row = conn.execute(
            "SELECT email, display_name FROM users WHERE email = ?", (DEMO_EMAIL,)
        ).fetchone()
    if row:
        return UserProfile(email=row["email"], displayName=row["display_name"])
    return UserProfile()


@app.get("/me/preferences", response_model=UserPreferences, tags=["auth"])
def get_preferences():
    with db.get_conn() as conn:
        row = conn.execute(
            "SELECT payload FROM preferences WHERE user_email = ?", (DEMO_EMAIL,)
        ).fetchone()
    if row:
        return UserPreferences(**json.loads(row["payload"]))
    return UserPreferences()


@app.put("/me/preferences", response_model=UserPreferences, tags=["auth"])
def put_preferences(prefs: UserPreferences):
    with db.get_conn() as conn:
        conn.execute(
            "INSERT INTO preferences (user_email, payload) VALUES (?, ?) "
            "ON CONFLICT(user_email) DO UPDATE SET payload = excluded.payload",
            (DEMO_EMAIL, prefs.model_dump_json()),
        )
    return prefs


@app.get("/health", tags=["system"])
def health():
    return {"status": "ok", "service": "auth-service"}
