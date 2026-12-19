"""DynamoDB single-table access. Structured values are stored as JSON strings (no Decimal juggling)."""
from __future__ import annotations

import json
import os
from datetime import datetime, timezone
from typing import Iterator, Optional

_table = None


def table():
    global _table
    if _table is None:
        import boto3
        _table = boto3.resource("dynamodb").Table(os.environ["TABLE_NAME"])
    return _table


def put_room(room_id: str, room: dict, location: dict, email: Optional[str]) -> None:
    item = {
        "PK": f"ROOM#{room_id}", "SK": "PROFILE",
        "city": room.get("city", ""),
        "room_json": json.dumps(room, ensure_ascii=False),
        "location_json": json.dumps(location, ensure_ascii=False),
        "created_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
    }
    if email:
        item["email"] = email
    table().put_item(Item=item)


def list_rooms() -> Iterator[dict]:
    from boto3.dynamodb.conditions import Attr
    kwargs = {"FilterExpression": Attr("SK").eq("PROFILE")}
    while True:
        page = table().scan(**kwargs)
        for it in page.get("Items", []):
            yield {"room_id": it["PK"].split("#", 1)[1], "email": it.get("email"),
                   "room": json.loads(it["room_json"]), "location": json.loads(it["location_json"])}
        if "LastEvaluatedKey" not in page:
            return
        kwargs["ExclusiveStartKey"] = page["LastEvaluatedKey"]


def claim_alert(day: str, room_id: str, force: bool = False) -> bool:
    """Record today's alert; False if this room was already alerted today (unless forced)."""
    item = {"PK": f"ALERT#{day}", "SK": f"ROOM#{room_id}",
            "sent_at": datetime.now(timezone.utc).isoformat(timespec="seconds")}
    if force:
        table().put_item(Item=item)
        return True
    try:
        table().put_item(Item=item, ConditionExpression="attribute_not_exists(PK)")
        return True
    except table().meta.client.exceptions.ConditionalCheckFailedException:
        return False


def put_plan(room_id: str, summary: dict) -> None:
    ts = datetime.now(timezone.utc).isoformat(timespec="seconds")
    table().put_item(Item={"PK": f"ROOM#{room_id}", "SK": f"PLAN#{ts}",
                           "plan_json": json.dumps(summary, ensure_ascii=False)})
