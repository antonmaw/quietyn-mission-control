"""Turn a city or an address into coordinates and a time zone. Free services, no key.

City names go to Open-Meteo. Addresses go to Nominatim (OpenStreetMap), following its usage
policy: an identifying User-Agent, one request per second, cached answers, no autocomplete.
If the address is not found, the city part is tried on its own.
"""
from __future__ import annotations

import json
import math
import re
import threading
import time
import unicodedata
import urllib.parse
import urllib.request

OPEN_METEO = "https://geocoding-api.open-meteo.com/v1/search"
NOMINATIM = "https://nominatim.openstreetmap.org/search"
USER_AGENT = "QuietynMissionControl/0.1 (+https://quietyn.com; self-hosted first-run setup)"
TIMEOUT = 6
MAX_QUERY = 200
MAX_CACHE = 64
MAX_BYTES = 1_000_000
# About one kilometre. Enough for the sun and the weather, and it does not record a front door.
DECIMALS = 2
DEFAULT = {"name": "Example Harbor", "lat": 40.4168, "lon": -3.7038}
DEFAULT_TIMEZONE = "Europe/Madrid"
ZONE = re.compile(r"[A-Za-z][A-Za-z0-9_+-]*(/[A-Za-z0-9_+-]+){0,2}")
STREET = re.compile(
    r"\b(street|st|road|rd|avenue|ave|lane|ln|drive|square|boulevard|blvd|calle|avenida|avda|plaza|paseo|"
    r"carretera|rue|via|viale|piazza|rua|platz)\b|stra(ss|ß)e\b", re.I)

_lock = threading.Lock()
_cache: dict[str, dict] = {}
_last_nominatim = 0.0


class GeocoderError(Exception):
    """The service could not be reached or gave an unusable answer."""


def fetch_json(url: str):
    request = urllib.request.Request(url, headers={"User-Agent": USER_AGENT, "Accept": "application/json"})
    try:
        with urllib.request.urlopen(request, timeout=TIMEOUT) as response:
            return json.loads(response.read(MAX_BYTES).decode("utf-8"))
    except (OSError, ValueError) as exc:
        raise GeocoderError(str(exc)) from exc


def clean_timezone(value) -> str:
    text = str(value or "").strip()
    return text if len(text) <= 64 and ZONE.fullmatch(text) else ""


def _number(value, limit: float):
    if isinstance(value, bool) or value in (None, ""):
        return None
    try:
        number = float(str(value).strip().replace(",", "."))
    except ValueError:
        return None
    return number if math.isfinite(number) and abs(number) <= limit else None


def clean_location(value) -> dict | None:
    """Keep only a name and valid coordinates. Anything else the caller sent is dropped."""
    if not isinstance(value, dict):
        return None
    lat, lon = _number(value.get("lat"), 90), _number(value.get("lon"), 180)
    if lat is None or lon is None:
        return None
    name = " ".join(str(value.get("name") or "").split())[:80]
    return {"name": name or f"{lat:.2f}, {lon:.2f}", "lat": lat, "lon": lon}


def is_default(location) -> bool:
    place = clean_location(location)
    return place is None or place == DEFAULT


def looks_like_address(query: str) -> bool:
    return bool(re.search(r"\d", query) or STREET.search(query))


def _fold(text) -> str:
    plain = unicodedata.normalize("NFKD", str(text or "")).encode("ascii", "ignore").decode("ascii")
    return plain.lower().strip()


def city_parts(query: str) -> list[str]:
    """Pieces of an address that may be the city, most likely first."""
    parts = [re.sub(r"\b[A-Z]{0,2}-?\d[\w-]*\b", " ", part) for part in query.split(",")]
    parts = [" ".join(part.split()) for part in parts]
    named = [part for part in parts if part and not STREET.search(part)]
    if len(named) > 1:
        named = named[-2::-1] + [named[-1]]
    return [part for part in named if len(part) > 1][:3]


def _place(name, label, lat, lon, zone, source) -> dict | None:
    location = clean_location({"name": name, "lat": lat, "lon": lon})
    if location is None:
        return None
    return {
        "name": location["name"],
        "label": " ".join(str(label or name).split())[:240],
        "lat": round(location["lat"], DECIMALS),
        "lon": round(location["lon"], DECIMALS),
        "timezone": clean_timezone(zone),
        "source": source,
    }


def _cities(name: str, context: str, fetch) -> list[dict]:
    url = OPEN_METEO + "?" + urllib.parse.urlencode({"name": name, "count": 10, "language": "en", "format": "json"})
    data = fetch(url)
    rows = data.get("results") if isinstance(data, dict) else None
    hints = {_fold(part) for part in context.split(",")} - {_fold(name), ""}
    found = []
    for row in rows if isinstance(rows, list) else []:
        if not isinstance(row, dict):
            continue
        regions = [row.get("admin2"), row.get("admin1"), row.get("country")]
        known = {_fold(x) for x in [*regions, row.get("country_code")] if x}
        label = ", ".join(dict.fromkeys(str(x) for x in [row.get("name"), *regions] if x))
        place = _place(row.get("name"), label, row.get("latitude"), row.get("longitude"), row.get("timezone"), "open-meteo")
        if place:
            found.append((len(hints & known), place))
    found.sort(key=lambda item: -item[0])
    return [place for _, place in found][:5]


def _city_search(query: str, fetch) -> list[dict]:
    first = query.split(",")[0].strip()
    return _cities(first, query, fetch) if first else []


def _nominatim(query: str, fetch, sleep) -> list:
    global _last_nominatim
    wait = 1.05 - (time.monotonic() - _last_nominatim)
    if wait > 0:
        sleep(wait)
    try:
        return fetch(NOMINATIM + "?" + urllib.parse.urlencode(
            {"q": query, "format": "jsonv2", "limit": 3, "addressdetails": 1, "accept-language": "en"}))
    finally:
        _last_nominatim = time.monotonic()


def _addresses(query: str, fetch, sleep) -> list[dict]:
    rows = _nominatim(query, fetch, sleep)
    found = []
    for row in rows if isinstance(rows, list) else []:
        if not isinstance(row, dict):
            continue
        address = row.get("address") if isinstance(row.get("address"), dict) else {}
        city = next((address[k] for k in ("city", "town", "village", "municipality", "county", "state") if address.get(k)), "")
        # The stored name is the city: the street stays out of the config.
        name = city or str(row.get("name") or "")
        place = _place(name, row.get("display_name"), row.get("lat"), row.get("lon"), "", "nominatim")
        if place:
            place["timezone"] = _zone_near(place, city, address.get("country") or "", fetch)
            found.append(place)
    return found


def _zone_near(place: dict, city: str, country: str, fetch) -> str:
    """Nominatim has no time zone: take it from the closest city with that name."""
    if not city:
        return ""
    try:
        cities = _cities(city, country, fetch)
    except GeocoderError:
        return ""
    near = [c for c in cities if abs(c["lat"] - place["lat"]) < 1.5 and abs(c["lon"] - place["lon"]) < 2]
    return near[0]["timezone"] if near else ""


def _search(query: str, fetch, sleep) -> dict:
    offline = 0
    steps = []
    if looks_like_address(query):
        steps.append((lambda: _addresses(query, fetch, sleep), False))
        steps += [(lambda part=part: _cities(part, query, fetch), True) for part in city_parts(query)]
    else:
        steps.append((lambda: _city_search(query, fetch), False))
        steps.append((lambda: _addresses(query, fetch, sleep), False))
    for step, only_city in steps:
        try:
            places = step()
        except GeocoderError:
            offline += 1
            continue
        if places:
            return {"ok": True, "places": places, "only_city": only_city, "error": ""}
    return {"ok": False, "places": [], "only_city": False, "error": "offline" if offline == len(steps) else "not_found"}


def geocode(query, fetch=fetch_json, sleep=time.sleep) -> dict:
    """Return {"ok", "places", "only_city", "error"}. It never raises for a bad query or a dead network."""
    text = " ".join(str(query or "").split())[:MAX_QUERY]
    if len(text) < 2:
        return {"ok": False, "places": [], "only_city": False, "error": "empty"}
    key = text.casefold()
    with _lock:
        if key in _cache:
            return _cache[key]
        result = _search(text, fetch, sleep)
        if result["error"] != "offline":
            if len(_cache) >= MAX_CACHE:
                _cache.pop(next(iter(_cache)))
            _cache[key] = result
        return result
