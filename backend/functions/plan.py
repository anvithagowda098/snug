"""POST /plan  RoomInput (+ "demo": true) -> baseline, breakdown, frontier of plans, best plan for the budget."""
from app.http import api, body
from engine.plan import build_plan
from functions.common import room_and_night


@api
def handler(event):
    room, loc, night = room_and_night(body(event))
    out = build_plan(room, night)
    out["location"] = loc
    out["attribution"] = "Weather data by Open-Meteo.com (CC BY 4.0)"
    return out
