"""Open-Meteo geocoding + forecast (free, no key; data CC BY 4.0) and 'tonight' extraction."""
from __future__ import annotations

import json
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


def geocode(city: str) -> dict:
    data = _get(GEO_URL, {"name": city, "count": 1, "language": "en", "format": "json", "countryCode": "IN"})
    results = data.get("results") or []
    if not results:
        raise InputError([f"We couldn't find '{city}'. Try the nearest larger city."])
    r = results[0]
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
