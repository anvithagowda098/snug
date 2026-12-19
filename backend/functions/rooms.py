"""POST /rooms  RoomInput + optional "email" -> room_id; saves the room and subscribes the email to alerts."""
import json
import os
import re
import uuid

from app import store
from app.http import api, body
from functions.common import room_and_night
from engine.types import InputError

EMAIL = re.compile(r"^[^@\s]{1,64}@[^@\s]{1,190}\.[A-Za-z]{2,}$")


@api
def handler(event):
    data = body(event)
    email = (data.get("email") or "").strip() or None
    if email and not EMAIL.match(email):
        raise InputError(["that email address doesn't look right"])
    data["demo"] = False
    room, loc, _ = room_and_night(data)
    room_id = uuid.uuid4().hex[:12]
    store.put_room(room_id, room.to_dict(), loc, email)
    subscription = None
    if email:
        import boto3
        boto3.client("sns").subscribe(
            TopicArn=os.environ["TOPIC_ARN"], Protocol="email", Endpoint=email,
            Attributes={"FilterPolicy": json.dumps({"room_id": [room_id]}), "FilterPolicyScope": "MessageAttributes"},
        )
        subscription = "pending_confirmation"
    return {"room_id": room_id, "subscription": subscription,
            "next_step": "Open the email from AWS Notifications and click Confirm subscription." if email else None}
