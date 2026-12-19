"""Loads constants from backend/data/*.json. Values wrapped as {"value", "source"} are unwrapped."""
from __future__ import annotations

import json
from functools import lru_cache
from pathlib import Path
from typing import Any

DATA_DIR = Path(__file__).resolve().parent.parent / "data"


def _unwrap(obj: Any) -> Any:
    if isinstance(obj, dict):
        if "value" in obj and "source" in obj:
            return obj["value"]
        return {k: _unwrap(v) for k, v in obj.items() if k not in ("source", "_comment")}
    if isinstance(obj, list):
        return [_unwrap(v) for v in obj]
    return obj


@lru_cache(maxsize=None)
def raw(name: str) -> dict:
    with open(DATA_DIR / f"{name}.json", encoding="utf-8") as f:
        return json.load(f)


@lru_cache(maxsize=None)
def constants() -> dict:
    return _unwrap(raw("model"))


@lru_cache(maxsize=None)
def materials() -> dict:
    return _unwrap(raw("materials"))


def fix_catalogue() -> list[dict]:
    return raw("fixes")["fixes"]


def combustion_allowed() -> frozenset[str]:
    return frozenset(raw("fixes")["combustion_allowed"])


def free_tips() -> list[dict]:
    return raw("fixes")["free_tips"]


def assumptions() -> list[str]:
    return raw("assumptions")["assumptions"]


def presets() -> list[dict]:
    return raw("presets")["presets"]


def demo_night() -> dict:
    return raw("demo_night")
