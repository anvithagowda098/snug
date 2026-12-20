import json
import sys
import types
from datetime import datetime

import pytest

from app import alerts, weather
from engine.data import presets


def event(body=None, headers=None, qs=None):
    return {"body": json.dumps(body) if body is not None else None, "headers": headers or {},
            "queryStringParameters": qs}


PG = next(p["room"] for p in presets() if p["id"] == "pg")


def test_plan_demo_returns_plan():
    from functions.plan import handler
    res = handler(event({**PG, "demo": True}))
    assert res["statusCode"] == 200
    out = json.loads(res["body"])
    assert out["estimate"] is True and out["night"]["is_example"] is True
    assert out["frontier"][out["best_index"]]["cost_inr"] <= PG["budget_inr"]


def test_plan_bad_input_is_helpful_400():
    from functions.plan import handler
    res = handler(event({"city": "", "length_m": "big"}))
    assert res["statusCode"] == 400
    msgs = json.loads(res["body"])["messages"]
    assert any("city" in m for m in msgs) and any("length_m" in m for m in msgs)


def test_plan_invalid_json_is_400():
    from functions.plan import handler
    res = handler({"body": "{not json"})
    assert res["statusCode"] == 400


def test_calibrate_demo():
    from functions.calibrate import handler
    res = handler(event({**PG, "demo": True, "readings": [{"hour": 22, "temp_c": 12.5}, {"hour": 6, "temp_c": 10.2}]}))
    assert res["statusCode"] == 200
    out = json.loads(res["body"])
    assert out["calibrated"] is True and out["calibration"]["ach_fitted"] > 0


def test_admin_requires_key(monkeypatch):
    from functions.admin import handler
    monkeypatch.setenv("ADMIN_API_KEY", "correct-horse-battery")
    assert handler(event({}, headers={"x-api-key": "wrong"}))["statusCode"] == 403
    assert handler(event({}))["statusCode"] == 403


def test_rooms_subscribes_with_room_filter(monkeypatch):
    calls = {}
    fake = types.SimpleNamespace(client=lambda name: types.SimpleNamespace(
        subscribe=lambda **kw: calls.setdefault("sub", kw)))
    monkeypatch.setitem(sys.modules, "boto3", fake)
    monkeypatch.setenv("TOPIC_ARN", "arn:aws:sns:ap-south-1:123456789012:t")
    from app import store
    monkeypatch.setattr(store, "put_room", lambda *a: calls.setdefault("put", a))
    monkeypatch.setattr(weather, "tonight", lambda city, t=None: ({"name": city, "lat": 25.6, "lon": 85.1}, None))
    from functions.rooms import handler
    res = handler(event({**PG, "email": "someone@example.com"}))
    assert res["statusCode"] == 200
    room_id = json.loads(res["body"])["room_id"]
    assert json.loads(calls["sub"]["Attributes"]["FilterPolicy"]) == {"room_id": [room_id]}
    assert handler(event({**PG, "email": "not-an-email"}))["statusCode"] == 400


def test_alert_message_names_weak_spot_and_two_fixes():
    from engine.model import Night
    from engine.plan import build_plan
    from engine.types import RoomInput
    from engine.data import demo_night
    d = demo_night()
    night = Night.build(d["hourly_from_18"], d["day_max_c"], d["day_min_c"])
    plan = build_plan(RoomInput.from_dict(PG), night)
    subject, body = alerts.compose("Patna", plan)
    assert "Cold night" in subject and len(subject) < 100
    assert "biggest heat leak" in body and "1." in body and "2." in body
    assert "not measurements" in body


def test_alert_publish_carries_room_id(monkeypatch):
    published = []
    fake = types.SimpleNamespace(client=lambda name: types.SimpleNamespace(publish=lambda **kw: published.append(kw)))
    monkeypatch.setitem(sys.modules, "boto3", fake)
    monkeypatch.setenv("TOPIC_ARN", "arn:aws:sns:ap-south-1:123456789012:t")
    from app import store
    monkeypatch.setattr(store, "list_rooms", lambda: iter([{"room_id": "abc123", "email": "a@b.co", "room": PG,
                                                             "location": {"name": "Patna", "lat": 25.6, "lon": 85.1}}]))
    monkeypatch.setattr(store, "claim_alert", lambda *a, **k: True)
    monkeypatch.setattr(store, "put_plan", lambda *a: None)
    monkeypatch.setattr(weather, "forecast", lambda lat, lon: fake_forecast())
    report = alerts.run(now=datetime(2026, 12, 19, 16, 0, tzinfo=weather.IST))
    assert report["alerted"] and published[0]["MessageAttributes"]["room_id"]["StringValue"] == "abc123"


def fake_forecast():
    times, temps = [], []
    for day in ("2026-12-18", "2026-12-19", "2026-12-20"):
        for h in range(24):
            times.append(f"{day}T{h:02d}:00")
            temps.append(15.0 - abs(14 - h) * 0.8)
    return {"hourly": {"time": times, "temperature_2m": temps},
            "daily": {"time": ["2026-12-18", "2026-12-19", "2026-12-20"],
                      "temperature_2m_max": [15, 15, 15], "temperature_2m_min": [4, 4, 4]}}


def test_night_from_forecast_and_night_start():
    fc = fake_forecast()
    start = weather.night_start_for(datetime(2026, 12, 20, 3, 0, tzinfo=weather.IST))
    assert start.isoformat() == "2026-12-19"
    night = weather.night_from_forecast(fc, start)
    assert len(night.hourly) == 14 and night.t_in_assumed
    # mean of the day is 9.5 C but it is 11.8 C outside at 18:00, so the room starts at 11.8 + 2
    assert night.t_in_start == pytest.approx(max((15 + 4) / 2, night.hourly[0]) + 2)
    assert night.t_in_start == pytest.approx(13.8)
