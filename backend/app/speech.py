"""Read the plan explanation aloud with Amazon Polly, in Indian English or Hindi.

Only text the server itself produced (the checked explanation) is ever spoken, so the endpoint can't be used
as a general text-to-speech service. If Polly fails, the explanation is returned without audio.
"""
from __future__ import annotations

import base64
import logging
import re
from typing import Callable

log = logging.getLogger()

VOICES = {  # tried in order: Kajal (neural) speaks Indian English and Hindi; Aditi (standard) is the fallback
    "en": [("Kajal", "neural", "en-IN"), ("Aditi", "standard", "en-IN")],
    "hi": [("Kajal", "neural", "hi-IN"), ("Aditi", "standard", "hi-IN")],
}
_WORDS = {
    "en": {"rupees": "rupees", "deg": " degrees", "pct": " percent", "minus": "minus "},
    "hi": {"rupees": "रुपये", "deg": " डिग्री", "pct": " प्रतिशत", "minus": "माइनस "},
}


def speakable(text: str, lang: str) -> str:
    """Spell out symbols a voice reads badly: ₹170 -> 170 rupees, 17.1°C -> 17.1 degrees, 15% -> 15 percent."""
    w = _WORDS[lang]
    text = re.sub(r"₹\s*(\d+(?:[.,]\d+)*)", lambda m: f"{m.group(1)} {w['rupees']}", text)
    text = re.sub(r"(?<![\w.])[−-](?=\d)", w["minus"], text)   # a sign, not a range dash
    text = re.sub(r"\s*°\s*C\b", w["deg"], text)
    return re.sub(r"\s*%", w["pct"], text)


def synthesize(text: str, lang: str, polly: Callable[..., dict]) -> dict | None:
    for voice, engine, code in VOICES[lang]:
        try:
            resp = polly(Text=speakable(text, lang), VoiceId=voice, Engine=engine, LanguageCode=code,
                         OutputFormat="mp3", SampleRate="22050")
            audio = resp["AudioStream"].read()
        except Exception as e:
            log.info("polly %s/%s failed: %s", voice, engine, getattr(e, "response", {}).get("Error", {}).get("Code") or type(e).__name__)
            continue
        if audio:
            return {"mime": "audio/mpeg", "b64": base64.b64encode(audio).decode("ascii"), "voice": voice}
    return None
