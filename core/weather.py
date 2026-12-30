"""Live weather from Open-Meteo for the configured place. Free, no key, on by default.

Only the coordinates are sent. A failure is remembered for a while too, so an offline
install does not retry on every page load. Without weather the sky stays astronomical.
"""
from __future__ import annotations

import threading
import time
import urllib.parse
from datetime import datetime, timezone

from core.location import GeocoderError, clean_location, fetch_json

FORECAST = "https://api.open-meteo.com/v1/forecast"
FIELDS = "temperature_2m,precipitation,weather_code,cloud_cover,wind_speed_10m"
FRESH_SECONDS = 900
RETRY_SECONDS = 600
STALE_SECONDS = 3 * 3600

_lock = threading.Lock()
_state: dict = {"key": None, "good": None, "good_at": 0.0, "tried_at": None}


def enabled(cfg: dict) -> bool:
    """On unless the config says false. An old config without the key gets the default."""
    weather = cfg.get("weather")
    return not isinstance(weather, dict) or weather.get("enabled", True) is not False


def _number(value):
    return value if isinstance(value, (int, float)) and not isinstance(value, bool) else None


def parse(data) -> dict | None:
    current = data.get("current") if isinstance(data, dict) else None
    if not isinstance(current, dict) or _number(current.get("weather_code")) is None:
        return None
    return {
        "code": int(current["weather_code"]),
        "cloud_pct": _number(current.get("cloud_cover")),
        "temperature_c": _number(current.get("temperature_2m")),
        "wind_kmh": _number(current.get("wind_speed_10m")),
        "precipitation_mm": _number(current.get("precipitation")),
    }


def current(cfg: dict, fetch=fetch_json, clock=time.monotonic) -> dict:
    place = clean_location(cfg.get("location")) or {}
    city = place.get("name") or ""
    if not enabled(cfg):
        return {"ok": False, "enabled": False, "city": city, "reason": "disabled"}
    if not place:
        return {"ok": False, "enabled": True, "city": city, "reason": "no location"}
    key = (round(place["lat"], 2), round(place["lon"], 2))
    with _lock:
        if _state["key"] != key:
            _state.update(key=key, good=None, good_at=0.0, tried_at=None)
        now = clock()
        wait = FRESH_SECONDS if _state["good"] and _state["good_at"] == _state["tried_at"] else RETRY_SECONDS
        if _state["tried_at"] is None or now - _state["tried_at"] >= wait:
            _state["tried_at"] = now
            query = urllib.parse.urlencode({"latitude": key[0], "longitude": key[1], "current": FIELDS})
            try:
                reading = parse(fetch(FORECAST + "?" + query))
            except GeocoderError:
                reading = None
            if reading:
                reading["updated"] = datetime.now(timezone.utc).isoformat(timespec="seconds")
                _state.update(good=reading, good_at=now)
        if _state["good"] and now - _state["good_at"] < STALE_SECONDS:
            return {"ok": True, "enabled": True, "city": city, **_state["good"], "source": "open-meteo"}
    return {"ok": False, "enabled": True, "city": city, "reason": "unavailable"}
