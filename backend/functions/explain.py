"""POST /explain  {lang, plan facts} -> a short plain-language explanation written by Amazon Bedrock.

Numbers come only from the plan the user is looking at, and the reply is rejected if it contains any other.
"""
from __future__ import annotations

from app.explain import build_facts, explain
from app.http import UpstreamError, api, body

_client = None


def _converse(**kwargs):
    global _client
    if _client is None:
        import boto3
        from botocore.config import Config
        _client = boto3.client("bedrock-runtime", config=Config(
            connect_timeout=3, read_timeout=8, retries={"max_attempts": 1, "mode": "standard"}))
    return _client.converse(**kwargs)


@api
def handler(event):
    lang, facts = build_facts(body(event))
    try:
        return explain(lang, facts, _converse)
    except RuntimeError as e:
        raise UpstreamError(f"explain unavailable: {e}")
