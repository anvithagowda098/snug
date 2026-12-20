"""POST /explain  {lang, plan facts, speak?} -> a short plain-language explanation written by Amazon Bedrock,
plus the same text read aloud by Amazon Polly (unless speak is false).

Numbers come only from the plan the user is looking at, and the reply is rejected if it contains any other.
"""
from __future__ import annotations

from app.explain import build_facts, explain
from app.http import UpstreamError, api, body
from app.speech import synthesize

_clients: dict = {}


def _client(name: str, read_timeout: int):
    if name not in _clients:
        import boto3
        from botocore.config import Config
        _clients[name] = boto3.client(name, config=Config(
            connect_timeout=3, read_timeout=read_timeout, retries={"max_attempts": 1, "mode": "standard"}))
    return _clients[name]


def _converse(**kwargs):
    return _client("bedrock-runtime", 8).converse(**kwargs)


def _polly(**kwargs):
    return _client("polly", 6).synthesize_speech(**kwargs)


@api
def handler(event):
    req = body(event)
    lang, facts = build_facts(req)
    try:
        out = explain(lang, facts, _converse)
    except RuntimeError as e:
        raise UpstreamError(f"explain unavailable: {e}")
    out["audio"] = synthesize(out["text"], lang, _polly) if req.get("speak", True) is not False else None
    return out
