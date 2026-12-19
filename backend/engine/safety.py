"""Non-negotiable safety rule for rooms heated by burning fuel (angithi, coal, kerosene, gas)."""
from __future__ import annotations

from .data import combustion_allowed, constants
from .types import RoomInput

CO_BANNER = ("Never sleep in a closed room with an angithi, coal or gas heater. It can cause carbon "
             "monoxide poisoning. Keep a window slightly open.")


def is_combustion(room: RoomInput) -> bool:
    return room.heating == "combustion"


def ach_floor(room: RoomInput) -> float:
    c = constants()
    return max(c["ach_floor"], c["ach_combustion_min"]) if is_combustion(room) else c["ach_floor"]


def fix_allowed(room: RoomInput, fix_id: str) -> bool:
    return fix_id in combustion_allowed() if is_combustion(room) else True


def warnings(room: RoomInput) -> list[dict]:
    if is_combustion(room):
        return [{"level": "danger", "code": "combustion_co", "message": CO_BANNER}]
    return []
