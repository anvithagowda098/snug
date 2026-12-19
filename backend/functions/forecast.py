"""GET /forecast?city=  -> location and tonight's hourly outdoor temperatures."""
from app import weather
from app.http import api, query
from engine.model import curve_times
from engine.types import InputError


@api
def handler(event):
    city = (query(event).get("city") or "").strip()
    if not city or len(city) > 80:
        raise InputError(["add ?city= with a city name"])
    loc, night = weather.tonight(city)
    return {
        "location": loc,
        "night": {"label": night.label, "hours": curve_times()[::6], "outdoor_hourly_c": list(night.hourly),
                  "min_c": min(night.hourly), "max_c": max(night.hourly)},
        "attribution": "Weather data by Open-Meteo.com (CC BY 4.0)",
    }
