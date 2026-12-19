"""POST /calibrate  RoomInput + two readings -> fitted air leakage and a re-run plan.

Body extras: "readings": [{"hour": 22, "temp_c": 14.5}, {"hour": 6, "temp_c": 12.0}]  (no heater on between them)
             "night_start": "YYYY-MM-DD" (optional; default: the night that started yesterday)
"""
from datetime import date, datetime, timedelta

from app import weather
from app.http import api, body
from engine.calibrate import Reading, calibrate
from engine.model import build_model
from engine.plan import build_plan
from engine.types import InputError
from functions.common import room_and_night


def _readings(data):
    rs = data.get("readings")
    try:
        r1, r2 = (Reading(float(r["hour"]), float(r["temp_c"])) for r in rs)
    except Exception:
        raise InputError(["readings must be two items like {\"hour\": 22, \"temp_c\": 14.5}"])
    return r1, r2


@api
def handler(event):
    data = body(event)
    r1, r2 = _readings(data)
    room, loc, tonight = room_and_night(data)
    if data.get("demo") is True:
        last_night = tonight
    else:
        try:
            start = date.fromisoformat(data["night_start"]) if data.get("night_start") else \
                datetime.now(weather.IST).date() - timedelta(days=1)
        except ValueError:
            raise InputError(["night_start must be a date like 2026-12-19"])
        last_night = weather.night_from_forecast(weather.forecast(loc["lat"], loc["lon"]), start)
    fit = calibrate(build_model(room), last_night, r1, r2)
    out = build_plan(room, tonight, ach_multiplier=fit["ach_multiplier"])
    out["calibration"] = fit
    out["location"] = loc
    return out
