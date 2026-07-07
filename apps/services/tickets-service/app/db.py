import json
import os
import sqlite3
from contextlib import contextmanager

DB_PATH = os.environ.get("TICKETS_DB_PATH", "/data/tickets.db")
os.makedirs(os.path.dirname(DB_PATH), exist_ok=True)


def _connect() -> sqlite3.Connection:
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db() -> None:
    with _connect() as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS tickets (
                id TEXT PRIMARY KEY,
                payload TEXT NOT NULL
            )
            """
        )


@contextmanager
def get_conn():
    conn = _connect()
    try:
        yield conn
        conn.commit()
    finally:
        conn.close()


def save_ticket(conn: sqlite3.Connection, ticket: dict) -> None:
    conn.execute(
        "INSERT INTO tickets (id, payload) VALUES (?, ?) "
        "ON CONFLICT(id) DO UPDATE SET payload = excluded.payload",
        (ticket["id"], json.dumps(ticket)),
    )


def get_ticket(conn: sqlite3.Connection, ticket_id: str) -> dict | None:
    row = conn.execute("SELECT payload FROM tickets WHERE id = ?", (ticket_id,)).fetchone()
    return json.loads(row["payload"]) if row else None


def list_tickets(conn: sqlite3.Connection) -> list[dict]:
    rows = conn.execute("SELECT payload FROM tickets ORDER BY rowid DESC").fetchall()
    return [json.loads(r["payload"]) for r in rows]
