"""Turns the fix catalogue into concrete options for one room, and applies options to a RoomModel."""
from __future__ import annotations

import math
from dataclasses import dataclass, replace
from typing import Iterable, Optional

from . import safety
from .data import constants, fix_catalogue
from .model import RoomModel
from .types import RoomInput


@dataclass(frozen=True)
class FixOption:
    key: str                                  # unique, e.g. "seal_window_gaps@0"
    fix_id: str
    group: Optional[int]                      # window group index, if any
    slot: str                                 # options sharing a slot are mutually exclusive
    cost_inr: int
    leak_remove: tuple[tuple[str, float], ...]  # (leak id, fraction removed)
    r_add: tuple[tuple[str, float], ...]        # (element id, R added in m2K/W)


def _applies(rule: str, room: RoomInput, gi: Optional[int]) -> bool:
    g = room.window_groups[gi] if gi is not None else None
    return {
        "window_has_gaps": bool(g and g.has_visible_gaps),
        "any_window": g is not None,
        "window_not_needed_at_night": bool(g and not g.needed_at_night),
        "door_gap": room.door.gap_under_door != "none",
        "open_vents": room.open_vents > 0,
        "exposed_roof": room.top_floor_exposed_roof,
    }[rule]


def _cost(fix: dict, room: RoomInput, gi: Optional[int]) -> int:
    per, inr = fix["cost"]["per"], fix["cost"]["inr"]
    g = room.window_groups[gi] if gi is not None else None
    raw = {
        "fixed": inr,
        "window": inr * (g.count if g else 0),
        "m2_glass": inr * (g.glass_area_m2 if g else 0),
        "m2_roof": inr * room.length_m * room.width_m,
        "vent": inr * room.open_vents,
    }[per]
    step = constants()["cost_round_inr"]
    return int(math.ceil(raw / step - 1e-9) * step) if raw > 0 else 0


def _target(name: str, gi: Optional[int]) -> str:
    return f"{name}:{gi}" if name in ("window", "window_gap") else name


def candidates(room: RoomInput) -> list[FixOption]:
    out: list[FixOption] = []
    for fix in fix_catalogue():
        if not safety.fix_allowed(room, fix["id"]):
            continue
        groups: Iterable[Optional[int]] = range(len(room.window_groups)) if fix["scope"] == "window_group" else [None]
        for gi in groups:
            if not _applies(fix["applies"], room, gi):
                continue
            suffix = f"@{gi}" if gi is not None else ""
            excl = fix["exclusive"]
            slot = f"{excl}{':' + str(gi) if gi is not None else ''}" if excl else f"{fix['id']}{suffix}"
            eff = fix["effect"]
            out.append(FixOption(
                key=f"{fix['id']}{suffix}",
                fix_id=fix["id"],
                group=gi,
                slot=slot,
                cost_inr=_cost(fix, room, gi),
                leak_remove=tuple((_target(k, gi), v) for k, v in eff.get("leak", {}).items()),
                r_add=tuple((_target(k, gi), v) for k, v in eff.get("r_add", {}).items()),
            ))
    return out


def slots(options: list[FixOption]) -> dict[str, list[FixOption]]:
    out: dict[str, list[FixOption]] = {}
    for o in options:
        out.setdefault(o.slot, []).append(o)
    return out


def apply(m: RoomModel, options: Iterable[FixOption]) -> RoomModel:
    remain: dict[str, float] = {}
    radd: dict[str, float] = {}
    for o in options:
        for lid, f in o.leak_remove:
            remain[lid] = remain.get(lid, 1.0) * (1.0 - f)
        for eid, r in o.r_add:
            radd[eid] = radd.get(eid, 0.0) + r
    if not remain and not radd:
        return m
    elements = tuple(replace(e, u=1.0 / (1.0 / e.u + radd[e.id])) if e.id in radd else e for e in m.elements)
    leaks = tuple(replace(l, ach=l.ach * remain[l.id]) if l.id in remain else l for l in m.leaks)
    return replace(m, elements=elements, leaks=leaks)


def catalogue_entry(fix_id: str) -> dict:
    return next(f for f in fix_catalogue() if f["id"] == fix_id)
