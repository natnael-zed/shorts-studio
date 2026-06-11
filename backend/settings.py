"""
settings.py - Application settings management backed by SQLite.
"""

from database import get_db


def get_all_settings() -> dict:
    """Return all settings as a dictionary."""
    with get_db() as conn:
        rows = conn.execute("SELECT key, value FROM settings").fetchall()
        return {row["key"]: row["value"] for row in rows}


def get_setting(key: str, default: str = None) -> str:
    """Get a single setting value by key."""
    with get_db() as conn:
        row = conn.execute("SELECT value FROM settings WHERE key = ?", (key,)).fetchone()
        return row["value"] if row else default


def update_settings(updates: dict) -> dict:
    """Update multiple settings at once. Returns the full settings dict."""
    with get_db() as conn:
        for key, value in updates.items():
            if value is not None:
                conn.execute(
                    "INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)",
                    (key, value),
                )
    return get_all_settings()
