"""Room heat-loss model (conductance) and the overnight lumped 1R1C simulation. SI units inside."""
from __future__ import annotations

import math
from dataclasses import dataclass, replace
from typing import Optional

from . import safety
from .data import constants, materials
from .types import RoomInput, _exterior_wall_area


@dataclass(frozen=True)
class Element:
    """A conduction path to outside: U (W/m2K) x area (m2)."""
    id: str
    label: str
    kind: str  # wall | window | roof | door
    u: float
    area: float
    group: Optional[int] = None

    @property
    def ua(self) -> float:
        return self.u * self.area


@dataclass(frozen=True)
class Leak:
    """A named air-leakage component, in air changes per hour."""
    id: str
    label: str
    kind: str  # base | window_gap | door_gap | vents
    ach: float
    group: Optional[int] = None


@dataclass(frozen=True)
class RoomModel:
    elements: tuple[Element, ...]
    leaks: tuple[Leak, ...]
    volume: float          # m3
    capacitance: float     # J/K
    ach_min: float         # floor applied after fixes (higher for combustion heating)
    occupants_w: float
    heater_w: float
    heater_hours: float


@dataclass(frozen=True)
class Scenario:
    name: str
    u: float
    ach: float
    c: float


def scenarios() -> dict[str, Scenario]:
    return {k: Scenario(k, v["u"], v["ach"], v["c"]) for k, v in constants()["scenarios"].items()}


MID = Scenario("mid", 1.0, 1.0, 1.0)


@dataclass(frozen=True)
class Night:
    """Hourly outdoor temperatures from sim_start_hour (18:00) to sim_end_hour (07:00) inclusive."""
    hourly: tuple[float, ...]
    t_in_start: float
    t_in_assumed: bool
    label: str = ""
    is_example: bool = False

    @staticmethod
    def build(hourly: list[float], day_max: float, day_min: float, t_in_start: Optional[float] = None,
              label: str = "", is_example: bool = False) -> "Night":
        assumed = t_in_start is None
        if assumed:
            # Indoor at 18:00 ~ the day's mean outdoor temperature + offset, but never below the
            # 18:00 outdoor temperature + offset (a cold morning must not make the evening room colder than outside).
            t_in_start = max((day_max + day_min) / 2, hourly[0]) + constants()["start_temp_offset_c"]
        return Night(tuple(float(x) for x in hourly), float(t_in_start), assumed, label, is_example)


def duration_h() -> float:
    c = constants()
    return float((c["sim_end_hour"] - c["sim_start_hour"]) % 24)


def clock_to_offset(hour: float) -> float:
    """Clock hour (e.g. 22.5 or 6) -> hours since the simulation start (18:00)."""
    return (hour - constants()["sim_start_hour"]) % 24


def build_model(room: RoomInput) -> RoomModel:
    c, mat = constants(), materials()
    elements: list[Element] = []
    leaks: list[Leak] = [Leak("base", "Background air leakage", "base", c["ach_base"])]

    window_area = sum(g.glass_area_m2 for g in room.window_groups)
    door_area = c["door_area_m2"] if room.door.is_exterior else 0.0
    wall_area = max(0.0, _exterior_wall_area(room) - window_area - door_area)
    if wall_area > 0:
        n = room.exterior_walls
        elements.append(Element("walls", f"Outside wall{'s' if n > 1 else ''} ({n})", "wall",
                                mat["wall"][room.wall_type]["u"], wall_area))
    multi = len(room.window_groups) > 1
    for i, g in enumerate(room.window_groups):
        name = f"Window group {i + 1}" if multi else ("Window" if g.count == 1 else f"Windows ({g.count})")
        elements.append(Element(f"window:{i}", f"{name}: glass & frame", "window",
                                mat["window"][g.frame]["u"], g.glass_area_m2, i))
        if g.has_visible_gaps:
            leaks.append(Leak(f"window_gap:{i}", f"{name}: gaps", "window_gap",
                              c["ach_window_gap_per_window"] * g.count, i))
    if room.top_floor_exposed_roof:
        elements.append(Element("roof", "Roof", "roof", mat["roof"][room.roof_type]["u"],
                                room.length_m * room.width_m))
    if door_area:
        elements.append(Element("door", "Door", "door", mat["door"][room.door.material]["u"], door_area))
    gap = c["ach_door_gap"][room.door.gap_under_door]
    if gap > 0:
        leaks.append(Leak("door_gap", "Gap under the door", "door_gap", gap))
    if room.open_vents > 0:
        leaks.append(Leak("vents", f"Open vents / holes ({room.open_vents})", "vents",
                          c["ach_per_open_vent"] * room.open_vents))

    L, W, H = room.length_m, room.width_m, room.height_m
    inner_area = 2 * (L + W) * H + 2 * L * W
    capacitance = c["masonry_volumetric_heat_capacity_j_per_m3k"] * c["effective_mass_depth_m"] * inner_area
    heater_w = c["heater_w"].get(room.heating, 0.0)
    return RoomModel(
        elements=tuple(elements),
        leaks=tuple(leaks),
        volume=room.volume_m3,
        capacitance=capacitance,
        ach_min=safety.ach_floor(room),
        occupants_w=room.occupants * c["occupant_sleeping_w"],
        heater_w=float(heater_w),
        heater_hours=float(room.heater_hours) if heater_w else 0.0,
    )


def ach_total(m: RoomModel, ach_mult: float = 1.0) -> float:
    return max(m.ach_min, sum(l.ach for l in m.leaks) * ach_mult)


def ua_total(m: RoomModel, u_mult: float = 1.0) -> float:
    return sum(e.ua for e in m.elements) * u_mult


def conductance(m: RoomModel, scen: Scenario = MID) -> float:
    """H in W/K = UA + 0.33 * ACH * V."""
    air = constants()["air_heat_capacity_w_per_m3k_per_ach"]
    return ua_total(m, scen.u) + air * ach_total(m, scen.ach) * m.volume


def scale_leaks(m: RoomModel, k: float) -> RoomModel:
    """Multiply every leak component by k (used by calibration)."""
    return replace(m, leaks=tuple(replace(l, ach=l.ach * k) for l in m.leaks))


def outdoor_at(night: Night, t_h: float) -> float:
    hourly = night.hourly
    if t_h <= 0:
        return hourly[0]
    i = int(t_h)
    if i >= len(hourly) - 1:
        return hourly[-1]
    a, b = hourly[i], hourly[i + 1]
    return a + (b - a) * (t_h - i)


def simulate(m: RoomModel, night: Night, scen: Scenario = MID, *, heater_w: Optional[float] = None,
             heater_hours: Optional[float] = None, t0_h: float = 0.0, t_in0: Optional[float] = None,
             t1_h: Optional[float] = None) -> list[float]:
    """Forward-Euler integration of C dT/dt = H (T_out - T) + Q. Returns T_in at each step, t0..t1."""
    c = constants()
    dt_nominal = c["sim_dt_min"] / 60.0
    t_end = duration_h() if t1_h is None else t1_h
    n = max(1, math.ceil((t_end - t0_h) / dt_nominal - 1e-9))
    dt_h = (t_end - t0_h) / n
    dt_s = dt_h * 3600.0
    H = conductance(m, scen)
    C = m.capacitance * scen.c
    hw = m.heater_w if heater_w is None else heater_w
    hh = m.heater_hours if heater_hours is None else heater_hours
    hs = clock_to_offset(c["heater_start_hour"])
    he = hs + hh
    T = night.t_in_start if t_in0 is None else t_in0
    out = [T]
    for k in range(n):
        ta = t0_h + k * dt_h
        tb = ta + dt_h
        overlap = max(0.0, min(tb, he) - max(ta, hs)) if hw else 0.0
        q = m.occupants_w + hw * overlap / dt_h
        T = T + dt_s / C * (H * (outdoor_at(night, ta) - T) + q)
        out.append(T)
    return out


def curve_times() -> list[str]:
    c = constants()
    step = c["sim_dt_min"]
    n = int(round(duration_h() * 60 / step))
    start = c["sim_start_hour"] * 60
    return [f"{((start + i * step) // 60) % 24:02d}:{(start + i * step) % 60:02d}" for i in range(n + 1)]


def overnight_min(curve: list[float]) -> float:
    """Minimum over the sleep window (22:00 to 07:00) of a full-night curve."""
    c = constants()
    step_h = c["sim_dt_min"] / 60.0
    first = int(round(clock_to_offset(c["sleep_window_start_hour"]) / step_h))
    return min(curve[first:])


def temp_at_report_hour(curve: list[float]) -> float:
    c = constants()
    step_h = c["sim_dt_min"] / 60.0
    return curve[int(round(clock_to_offset(c["report_hour"]) / step_h))]


def night_min(m: RoomModel, night: Night, scen: Scenario = MID, **kw) -> float:
    return overnight_min(simulate(m, night, scen, **kw))
