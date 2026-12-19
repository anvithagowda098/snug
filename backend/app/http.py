"""Tiny helpers for API Gateway HTTP API (payload v2) handlers."""
from __future__ import annotations

import base64
import functools
import json
import logging
from datetime import datetime, timezone
from typing import Any, Callable

from engine.data import assumptions
from engine.types import InputError

log = logging.getLogger()
log.setLevel(logging.INFO)


class UpstreamError(Exception):
    """A dependency (weather API, AWS service) failed; not the caller's fault."""


class Forbidden(Exception):
    pass


def body(event: dict) -> dict:
    raw = event.get("body") or "{}"
    if event.get("isBase64Encoded"):
        raw = base64.b64decode(raw).decode("utf-8")
    try:
        data = json.loads(raw)
    except json.JSONDecodeError:
        raise InputError(["request body must be valid JSON"])
    if not isinstance(data, dict):
        raise InputError(["request body must be a JSON object"])
    return data


def query(event: dict) -> dict:
    return event.get("queryStringParameters") or {}


def header(event: dict, name: str) -> str:
    return {k.lower(): v for k, v in (event.get("headers") or {}).items()}.get(name.lower(), "")


def respond(status: int, payload: Any) -> dict:
    return {"statusCode": status, "headers": {"content-type": "application/json"},
            "body": json.dumps(payload, ensure_ascii=False)}


def api(fn: Callable[[dict], dict]) -> Callable[[dict, Any], dict]:
    @functools.wraps(fn)
    def wrapper(event: dict, context: Any = None) -> dict:
        try:
            out = fn(event)
            out.setdefault("estimate", True)
            out.setdefault("assumptions", assumptions())
            out.setdefault("generated_at", datetime.now(timezone.utc).isoformat(timespec="seconds"))
            return respond(200, out)
        except InputError as e:
            return respond(400, {"error": "invalid_input", "messages": e.errors})
        except Forbidden:
            return respond(403, {"error": "forbidden"})
        except UpstreamError as e:
            log.warning("upstream error: %s", e)
            return respond(502, {"error": "upstream_unavailable", "messages": [str(e)]})
        except Exception:
            log.exception("unhandled error")
            return respond(500, {"error": "internal_error", "messages": ["Something went wrong on our side."]})
    return wrapper
