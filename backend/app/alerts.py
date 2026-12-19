"""Cold-night check: for each saved room, re-run the model for tonight and email its own weak spot."""
from __future__ import annotations

import json
import os
from datetime import datetime
from typing import Optional

from engine.data import constants
from engine.plan import build_plan
from engine.safety import CO_BANNER
from engine.types import RoomInput

from . import store, weather


def compose(city: str, plan: dict) -> tuple[str, str]:
    """Subject and body for one room's alert. Pure function (unit-tested)."""
    front = plan["frontier"]
    best = front[plan["best_index"]]
    if not best["fixes"]:
        best = next((p for p in front if p["fixes"]), best)
    tmin = plan["night"]["outdoor_min_c"]
    leaks = [b for b in plan["breakdown"] if b["fixable"]] or plan["breakdown"]
    leak = leaks[0]
    top = sorted(best["fixes"], key=lambda f: -f["est_gain_c"]["mid"])[:2]
    lines = [
        f"Tonight in {city}: low {tmin:.0f}°C outside.",
        f"Your room: about {plan['baseline']['at_report_hour_c']['mid']:.0f}°C at 5 am as it is (model estimate).",
        "",
        f"Your biggest heat leak is {leak['label'].lower()} ({leak['share']:.0%} of heat loss).",
    ]
    if top:
        lines += ["", "Before bed:"]
        lines += [f"{i}. {f['title']}. {f['what_to_do'][0]}" for i, f in enumerate(top, 1)]
        r = best["at_report_hour_c"]
        lines += ["", f"With your plan: est. {r['mid']:.0f}°C at 5 am (likely {r['low']:.0f} to {r['high']:.0f}°C)."]
    if plan["safety"]["combustion"]:
        lines += ["", "SAFETY: " + CO_BANNER]
    lines += ["", "Estimates from a simplified physics model, not measurements.", "Snug"]
    first = top[0]["title"].lower() if top else "close the curtains"
    subject = f"Cold night ({tmin:.0f}°C): {first} before bed"
    return subject, "\n".join(lines)


def run(only_room: Optional[str] = None, force: bool = False, now: Optional[datetime] = None) -> dict:
    import boto3
    sns = boto3.client("sns")
    c = constants()
    now = now or datetime.now(weather.IST)
    day = weather.night_start_for(now).isoformat()
    cache: dict[tuple, dict] = {}
    report = {"checked": 0, "alerted": [], "skipped": []}
    for r in store.list_rooms():
        if only_room and r["room_id"] != only_room:
            continue
        report["checked"] += 1
        if not r["email"]:
            report["skipped"].append({"room_id": r["room_id"], "reason": "no email"})
            continue
        room = RoomInput.from_dict(r["room"])
        loc = r["location"]
        key = (round(loc["lat"], 2), round(loc["lon"], 2))
        if key not in cache:
            cache[key] = weather.forecast(loc["lat"], loc["lon"])
        night = weather.night_from_forecast(cache[key], weather.night_start_for(now), room.indoor_temp_at_sunset_c)
        plan = build_plan(room, night)
        best = plan["frontier"][plan["best_index"]]
        cold = (min(night.hourly) <= c["alert_outdoor_min_c"]) or (best["min_c"]["mid"] <= c["alert_room_min_c"])
        if not (cold or force):
            report["skipped"].append({"room_id": r["room_id"], "reason": "not cold enough"})
            continue
        if not store.claim_alert(day, r["room_id"], force=force):
            report["skipped"].append({"room_id": r["room_id"], "reason": "already alerted today"})
            continue
        subject, message = compose(loc.get("name") or room.city, plan)
        sns.publish(TopicArn=os.environ["TOPIC_ARN"], Subject=subject[:99], Message=message,
                    MessageAttributes={"room_id": {"DataType": "String", "StringValue": r["room_id"]}})
        store.put_plan(r["room_id"], {"night": plan["night"], "best": {k: best[k] for k in
                       ("cost_inr", "gain_c", "min_c", "at_report_hour_c", "heat_loss_cut_pct")},
                       "fixes": [f["key"] for f in best["fixes"]]})
        report["alerted"].append({"room_id": r["room_id"], "subject": subject})
    return report
