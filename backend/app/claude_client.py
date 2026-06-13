"""Thin wrapper around the Anthropic SDK.

All generation / grading goes through `generate()`, which uses
`client.messages.parse()` with a Pydantic schema so we always get back a
validated object (the SDK retries the model on a schema mismatch).
"""
from __future__ import annotations

from typing import Type, TypeVar

import anthropic
from pydantic import BaseModel

from . import config, usage

T = TypeVar("T", bound=BaseModel)

_client: anthropic.Anthropic | None = None


def get_client() -> anthropic.Anthropic:
    global _client
    if _client is None:
        if not config.ANTHROPIC_API_KEY:
            raise RuntimeError(
                "ANTHROPIC_API_KEY is not set. Copy backend/.env.example to "
                "backend/.env and add your key, then restart the server."
            )
        _client = anthropic.Anthropic(api_key=config.ANTHROPIC_API_KEY)
    return _client


def generate(
    system: str, user: str, schema: Type[T], max_tokens: int = 6000, feature: str = "other"
) -> T:
    """Ask Claude for a single structured object validated against `schema`."""
    client = get_client()
    response = client.messages.parse(
        model=config.CLAUDE_MODEL,
        max_tokens=max_tokens,
        system=system,
        messages=[{"role": "user", "content": user}],
        output_format=schema,
    )
    try:
        usage.record(feature, config.CLAUDE_MODEL, response.usage)
    except Exception:  # noqa: BLE001 — never let usage tracking break a request
        pass
    if getattr(response, "stop_reason", None) == "refusal":
        raise RuntimeError("The model declined this request (safety refusal). Try a different prompt.")
    result = response.parsed_output
    if result is None:
        # Happens if the response was truncated (max_tokens) or had no parseable text.
        raise RuntimeError(
            "The model returned no structured output (the response may have hit "
            "max_tokens). Try again or shorten the input."
        )
    return result
