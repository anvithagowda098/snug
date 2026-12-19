"""Scheduled daily at 16:00 Asia/Kolkata by EventBridge Scheduler."""
import json
import logging

from app import alerts

log = logging.getLogger()
log.setLevel(logging.INFO)


def handler(event, context=None):
    report = alerts.run()
    log.info(json.dumps(report))
    return report
