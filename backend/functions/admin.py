"""POST /admin/run-alerts  (header x-api-key) -> run the cold-night check now, for demos.

Body (optional): {"room_id": "...", "force": true}  force skips the cold threshold and the once-a-day limit.
"""
import hmac
import os

from app import alerts
from app.http import Forbidden, api, body, header


@api
def handler(event):
    key = os.environ.get("ADMIN_API_KEY", "")
    if not key or not hmac.compare_digest(header(event, "x-api-key"), key):
        raise Forbidden()
    data = body(event)
    return alerts.run(only_room=data.get("room_id"), force=data.get("force") is True)
