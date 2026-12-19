"""Shared request handling for /plan and /calibrate."""
from app import weather
from engine.data import demo_night
from engine.model import Night
from engine.types import RoomInput


def room_and_night(data: dict):
    """Returns (room, location, tonight). 'demo': true uses the EXAMPLE cold-night profile."""
    room = RoomInput.from_dict(data)
    if data.get("demo") is True:
        d = demo_night()
        night = Night.build(d["hourly_from_18"], d["day_max_c"], d["day_min_c"], room.indoor_temp_at_sunset_c,
                            label=d["label"], is_example=True)
        return room, {"name": room.city, "region": "", "example": True}, night
    loc, night = weather.tonight(room.city, room.indoor_temp_at_sunset_c)
    return room, loc, night
