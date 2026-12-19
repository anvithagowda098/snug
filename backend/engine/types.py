"""Input types and validation. All lengths in metres, temperatures in C, money in INR."""
from __future__ import annotations

from dataclasses import asdict, dataclass, field
from typing import Any, Optional

WALL_TYPES = ("brick_230", "brick_115", "concrete_150", "aac_200")
ROOF_TYPES = ("rcc_150", "rcc_with_false_ceiling", "tin_sheet")
FRAMES = ("aluminium", "wood")
DOOR_MATERIALS = ("wood", "metal")
DOOR_GAPS = ("none", "small", "large")
HEATING = ("none", "electric_1kw", "electric_2kw", "combustion")


class InputError(ValueError):
    def __init__(self, errors: list[str]):
        super().__init__("; ".join(errors))
        self.errors = errors


class _V:
    """Collects validation errors instead of failing on the first one."""

    def __init__(self) -> None:
        self.errors: list[str] = []

    def num(self, d: dict, key: str, default: Any, lo: float, hi: float, integer: bool = False, where: str = "") -> Any:
        name = f"{where}{key}"
        v = d.get(key, default)
        if v is None and default is None:
            return None
        if isinstance(v, bool) or not isinstance(v, (int, float)):
            self.errors.append(f"{name} must be a number")
            return default
        if integer and int(v) != v:
            self.errors.append(f"{name} must be a whole number")
            return default
        if not (lo <= v <= hi):
            self.errors.append(f"{name} must be between {lo:g} and {hi:g}")
            return default
        return int(v) if integer else float(v)

    def choice(self, d: dict, key: str, default: str, options: tuple[str, ...], where: str = "") -> str:
        v = d.get(key, default)
        if v not in options:
            self.errors.append(f"{where}{key} must be one of: {', '.join(options)}")
            return default
        return v

    def flag(self, d: dict, key: str, default: bool, where: str = "") -> bool:
        v = d.get(key, default)
        if not isinstance(v, bool):
            self.errors.append(f"{where}{key} must be true or false")
            return default
        return v


@dataclass(frozen=True)
class WindowGroup:
    count: int = 1
    width_m: float = 1.2
    height_m: float = 1.2
    frame: str = "aluminium"
    has_visible_gaps: bool = True
    needed_at_night: bool = True

    @property
    def glass_area_m2(self) -> float:
        return self.count * self.width_m * self.height_m


@dataclass(frozen=True)
class Door:
    material: str = "wood"
    gap_under_door: str = "small"
    is_exterior: bool = False


@dataclass(frozen=True)
class RoomInput:
    city: str = ""
    length_m: float = 3.5
    width_m: float = 3.0
    height_m: float = 3.0
    exterior_walls: int = 1
    wall_type: str = "brick_230"
    top_floor_exposed_roof: bool = False
    roof_type: str = "rcc_150"
    window_groups: tuple[WindowGroup, ...] = field(default_factory=tuple)
    door: Door = field(default_factory=Door)
    open_vents: int = 0
    occupants: int = 2
    heating: str = "none"
    heater_hours: float = 0.0
    indoor_temp_at_sunset_c: Optional[float] = None
    budget_inr: int = 200
    tariff_inr_per_kwh: float = 7.0

    @property
    def volume_m3(self) -> float:
        return self.length_m * self.width_m * self.height_m

    def to_dict(self) -> dict:
        d = asdict(self)
        d["window_groups"] = [asdict(w) for w in self.window_groups]
        return d

    @staticmethod
    def from_dict(d: Any) -> "RoomInput":
        if not isinstance(d, dict):
            raise InputError(["body must be a JSON object describing the room"])
        v = _V()
        city = d.get("city", "")
        if not isinstance(city, str) or not city.strip() or len(city) > 80:
            v.errors.append("city must be a non-empty name (max 80 characters)")
            city = ""
        groups_raw = d.get("window_groups", [])
        groups: list[WindowGroup] = []
        if not isinstance(groups_raw, list) or len(groups_raw) > 4:
            v.errors.append("window_groups must be a list of at most 4 groups")
            groups_raw = []
        for i, g in enumerate(groups_raw):
            w = f"window_groups[{i}]."
            if not isinstance(g, dict):
                v.errors.append(f"window_groups[{i}] must be an object")
                continue
            groups.append(WindowGroup(
                count=v.num(g, "count", 1, 1, 10, integer=True, where=w),
                width_m=v.num(g, "width_m", 1.2, 0.2, 4, where=w),
                height_m=v.num(g, "height_m", 1.2, 0.2, 4, where=w),
                frame=v.choice(g, "frame", "aluminium", FRAMES, where=w),
                has_visible_gaps=v.flag(g, "has_visible_gaps", True, where=w),
                needed_at_night=v.flag(g, "needed_at_night", True, where=w),
            ))
        door_raw = d.get("door", {}) or {}
        if not isinstance(door_raw, dict):
            v.errors.append("door must be an object")
            door_raw = {}
        door = Door(
            material=v.choice(door_raw, "material", "wood", DOOR_MATERIALS, where="door."),
            gap_under_door=v.choice(door_raw, "gap_under_door", "small", DOOR_GAPS, where="door."),
            is_exterior=v.flag(door_raw, "is_exterior", False, where="door."),
        )
        room = RoomInput(
            city=city.strip(),
            length_m=v.num(d, "length_m", 3.5, 1.5, 15),
            width_m=v.num(d, "width_m", 3.0, 1.5, 15),
            height_m=v.num(d, "height_m", 3.0, 2.0, 6),
            exterior_walls=v.num(d, "exterior_walls", 1, 0, 4, integer=True),
            wall_type=v.choice(d, "wall_type", "brick_230", WALL_TYPES),
            top_floor_exposed_roof=v.flag(d, "top_floor_exposed_roof", False),
            roof_type=v.choice(d, "roof_type", "rcc_150", ROOF_TYPES),
            window_groups=tuple(groups),
            door=door,
            open_vents=v.num(d, "open_vents", 0, 0, 10, integer=True),
            occupants=v.num(d, "occupants", 2, 0, 10, integer=True),
            heating=v.choice(d, "heating", "none", HEATING),
            heater_hours=v.num(d, "heater_hours", 0.0, 0, 11),
            indoor_temp_at_sunset_c=v.num(d, "indoor_temp_at_sunset_c", None, -10, 40),
            budget_inr=v.num(d, "budget_inr", 200, 0, 10000, integer=True),
            tariff_inr_per_kwh=v.num(d, "tariff_inr_per_kwh", 7.0, 0, 50),
        )
        if not v.errors:
            window_area = sum(g.glass_area_m2 for g in room.window_groups)
            if window_area > 0 and room.exterior_walls == 0:
                v.errors.append("a room with windows needs at least one outside wall (exterior_walls >= 1)")
            elif window_area > _exterior_wall_area(room):
                v.errors.append("total window area is larger than the outside wall area; check the window sizes")
        if v.errors:
            raise InputError(v.errors)
        return room


def _exterior_wall_area(room: RoomInput) -> float:
    sides = [room.length_m, room.width_m, room.length_m, room.width_m]
    return sum(sides[: room.exterior_walls]) * room.height_m
