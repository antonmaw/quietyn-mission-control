import json

import pytest

from connectors.csv_feed.connector import leer_csv
from connectors.github.connector import leer_github
from connectors.json_feed.connector import leer_contactos, leer_rutinas
from core.data import assemble, load_demo
from core.reports import cargar, registrar


def test_rutinas_desde_json(tmp_path):
    ruta = tmp_path / "rutinas.json"
    ruta.write_text(json.dumps({"rutinas": [{"n": "Cierre", "t": "18:00"}]}), encoding="utf-8")
    out = leer_rutinas(str(ruta), respaldo=[{"n": "Demo", "t": "09:00"}])
    assert out[0]["n"] == "Cierre"


def test_rutinas_cae_al_respaldo_si_falta_el_fichero(tmp_path):
    out = leer_rutinas(str(tmp_path / "no.json"), respaldo=[{"n": "Demo", "t": "09:00"}])
    assert out[0]["n"] == "Demo"


def test_contactos_genericos(tmp_path):
    ruta = tmp_path / "crm.json"
    ruta.write_text(json.dumps({"clients": [{"name": "North Mill", "status": "active"}]}), encoding="utf-8")
    out = leer_contactos(str(ruta), respaldo={"clients": []})
    assert out["clients"][0]["name"] == "North Mill"


def test_github_sin_token_usa_respaldo():
    respaldo = {"repos": [{"nombre": "panel-demo", "privado": False}]}
    out = leer_github("", token="", respaldo=respaldo)
    assert out["repos"][0]["nombre"] == "panel-demo"
    assert out["fuente"] == "respaldo"


def test_csv(tmp_path):
    ruta = tmp_path / "rutinas.csv"
    ruta.write_text("n,t,d\nCierre,18:00,comun\n", encoding="utf-8")
    filas = leer_csv(str(ruta))
    assert filas[0]["n"] == "Cierre"


DAMAGED = [b"{not json", b"\xff\xfe\x00", b""]


@pytest.mark.parametrize("content", DAMAGED)
def test_a_damaged_connector_file_falls_back_and_is_named(tmp_path, caplog, content):
    path = tmp_path / "broken.json"
    path.write_bytes(content)
    assert leer_rutinas(str(path), respaldo=["demo"]) == ["demo"]
    assert "broken.json" in caplog.text


def test_a_damaged_csv_falls_back_and_is_named(tmp_path, caplog):
    path = tmp_path / "broken.csv"
    path.write_bytes(b"name,time\n\xff\xfe,1\n")
    assert leer_csv(str(path)) is None
    assert "broken.csv" in caplog.text


@pytest.mark.parametrize("content", DAMAGED)
def test_a_damaged_data_file_does_not_take_the_dashboard_down(tmp_path, caplog, content):
    for name in ("todo.json", "crm.json", "reports.json"):
        (tmp_path / name).write_bytes(content)
    package = load_demo(tmp_path)
    assert package["todo"] == [] and package["crm"] == {}
    assert assemble(package, data_dir=tmp_path)["sections"]["todo"]["data"] == []
    assert all(name in caplog.text for name in ("todo.json", "crm.json", "reports.json"))


def test_a_damaged_reports_file_is_kept_when_a_new_report_arrives(tmp_path):
    (tmp_path / "reports.json").write_bytes(b"{half a fi")
    registrar(tmp_path, "idea", {"agent": "Ideas", "title": "Shift panel"})
    assert (tmp_path / "reports.json.damaged").read_bytes() == b"{half a fi"
    assert len(cargar(tmp_path)["ideas"]) == 1
