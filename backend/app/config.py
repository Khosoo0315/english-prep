"""Runtime configuration, loaded from environment / .env file."""
import os

from dotenv import load_dotenv

load_dotenv()

ANTHROPIC_API_KEY: str = os.environ.get("ANTHROPIC_API_KEY", "").strip()
CLAUDE_MODEL: str = os.environ.get("CLAUDE_MODEL", "claude-opus-4-8").strip()
