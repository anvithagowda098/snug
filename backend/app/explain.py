"""'Explain my plan' with Amazon Bedrock.

The model never computes anything. The server builds a small fact sheet from whitelisted fields of the
plan the user is looking at (fix ids are mapped to our own titles, breakdown ids to our own labels), the
model rewrites it in plain English or Hindi, and every number in its reply is checked against the facts.
A reply with a number we did not give it is thrown away.
"""
from __future__ import annotations

import json
import math
import os
import re
from typing import Any, Callable

import logging

from engine.data import fix_catalogue
from engine.types import InputError

log = logging.getLogger()
MODEL_IDS = [m.strip() for m in os.environ.get(
    "BEDROCK_MODEL_IDS", "apac.amazon.nova-lite-v1:0,global.amazon.nova-2-lite-v1:0").split(",") if m.strip()]

_BASE = {
    "en": "You explain a home-warming plan to a student or family in a cold room in India. "
          "Write three or four short sentences in plain, warm English, under eighty words. ",
    "hi": "You explain a home-warming plan to a student or family in a cold room in India. "
          "Write three or four short sentences in simple everyday Hindi (Devanagari script), under eighty words, "
          "with numbers as digits 0-9. ",
}
_RULES = (
    "First say where most heat escapes, using biggest_heat_escape exactly as written. "
    "Then name the fixes in the plan and its total cost, plan_cost_inr, in rupees (₹). "
    "Then give the effect: heat loss falls by heat_loss_cut_percent percent, and the room at 5 am goes from "
    "room_at_5am_without_plan_c to room_at_5am_with_plan_c °C. Finally say these are model estimates, not measurements. "
    "Use only the facts in the JSON and copy every number exactly as written there, as digits. "
    "Never add any other number, product, price, health or safety claim. Plain text: no lists, headings or markdown."
)
_SAFETY = " Begin with the safety_rule sentence, word for word."
_NOFIX = (" (no cheap fix reaches it)", " (इसका कोई सस्ता उपाय नहीं)")


def system_prompt(lang: str, facts: dict) -> str:
    return _BASE[lang] + _RULES + (_SAFETY if "safety_rule" in facts else "")

LABELS = {
    "base": ("background air leakage", "हवा का सामान्य रिसाव"),
    "walls": ("the walls", "दीवारें"),
    "roof": ("the roof", "छत"),
    "door": ("the door", "दरवाज़ा"),
    "door_gap": ("the gap under the door", "दरवाज़े के नीचे की दरार"),
    "vents": ("open vents", "खुले वेंट"),
    "safety_ventilation": ("ventilation kept open for safety", "सुरक्षा के लिए खुला रखा वेंटिलेशन"),
    "window": ("the window glass", "खिड़की का काँच"),
    "window_gap": ("gaps around the window", "खिड़की की दरारें"),
}
_BREAKDOWN_ID = re.compile(r"^(base|walls|roof|door|door_gap|vents|safety_ventilation|window|window_gap)(?::\d{1,2})?$")
_CITY = re.compile(r"[^\w\s,.\-\u0900-\u097F]")
_DEV_DIGITS = str.maketrans("०१२३४५६७८९", "0123456789")
_NUM = re.compile(r"\d+(?:[.,]\d+)*")


def _num(d: dict, key: str, lo: float, hi: float, nd: int) -> float:
    v = d.get(key)
    if isinstance(v, bool) or not isinstance(v, (int, float)) or not math.isfinite(v) or not lo <= v <= hi:
        raise InputError([f"{key} must be a number between {lo:g} and {hi:g}"])
    return round(float(v), nd) if nd else int(round(v))


def build_facts(req: dict) -> tuple[str, dict]:
    """Validate the request and return (lang, facts). Only whitelisted, range-checked fields get through."""
    lang = req.get("lang", "en")
    if lang not in _BASE:
        raise InputError(["lang must be 'en' or 'hi'"])
    hi = lang == "hi"
    titles = {f["id"]: (f["title"], f.get("title_hi") or f["title"]) for f in fix_catalogue()}

    fixes = req.get("fixes")
    if not isinstance(fixes, list) or len(fixes) > 12:
        raise InputError(["fixes must be a list of at most 12 items"])
    fx = []
    for f in fixes:
        if not isinstance(f, dict) or f.get("id") not in titles:
            raise InputError(["unknown fix"])
        fx.append({"fix": titles[f["id"]][hi], "cost_inr": _num(f, "cost_inr", 0, 100000, 0)})

    escapes = []
    for b in (req.get("breakdown") or [])[:3]:
        if not isinstance(b, dict) or not isinstance(b.get("id"), str) or not _BREAKDOWN_ID.match(b["id"]):
            raise InputError(["unknown breakdown item"])
        escapes.append({"where": LABELS[b["id"].split(":")[0]][hi], "share_percent": _num(b, "share_pct", 0, 100, 0),
                        "cheap_fix_exists": bool(b.get("fixable"))})

    city = _CITY.sub("", str(req.get("city") or ""))[:60].strip()
    facts: dict[str, Any] = {
        "place": city or ("उदाहरण की एक ठंडी रात" if hi else "an example cold night"),
        "tonight_outdoor_low_c": _num(req, "outdoor_low_c", -60, 50, 1),
        "budget_inr": _num(req, "budget_inr", 0, 100000, 0),
        "plan_cost_inr": _num(req, "plan_cost_inr", 0, 100000, 0),
        "number_of_fixes": len(fx),
        "fixes": fx,
        "heat_loss_cut_percent": _num(req, "heat_loss_cut_pct", 0, 100, 0),
        "room_at_5am_without_plan_c": _num(req, "room_5am_before_c", -60, 60, 1),
        "room_at_5am_with_plan_c": _num(req, "room_5am_after_c", -60, 60, 1),
        "warmer_at_5am_c": {k: _num(req, f"gain_{k}_c", -5, 30, 1) for k in ("likely", "low", "high")},
        "biggest_heat_escape": (escapes[0]["where"] + ("" if escapes[0]["cheap_fix_exists"] else _NOFIX[hi])) if escapes else "",
        "biggest_heat_escape_share_percent": escapes[0]["share_percent"] if escapes else 0,
        "other_heat_escapes": [e["where"] for e in escapes[1:]],
        "angithi_coal_or_gas_heater_in_room": bool(req.get("combustion")),
    }
    h = req.get("heater")
    if isinstance(h, dict) and h.get("mode") == "saving":
        facts["electric_heater"] = {"hours_less_per_night": _num(h, "hours", 0, 24, 1),
                                    "rupees_saved_per_night": _num(h, "inr", 0, 10000, 0)}
    elif isinstance(h, dict) and h.get("mode") == "equivalent":
        facts["same_warmth_as_a_heater"] = {"heater_kw": _num(h, "kw", 0, 5, 1), "hours": _num(h, "hours", 0, 24, 1)}
    if facts["angithi_coal_or_gas_heater_in_room"]:
        facts["safety_rule"] = ("कोयला, अंगीठी या गैस हीटर के साथ कमरा कभी पूरा बंद न करें, एक खिड़की थोड़ी खुली रखें।" if hi else
                                "Never sleep in a closed room with an angithi, coal or gas heater; keep a window slightly open.")
    return lang, facts


def _allowed(facts: Any, out: set[float]) -> set[float]:
    if isinstance(facts, dict):
        for v in facts.values():
            _allowed(v, out)
    elif isinstance(facts, list):
        for v in facts:
            _allowed(v, out)
    elif isinstance(facts, (int, float)) and not isinstance(facts, bool):
        out.update({float(facts), abs(float(facts)), float(round(abs(facts)))})
    return out


def numbers_ok(text: str, facts: dict) -> bool:
    """True if every number in the text is one we gave the model (or 5, as in '5 am')."""
    allowed = _allowed(facts, {5.0})
    for tok in _NUM.findall(text.translate(_DEV_DIGITS)):
        tok = tok.replace(",", "") if re.fullmatch(r"\d{1,3}(,\d{2,3})+", tok) else tok.replace(",", ".")
        try:
            x = float(tok)
        except ValueError:
            return False
        if not any(abs(x - a) < 0.051 for a in allowed):
            return False
    return True


def _clean(text: str) -> str:
    text = re.sub(r"₹\s*(-?\d+(?:[.,]\d+)?\s*°)", r"\1", text)   # a rupee sign stuck on a temperature
    return re.sub(r"[*#_`>]+", "", text).strip()


def explain(lang: str, facts: dict, converse: Callable[..., dict]) -> dict:
    """Ask Bedrock for the explanation; try each configured model until one answers with checked numbers."""
    last_error = "no model configured"
    for model in MODEL_IDS:
        for attempt in range(2):
            try:
                resp = converse(
                    modelId=model,
                    system=[{"text": system_prompt(lang, facts)}],
                    messages=[{"role": "user", "content": [{"text": json.dumps(facts, ensure_ascii=False)}]}],
                    inferenceConfig={"maxTokens": 500, "temperature": 0.2 if attempt == 0 else 0.0},
                )
            except Exception as e:  # access not enabled for this model, throttling, timeouts: try the next one
                last_error = getattr(e, "response", {}).get("Error", {}).get("Code") or type(e).__name__
                break
            parts = resp.get("output", {}).get("message", {}).get("content", [])
            text = _clean(" ".join(p.get("text", "") for p in parts if isinstance(p, dict)))
            if text and len(text) < 1200 and numbers_ok(text, facts):
                return {"text": text, "lang": lang, "model": model, "numbers_checked": True}
            last_error = "reply failed the number check"
            log.info("explain: %s reply rejected: %s", model, text[:400])
    raise RuntimeError(last_error)
