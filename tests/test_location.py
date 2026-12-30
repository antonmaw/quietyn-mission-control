"""Geocoding falls back step by step and never keeps more than it needs. No test uses the network."""
from __future__ import annotations

import pytest

from core import location
from core.location import GeocoderError, clean_location, clean_timezone, geocode

CITY = {"name": "Lisbon", "latitude": 38.71667, "longitude": -9.13333, "timezone": "Europe/Lisbon",
        "country": "Portugal", "country_code": "PT", "admin1": "Lisbon District"}
ADDRESS = {"lat": "38.7075123", "lon": "-9.1364456", "display_name": "1, Harbour Street, Lisbon, Portugal",
           "address": {"city": "Lisbon", "country": "Portugal"}}


@pytest.fixture(autouse=True)
def _clean(monkeypatch):
    monkeypatch.setattr(location, "_cache", {})
    monkeypatch.setattr(location, "_last_nominatim", 0.0)


class Net:
    def __init__(self, cities=None, addresses=None):
        self.cities, self.addresses, self.calls = cities, addresses, []

    def __call__(self, url):
        kind = "city" if url.startswith(location.OPEN_METEO) else "address"
        self.calls.append(kind)
        answer = self.cities if kind == "city" else self.addresses
        if answer is None:
            raise GeocoderError("no network")
        return {"results": answer} if kind == "city" else answer


def ask(query, net):
    return geocode(query, fetch=net, sleep=lambda _: None)


def test_city_uses_open_meteo_only():
    net = Net([CITY], [ADDRESS])
    result = ask("Lisbon", net)
    assert result["ok"] and not result["only_city"]
    assert result["places"][0] == {"name": "Lisbon", "label": "Lisbon, Lisbon District, Portugal", "lat": 38.72,
                                   "lon": -9.13, "timezone": "Europe/Lisbon", "source": "open-meteo"}
    assert net.calls == ["city"]


def test_address_uses_nominatim_and_keeps_only_the_city_name():
    result = ask("Harbour Street 1, Lisbon", Net([CITY], [ADDRESS]))
    place = result["places"][0]
    assert place["source"] == "nominatim"
    assert (place["name"], place["lat"], place["lon"]) == ("Lisbon", 38.71, -9.14)
    assert place["timezone"] == "Europe/Lisbon"


def test_unknown_address_falls_back_to_its_city():
    result = ask("Nowhere Street 999, Lisbon", Net([CITY], []))
    assert result["ok"] and result["only_city"]
    assert result["places"][0]["source"] == "open-meteo"


def test_address_falls_back_to_the_city_when_nominatim_is_down():
    result = ask("Harbour Street 1, Lisbon", Net([CITY], None))
    assert result["ok"] and result["only_city"]


def test_unknown_city_tries_the_address_service():
    net = Net([], [ADDRESS])
    assert ask("Little Harbour", net)["places"][0]["source"] == "nominatim"
    assert net.calls[:2] == ["city", "address"]


def test_not_found_and_offline_are_different():
    assert ask("Zzzz", Net([], []))["error"] == "not_found"
    assert ask("Lisbon", Net())["error"] == "offline"
    assert ask(" ", Net([CITY], []))["error"] == "empty"


def test_answers_are_cached_but_a_dead_network_is_not():
    assert not ask("Lisbon", Net())["ok"]
    net = Net([CITY], [])
    assert ask("Lisbon", net)["ok"] and ask("  lisbon ", net)["ok"]
    assert net.calls == ["city"]


def test_address_service_gets_one_request_per_second():
    waits = []
    for query in ("Harbour Street 1", "Harbour Street 2"):
        geocode(query, fetch=Net([], []), sleep=waits.append)
    assert waits and 0.9 < waits[-1] <= 1.05
    assert "QuietynMissionControl" in location.USER_AGENT


def test_broken_answers_do_not_raise():
    for answer in ([None, 3, {}], [{"name": "X", "latitude": "north", "longitude": 1}], "text"):
        assert ask("Broken " + str(answer), Net(answer, [None, {"lat": 999, "lon": 0}]))["ok"] is False


def test_clean_location_keeps_only_name_and_coordinates():
    assert clean_location({"name": " Oslo ", "lat": "59,91", "lon": 10.75, "address": "Street 1"}) == {
        "name": "Oslo", "lat": 59.91, "lon": 10.75}
    for bad in (None, {}, {"lat": 91, "lon": 0}, {"lat": 0, "lon": "nan"}, {"lat": True, "lon": 0}):
        assert clean_location(bad) is None
    assert clean_timezone("America/Argentina/Ushuaia") == "America/Argentina/Ushuaia"
    assert clean_timezone("<script>") == ""
