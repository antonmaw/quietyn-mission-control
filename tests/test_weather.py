"""Live weather is on by default, asks rarely, and never blocks the dashboard."""
from __future__ import annotations

import pytest

from core import weather
from core.location import GeocoderError

CFG = {"location": {"name": "Oslo", "lat": 59.913, "lon": 10.752}, "weather": {"enabled": True}}
ANSWER = {"current": {"weather_code": 61, "cloud_cover": 80, "temperature_2m": 4.5, "wind_speed_10m": 12, "precipitation": 0.4}}


@pytest.fixture(autouse=True)
def _clean(monkeypatch):
    monkeypatch.setattr(weather, "_state", {"key": None, "good": None, "good_at": 0.0, "tried_at": None})


def test_on_unless_the_config_says_false():
    assert weather.enabled({}) and weather.enabled({"weather": {}}) and weather.enabled(CFG)
    assert not weather.enabled({"weather": {"enabled": False}})


def test_disabled_never_uses_the_network():
    def fail(url):
        raise AssertionError(url)
    assert weather.current({**CFG, "weather": {"enabled": False}}, fetch=fail)["reason"] == "disabled"


def test_reading_is_cached_and_sends_only_coordinates():
    urls, now = [], [0.0]

    def fetch(url):
        urls.append(url)
        return ANSWER
    first = weather.current(CFG, fetch, lambda: now[0])
    assert first["ok"] and (first["code"], first["cloud_pct"], first["city"]) == (61, 80, "Oslo")
    now[0] = weather.FRESH_SECONDS - 1
    weather.current(CFG, fetch, lambda: now[0])
    assert len(urls) == 1 and "latitude=59.91&longitude=10.75" in urls[0] and "Oslo" not in urls[0]
    now[0] += 2
    weather.current(CFG, fetch, lambda: now[0])
    assert len(urls) == 2


def test_failure_keeps_the_last_reading_then_drops_it():
    now = [0.0]

    def broken(url):
        raise GeocoderError("limit")
    weather.current(CFG, lambda url: ANSWER, lambda: now[0])
    now[0] = weather.FRESH_SECONDS + 1
    assert weather.current(CFG, broken, lambda: now[0])["ok"]
    now[0] = weather.STALE_SECONDS + 1
    assert weather.current(CFG, broken, lambda: now[0]) == {"ok": False, "enabled": True, "city": "Oslo", "reason": "unavailable"}


def test_unusable_answers_are_ignored():
    for answer in (None, {}, {"current": {}}, {"current": {"weather_code": "rain"}}, {"error": True}):
        assert weather.parse(answer) is None
