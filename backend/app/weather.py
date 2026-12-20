"""Open-Meteo geocoding + forecast (free, no key; data CC BY 4.0) and 'tonight' extraction."""
from __future__ import annotations

import json
import re
import unicodedata
import urllib.parse
import urllib.request
from datetime import date, datetime, timedelta, timezone
from typing import Optional

from engine.data import constants
from engine.model import Night
from engine.types import InputError

from .http import UpstreamError

IST = timezone(timedelta(hours=5, minutes=30))
GEO_URL = "https://geocoding-api.open-meteo.com/v1/search"
FORECAST_URL = "https://api.open-meteo.com/v1/forecast"


def _get(url: str, params: dict) -> dict:
    full = f"{url}?{urllib.parse.urlencode(params)}"
    req = urllib.request.Request(full, headers={"User-Agent": "snug-app/1.0"})
    try:
        with urllib.request.urlopen(req, timeout=6) as r:
            return json.loads(r.read().decode("utf-8"))
    except Exception as e:  # network, HTTP or JSON error
        raise UpstreamError(f"weather service unavailable ({type(e).__name__})") from e


# Old or common names that the geocoder misses or sends to the wrong state.
ALIASES = {
    "bangalore": "Bengaluru", "gurgaon": "Gurugram", "allahabad": "Prayagraj", "banaras": "Varanasi",
    "benaras": "Varanasi", "benares": "Varanasi", "kashi": "Varanasi", "bombay": "Mumbai", "calcutta": "Kolkata",
    "madras": "Chennai", "cochin": "Kochi", "trivandrum": "Thiruvananthapuram", "mysore": "Mysuru", "poona": "Pune",
    "baroda": "Vadodara", "simla": "Shimla", "pondicherry": "Puducherry", "pondy": "Puducherry",
    "mangalore": "Mangaluru", "calicut": "Kozhikode", "belgaum": "Belagavi", "gulbarga": "Kalaburagi",
    "hubli": "Hubballi", "vizag": "Visakhapatnam", "gauhati": "Guwahati", "dehli": "Delhi", "dilli": "Delhi",
    "dharamshala": "Dharamsala", "dharmshala": "Dharamsala", "mcleodganj": "Dharamsala", "mcleod ganj": "Dharamsala",
    "ooty": "Udhagamandalam",
    # Hindi spellings the geocoder's Hindi index lacks
    "प्रयागराज": "Prayagraj", "इलाहाबाद": "Prayagraj", "गाज़ियाबाद": "Ghaziabad", "गाजियाबाद": "Ghaziabad",
    "गुड़गांव": "Gurugram", "गुड़गाँव": "Gurugram", "गुडगांव": "Gurugram", "गुरुग्राम": "Gurugram",
    "मनाली": "Manali", "इंदौर": "Indore", "इन्दौर": "Indore", "रांची": "Ranchi", "राँची": "Ranchi", "गया": "Gaya",
    "भागलपुर": "Bhagalpur", "मुज़फ़्फ़रपुर": "Muzaffarpur", "मुजफ्फरपुर": "Muzaffarpur", "झांसी": "Jhansi",
    "झाँसी": "Jhansi", "मुंबई": "Mumbai", "मुम्बई": "Mumbai", "बंबई": "Mumbai", "बम्बई": "Mumbai",
    "दार्जिलिंग": "Darjeeling", "नैनीताल": "Nainital", "ऋषिकेश": "Rishikesh", "पानीपत": "Panipat",
    "करनाल": "Karnal", "अंबाला": "Ambala", "अम्बाला": "Ambala", "पटियाला": "Patiala", "जालंधर": "Jalandhar",
    "जालन्धर": "Jalandhar", "सहारनपुर": "Saharanpur", "मुरादाबाद": "Moradabad", "बनारस": "Varanasi",
    "काशी": "Varanasi", "कलकत्ता": "Kolkata", "मद्रास": "Chennai", "बेंगलुरु": "Bengaluru", "बेंगलूरु": "Bengaluru",
    "बंगलौर": "Bengaluru", "बैंगलोर": "Bengaluru", "कुल्लू": "Kullu", "धर्मशाला": "Dharamsala",
    "मैकलोडगंज": "Dharamsala", "औली": "Auli",
}
# Famous cold towns that share a name with a bigger place elsewhere.
PREFER_REGION = {"manali": "Himachal Pradesh", "kullu": "Himachal Pradesh", "dharamsala": "Himachal Pradesh",
                 "auli": "Uttarakhand"}
_DEVANAGARI = re.compile(r"[\u0900-\u097F]")


def _fold(s: str) -> str:
    """Lower case, accents removed, single spaces: 'Jhānsi ' -> 'jhansi'."""
    s = unicodedata.normalize("NFKD", s)
    return " ".join("".join(ch for ch in s if not unicodedata.combining(ch)).lower().split())


def _pick(query: str, results: list[dict]) -> dict:
    want = PREFER_REGION.get(_fold(query))
    if want:
        for r in results:
            if r.get("admin1") == want:
                return r
    exact = [r for r in results if _fold(r.get("name", "")) == _fold(query)] or results
    populated = [r for r in exact if r.get("population")]
    return max(populated, key=lambda r: r["population"]) if populated else exact[0]


def geocode(city: str) -> dict:
    query = " ".join(city.split()).strip(" ,.")
    query = ALIASES.get(_fold(query), ALIASES.get(query, query))
    hindi = bool(_DEVANAGARI.search(query))
    params = {"count": 20, "language": "hi" if hindi else "en", "format": "json", "countryCode": "IN"}
    results = [r for r in (_get(GEO_URL, {"name": query, **params}).get("results") or [])
               if r.get("latitude") is not None and r.get("longitude") is not None]
    if not results and "," in query:  # "Patna, Bihar": try the town alone
        head = query.split(",")[0].strip()
        query = ALIASES.get(_fold(head), head)
        results = [r for r in (_get(GEO_URL, {"name": query, **params}).get("results") or [])
                   if r.get("latitude") is not None and r.get("longitude") is not None]
    if not results:
        raise InputError([f"We couldn't find '{city.strip()}' in India. Try the nearest larger city."])
    r = _pick(query, results)
    return {"name": r["name"], "region": r.get("admin1", ""), "lat": r["latitude"], "lon": r["longitude"]}


def forecast(lat: float, lon: float) -> dict:
    return _get(FORECAST_URL, {
        "latitude": lat, "longitude": lon, "hourly": "temperature_2m",
        "daily": "temperature_2m_min,temperature_2m_max", "timezone": "Asia/Kolkata",
        "forecast_days": 2, "past_days": 1,
    })


def night_start_for(now: datetime) -> date:
    """The night that is 'tonight': before 07:00 it is the night that began yesterday."""
    local = now.astimezone(IST)
    return local.date() - timedelta(days=1) if local.hour < constants()["sim_end_hour"] else local.date()


def night_from_forecast(fc: dict, start: date, t_in_start: Optional[float] = None, label: str = "") -> Night:
    c = constants()
    temps = dict(zip(fc["hourly"]["time"], fc["hourly"]["temperature_2m"]))
    t0 = datetime(start.year, start.month, start.day, c["sim_start_hour"])
    n = int((c["sim_end_hour"] - c["sim_start_hour"]) % 24) + 1
    hourly = []
    for i in range(n):
        key = (t0 + timedelta(hours=i)).strftime("%Y-%m-%dT%H:%M")
        if temps.get(key) is None:
            raise UpstreamError(f"forecast is missing {key}")
        hourly.append(float(temps[key]))
    daily = dict(zip(fc["daily"]["time"], zip(fc["daily"]["temperature_2m_max"], fc["daily"]["temperature_2m_min"])))
    day_max, day_min = daily.get(start.isoformat(), (max(hourly), min(hourly)))
    return Night.build(hourly, day_max, day_min, t_in_start, label=label or f"Night of {start.isoformat()}")


def tonight(city: str, t_in_start: Optional[float] = None, now: Optional[datetime] = None) -> tuple[dict, Night]:
    loc = geocode(city)
    fc = forecast(loc["lat"], loc["lon"])
    start = night_start_for(now or datetime.now(IST))
    return loc, night_from_forecast(fc, start, t_in_start)
