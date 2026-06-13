"""Tracks Claude API token usage / estimated cost across requests.

Persisted to backend/usage.json so totals survive restarts. This is an
*estimate* for visibility — the authoritative bill is in the Anthropic console.
"""
from __future__ import annotations

import json
import os
import threading
from datetime import datetime, timezone

# USD per 1,000,000 tokens. cache_read ~0.1x input, cache_write ~1.25x input.
PRICING = {
    "claude-opus-4-8": {"in": 5.0, "out": 25.0, "cache_read": 0.5, "cache_write": 6.25},
    "claude-opus-4-7": {"in": 5.0, "out": 25.0, "cache_read": 0.5, "cache_write": 6.25},
    "claude-sonnet-4-6": {"in": 3.0, "out": 15.0, "cache_read": 0.3, "cache_write": 3.75},
    "claude-haiku-4-5": {"in": 1.0, "out": 5.0, "cache_read": 0.1, "cache_write": 1.25},
}
DEFAULT_PRICE = {"in": 5.0, "out": 25.0, "cache_read": 0.5, "cache_write": 6.25}

_LOCK = threading.Lock()
_PATH = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "usage.json"))


def _now() -> str:
    return datetime.now(timezone.utc).isoformat()


def _empty() -> dict:
    return {
        "calls": 0, "input_tokens": 0, "output_tokens": 0,
        "cache_read_tokens": 0, "cache_write_tokens": 0, "cost_usd": 0.0,
        "by_feature": {}, "recent": [], "started_at": _now(),
    }


def _load() -> dict:
    try:
        with open(_PATH, "r", encoding="utf-8") as f:
            return json.load(f)
    except Exception:  # noqa: BLE001
        return _empty()


def _save(d: dict) -> None:
    tmp = _PATH + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(d, f)
    os.replace(tmp, _PATH)


def _cost(model: str, inp: int, out: int, cr: int, cw: int) -> float:
    p = PRICING.get(model, DEFAULT_PRICE)
    return (inp * p["in"] + out * p["out"] + cr * p["cache_read"] + cw * p["cache_write"]) / 1_000_000


def record(feature: str, model: str, usage_obj) -> None:
    inp = getattr(usage_obj, "input_tokens", 0) or 0
    out = getattr(usage_obj, "output_tokens", 0) or 0
    cr = getattr(usage_obj, "cache_read_input_tokens", 0) or 0
    cw = getattr(usage_obj, "cache_creation_input_tokens", 0) or 0
    cost = _cost(model, inp, out, cr, cw)
    with _LOCK:
        d = _load()
        d["calls"] += 1
        d["input_tokens"] += inp
        d["output_tokens"] += out
        d["cache_read_tokens"] += cr
        d["cache_write_tokens"] += cw
        d["cost_usd"] = round(d["cost_usd"] + cost, 6)
        bf = d["by_feature"].setdefault(
            feature, {"calls": 0, "input_tokens": 0, "output_tokens": 0, "cost_usd": 0.0}
        )
        bf["calls"] += 1
        bf["input_tokens"] += inp
        bf["output_tokens"] += out
        bf["cost_usd"] = round(bf["cost_usd"] + cost, 6)
        d["recent"].insert(0, {
            "feature": feature, "model": model,
            "input_tokens": inp, "output_tokens": out,
            "cost_usd": round(cost, 6), "ts": _now(),
        })
        d["recent"] = d["recent"][:25]
        _save(d)


def summary() -> dict:
    with _LOCK:
        return _load()


def reset() -> None:
    with _LOCK:
        _save(_empty())
