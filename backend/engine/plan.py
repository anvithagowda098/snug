"""Top-level entry point: everything the results screen needs for one room and one night."""
from __future__ import annotations

from datetime import datetime, timezone
from typing import Optional

from . import fixes as fx
from . import safety
from .breakdown import breakdown
from .data import assumptions, constants, free_tips
from .model import (Night, RoomModel, build_model, conductance, ach_total, curve_times, overnight_min,
                    scale_leaks, scenarios, simulate, temp_at_report_hour)
from .optimiser import Evaluated, best_index, combination_count, enumerate_plans, frontier, heater_equivalence
from .types import RoomInput

CHART_EVERY_MIN = 30


def _r(x: float, n: int = 2) -> float:
    return round(x, n)


def _range(values: dict[str, float]) -> dict:
    """mid value plus the low/high bounds across all scenarios."""
    return {"mid": _r(values["mid"]), "low": _r(min(values.values())), "high": _r(max(values.values()))}


def _thin(curve: list[float]) -> list[float]:
    every = CHART_EVERY_MIN // constants()["sim_dt_min"]
    return [_r(t) for t in curve[::every]]


def _fix_detail(o: fx.FixOption, plan: Evaluated, base: RoomModel, room: RoomInput, night: Night,
                shares: dict[str, dict]) -> dict:
    entry = fx.catalogue_entry(o.fix_id)
    with_all = fx.apply(base, plan.options)
    without = fx.apply(base, tuple(p for p in plan.options if p.key != o.key))
    gains = {k: overnight_min(simulate(with_all, night, s)) - overnight_min(simulate(without, night, s))
             for k, s in scenarios().items()}
    title = entry["title"]
    if o.group is not None:
        g = room.window_groups[o.group]
        if len(room.window_groups) > 1:
            title += f" (window group {o.group + 1})"
        elif g.count > 1:
            title += f" ({g.count} windows)"
    target_id = entry["why"] if entry["why"] in ("door_gap", "vents", "roof") else f"{entry['why']}:{o.group}"
    t = shares.get(target_id)
    why = (f"Targets {t['label'].lower()}: {t['share']:.0%} of your room's heat loss tonight." if t
           else "Reduces heat loss from this part of the room.")
    return {
        "id": o.fix_id, "key": o.key, "title": title, "title_hi": entry.get("title_hi"),
        "what_to_do": entry["what_to_do"], "why": why, "cost_inr": o.cost_inr,
        "est_gain_c": _range(gains), "confidence": entry["confidence"],
    }


def build_plan(room: RoomInput, night: Night, ach_multiplier: Optional[float] = None) -> dict:
    base = build_model(room)
    if ach_multiplier is not None:
        base = scale_leaks(base, ach_multiplier)
    scens = scenarios()
    base_curves = {k: simulate(base, night, s) for k, s in scens.items()}
    base_min = {k: overnight_min(c) for k, c in base_curves.items()}
    options = fx.candidates(room)
    plans = enumerate_plans(base, night, options)
    front = frontier(plans)
    items = breakdown(base, night, base_curves["mid"], options)
    shares = {it["id"]: it for it in items}
    h_base = conductance(base)

    out_front = []
    for e in front:
        fm = fx.apply(base, e.options)
        curves = {k: simulate(fm, night, s) for k, s in scens.items()}
        mins = {k: overnight_min(c) for k, c in curves.items()}
        out_front.append({
            "cost_inr": e.cost,
            "n_items": len(e.options),
            "gain_c": _range({k: mins[k] - base_min[k] for k in scens}),
            "min_c": _range(mins),
            "at_report_hour_c": _range({k: temp_at_report_hour(c) for k, c in curves.items()}),
            "heat_loss_cut_pct": _r((h_base - e.h) / h_base * 100, 1),
            "curves": {k: _thin(c) for k, c in curves.items()},
            "fixes": [_fix_detail(o, e, base, room, night, shares) for o in e.options],
            "heater": heater_equivalence(base, fm, night, e.cost, room.heating, room.tariff_inr_per_kwh),
        })

    c = constants()
    return {
        "estimate": True,
        "generated_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "assumptions": assumptions(),
        "night": {
            "label": night.label,
            "is_example": night.is_example,
            "outdoor_hourly_c": list(night.hourly),
            "outdoor_min_c": min(night.hourly),
            "t_in_start_c": _r(night.t_in_start),
            "t_in_assumed": night.t_in_assumed,
            "report_hour": c["report_hour"],
        },
        "curve_times": curve_times()[:: CHART_EVERY_MIN // c["sim_dt_min"]],
        "baseline": {
            "curves": {k: _thin(cv) for k, cv in base_curves.items()},
            "min_c": _range(base_min),
            "at_report_hour_c": _range({k: temp_at_report_hour(cv) for k, cv in base_curves.items()}),
            "h_w_per_k": _r(h_base, 1),
            "ach": _r(ach_total(base), 2),
        },
        "breakdown": items,
        "frontier": out_front,
        "best_index": best_index(front, room.budget_inr),
        "budget_inr": room.budget_inr,
        "combinations_tested": combination_count(options),
        "warnings": safety.warnings(room),
        "safety": {"combustion": safety.is_combustion(room)},
        "free_tips": free_tips(),
        "calibrated": ach_multiplier is not None,
    }
