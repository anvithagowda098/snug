"""Exact budget optimiser: enumerate every valid fix combination, keep the cost-vs-warmth frontier."""
from __future__ import annotations

import itertools
from dataclasses import dataclass
from typing import Optional

from . import fixes as fx
from .data import constants
from .model import MID, Night, RoomModel, Scenario, clock_to_offset, conductance, duration_h, night_min, ua_total

EPS = 1e-9


@dataclass(frozen=True)
class Evaluated:
    options: tuple[fx.FixOption, ...]
    cost: int
    gain: float      # overnight-min gain vs baseline, mid scenario, C
    h: float         # conductance with these fixes, W/K


def _units(options: list[fx.FixOption]) -> list[list[list[fx.FixOption]]]:
    """Slots grouped into independent units: two slots share a unit when their fixes touch the same
    leak or element. Fixes in different units change disjoint parts of the room, so their effects on
    UA and on leakage simply add up."""
    slot_list = list(fx.slots(options).values())
    parent = list(range(len(slot_list)))

    def find(i: int) -> int:
        while parent[i] != i:
            parent[i] = parent[parent[i]]
            i = parent[i]
        return i

    owner: dict[str, int] = {}
    for i, opts in enumerate(slot_list):
        for o in opts:
            for target, _ in (*o.leak_remove, *o.r_add):
                if target in owner:
                    parent[find(i)] = find(owner[target])
                else:
                    owner[target] = i
    units: dict[int, list[list[fx.FixOption]]] = {}
    for i, opts in enumerate(slot_list):
        units.setdefault(find(i), []).append(opts)
    return list(units.values())


def combination_count(options: list[fx.FixOption]) -> int:
    """How many valid fix combinations exist (one choice or none per exclusive slot)."""
    n = 1
    for opts in fx.slots(options).values():
        n *= len(opts) + 1
    return n


def enumerate_plans(m: RoomModel, night: Night, options: list[fx.FixOption]) -> list[Evaluated]:
    """Every combination that could be the best for some budget, evaluated by simulation.

    Exact, not a heuristic. Within a unit every joint choice is enumerated. Across units, a partial
    combination is dropped only when another one costs no more (and, at equal cost, has no more
    items) and removes at least as much UA and at least as much leakage. Such a combination can never
    give a lower conductance H for any completion, and the night's minimum depends on the room only
    through H, so it can never be chosen. This keeps big rooms with four window types fast.
    """
    ua0 = ua_total(m)
    leak0 = sum(l.ach for l in m.leaks)
    # state: (options, cost, n_items, UA removed, leakage removed)
    states: list[tuple[tuple[fx.FixOption, ...], int, int, float, float]] = [((), 0, 0, 0.0, 0.0)]
    for unit in _units(options):
        choices = []
        for combo in itertools.product(*[[None] + g for g in unit]):
            chosen = tuple(o for o in combo if o is not None)
            fixed = fx.apply(m, chosen)
            choices.append((chosen, sum(o.cost_inr for o in chosen), len(chosen),
                            ua0 - ua_total(fixed), leak0 - sum(l.ach for l in fixed.leaks)))
        merged = [(a[0] + b[0], a[1] + b[1], a[2] + b[2], a[3] + b[3], a[4] + b[4]) for a in states for b in choices]
        merged.sort(key=lambda s: (s[1], s[2], -s[3], -s[4]))
        kept: list[tuple[tuple[fx.FixOption, ...], int, int, float, float]] = []
        for s in merged:
            if not any(k[3] >= s[3] - EPS and k[4] >= s[4] - EPS for k in kept):
                kept.append(s)
        states = kept
    base = night_min(m, night)
    cache: dict[float, float] = {}
    out: list[Evaluated] = []
    for chosen, cost, _, _, _ in states:
        fixed = fx.apply(m, chosen)
        h = round(conductance(fixed), 9)
        if h not in cache:
            cache[h] = night_min(fixed, night)
        out.append(Evaluated(chosen, cost, cache[h] - base, h))
    return out


def _rank(e: Evaluated) -> tuple:
    return (e.cost, -round(e.gain, 9), len(e.options))


def frontier(plans: list[Evaluated]) -> list[Evaluated]:
    """Non-dominated (cost, gain) points, cheapest first. Ties: lower cost, then fewer items."""
    out: list[Evaluated] = []
    best = -float("inf")
    for e in sorted(plans, key=_rank):
        if e.gain > best + EPS:
            out.append(e)
            best = e.gain
    return out


def best_index(front: list[Evaluated], budget: int) -> int:
    idx = 0
    for i, e in enumerate(front):
        if e.cost <= budget:
            idx = i
    return idx


def best_for_budget(plans: list[Evaluated], budget: int) -> Evaluated:
    front = frontier(plans)
    return front[best_index(front, budget)]


def _bisect(f, lo: float, hi: float, iters: int = 40) -> float:
    """Find x in [lo, hi] with f(x) ~= 0 for increasing f."""
    for _ in range(iters):
        mid = (lo + hi) / 2
        if f(mid) < 0:
            lo = mid
        else:
            hi = mid
    return (lo + hi) / 2


def max_heater_hours() -> float:
    return max(0.0, duration_h() - clock_to_offset(constants()["heater_start_hour"]))


def heater_equivalence(base: RoomModel, plan: RoomModel, night: Night, cost_inr: int, heating: str,
                       tariff: float, scen: Scenario = MID) -> dict:
    """How the plan compares with heater use. Electric-heater users: hours of heater time the plan replaces."""
    hmax = max_heater_hours()
    if heating in ("electric_1kw", "electric_2kw") and base.heater_hours > 0:
        target = night_min(base, night, scen)
        user_h = base.heater_hours
        if night_min(plan, night, scen, heater_hours=0.0) >= target - EPS:
            needed = 0.0
        else:
            needed = _bisect(lambda h: night_min(plan, night, scen, heater_hours=h) - target, 0.0, user_h)
        saved_h = max(0.0, user_h - needed)
        kwh = saved_h * base.heater_w / 1000.0
        inr = kwh * tariff
        return {
            "mode": "saving",
            "heater_hours_saved": round(saved_h, 2),
            "kwh_saved_per_night": round(kwh, 2),
            "inr_saved_per_night": round(inr, 1),
            "payback_nights": (round(cost_inr / inr, 1) if inr > 0 else None) if cost_inr > 0 else 0,
        }
    w = constants()["equivalence_heater_w"]
    target = night_min(plan, night, scen)
    if target <= night_min(base, night, scen, heater_w=w, heater_hours=0.0) + EPS:
        hours, capped = 0.0, False
    elif target >= night_min(base, night, scen, heater_w=w, heater_hours=hmax) - EPS:
        hours, capped = hmax, True
    else:
        hours = _bisect(lambda h: night_min(base, night, scen, heater_w=w, heater_hours=h) - target, 0.0, hmax)
        capped = False
    return {
        "mode": "equivalent",
        "heater_w": w,
        "heater_hours": round(hours, 2),
        "capped": capped,
        "electricity_inr": round(hours * w / 1000.0 * tariff, 1),
    }
