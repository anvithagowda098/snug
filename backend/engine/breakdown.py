"""'Where your heat escapes': each element's and each named leak's share of heat loss."""
from __future__ import annotations

from .data import constants
from .fixes import FixOption
from .model import MID, Night, RoomModel, Scenario, ach_total, conductance


def breakdown(m: RoomModel, night: Night, base_curve_mid: list[float], options: list[FixOption],
              scen: Scenario = MID) -> list[dict]:
    c = constants()
    air = c["air_heat_capacity_w_per_m3k_per_ach"]
    touched = {t for o in options for t, _ in (*o.leak_remove, *o.r_add)}
    items: list[dict] = []
    for e in m.elements:
        items.append({"id": e.id, "label": e.label, "kind": e.kind, "w_per_k": e.ua * scen.u,
                      "fixable": e.id in touched})
    leak_sum = sum(l.ach for l in m.leaks) * scen.ach
    for l in m.leaks:
        items.append({"id": l.id, "label": l.label, "kind": l.kind, "w_per_k": air * l.ach * scen.ach * m.volume,
                      "fixable": l.id in touched})
    extra = ach_total(m, scen.ach) - leak_sum
    if extra > 1e-9:
        items.append({"id": "safety_ventilation", "label": "Fresh air kept for safety", "kind": "ventilation",
                      "w_per_k": air * extra * m.volume, "fixable": False})
    total = conductance(m, scen)
    # Watts at the coldest outdoor hour of the night.
    i_cold = min(range(len(night.hourly)), key=lambda i: night.hourly[i])
    step_h = c["sim_dt_min"] / 60.0
    t_in = base_curve_mid[min(len(base_curve_mid) - 1, int(round(i_cold / step_h)))]
    dt = max(0.0, t_in - night.hourly[i_cold])
    for it in items:
        it["share"] = round(it["w_per_k"] / total, 4)
        it["watts_at_coldest"] = round(it["w_per_k"] * dt, 1)
        it["w_per_k"] = round(it["w_per_k"], 2)
    items.sort(key=lambda it: -it["share"])
    return items
