"""Fit the room's air leakage to two real thermometer readings taken with no heater running."""
from __future__ import annotations

from dataclasses import dataclass, replace

from .data import constants
from .model import Night, RoomModel, clock_to_offset, duration_h, simulate
from .types import InputError


@dataclass(frozen=True)
class Reading:
    hour: float     # clock hour, e.g. 22.5 for 22:30
    temp_c: float


def calibrate(m: RoomModel, night: Night, first: Reading, second: Reading, iters: int = 60) -> dict:
    t1, t2 = clock_to_offset(first.hour), clock_to_offset(second.hour)
    if not (0 <= t1 < t2 <= duration_h()):
        raise InputError(["readings must both fall between 18:00 and 07:00, the first one earlier"])
    if t2 - t1 < 3:
        raise InputError(["take the two readings at least 3 hours apart"])
    c = constants()
    lo_ach, hi_ach = c["ach_calibration_range"]
    fit = replace(m, ach_min=c["ach_floor"])  # fit the real room; safety floors are re-applied afterwards
    leak_sum = sum(l.ach for l in fit.leaks)
    kmin, kmax = lo_ach / leak_sum, hi_ach / leak_sum

    def end_temp(k: float) -> float:
        scaled = replace(fit, leaks=tuple(replace(l, ach=l.ach * k) for l in fit.leaks))
        return simulate(scaled, night, heater_w=0.0, t0_h=t1, t_in0=first.temp_c, t1_h=t2)[-1]

    clamped = None
    if end_temp(kmin) < second.temp_c:
        k, clamped = kmin, "low"
    elif end_temp(kmax) > second.temp_c:
        k, clamped = kmax, "high"
    else:
        lo, hi = kmin, kmax  # end_temp falls as k rises
        for _ in range(iters):
            mid = (lo + hi) / 2
            if end_temp(mid) > second.temp_c:
                lo = mid
            else:
                hi = mid
        k = (lo + hi) / 2
    return {"ach_multiplier": k, "ach_fitted": round(k * leak_sum, 3), "ach_model": round(leak_sum, 3),
            "clamped": clamped}
