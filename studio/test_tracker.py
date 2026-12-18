import json
from datetime import datetime

import pytest

import tracker
from tracker import start, stop


@pytest.fixture
def file_json(tmp_path):
    """Un file JSON in una cartella temporanea, diversa per ogni test."""
    return tmp_path / "sessioni.json"


def leggi(percorso):
    with open(percorso, encoding="utf-8") as f:
        return json.load(f)


def test_start_registra_sessione_aperta(file_json):
    sessione = start("Matematica", ora=datetime(2026, 12, 18, 9, 0), percorso=file_json)

    assert sessione == {"materia": "Matematica", "inizio": "2026-12-18T09:00:00", "fine": None}
    assert leggi(file_json) == [sessione]


def test_stop_chiude_la_sessione(file_json):
    start("Storia", ora=datetime(2026, 12, 18, 9, 0), percorso=file_json)
    sessione = stop(ora=datetime(2026, 12, 18, 10, 30), percorso=file_json)

    assert sessione["fine"] == "2026-12-18T10:30:00"
    assert leggi(file_json) == [
        {"materia": "Storia", "inizio": "2026-12-18T09:00:00", "fine": "2026-12-18T10:30:00"}
    ]


def test_piu_sessioni_si_accumulano(file_json):
    start("Fisica", ora=datetime(2026, 12, 18, 9, 0), percorso=file_json)
    stop(ora=datetime(2026, 12, 18, 10, 0), percorso=file_json)
    start("Chimica", ora=datetime(2026, 12, 18, 11, 0), percorso=file_json)
    stop(ora=datetime(2026, 12, 18, 12, 0), percorso=file_json)

    sessioni = leggi(file_json)
    assert [s["materia"] for s in sessioni] == ["Fisica", "Chimica"]
    assert all(s["fine"] is not None for s in sessioni)


def test_start_con_sessione_gia_aperta_da_errore(file_json):
    start("Inglese", ora=datetime(2026, 12, 18, 9, 0), percorso=file_json)

    with pytest.raises(RuntimeError, match="già una sessione aperta per 'Inglese'"):
        start("Latino", ora=datetime(2026, 12, 18, 9, 30), percorso=file_json)

    assert len(leggi(file_json)) == 1


def test_stop_senza_sessione_aperta_da_errore(file_json):
    with pytest.raises(RuntimeError, match="Nessuna sessione aperta"):
        stop(ora=datetime(2026, 12, 18, 10, 0), percorso=file_json)


def test_stop_dopo_stop_da_errore(file_json):
    start("Arte", ora=datetime(2026, 12, 18, 9, 0), percorso=file_json)
    stop(ora=datetime(2026, 12, 18, 10, 0), percorso=file_json)

    with pytest.raises(RuntimeError, match="Nessuna sessione aperta"):
        stop(ora=datetime(2026, 12, 18, 11, 0), percorso=file_json)


def test_stop_prima_dell_inizio_da_errore(file_json):
    start("Biologia", ora=datetime(2026, 12, 18, 10, 0), percorso=file_json)

    with pytest.raises(ValueError, match="precedente all'inizio"):
        stop(ora=datetime(2026, 12, 18, 9, 0), percorso=file_json)

    assert leggi(file_json)[0]["fine"] is None


@pytest.mark.parametrize("materia", ["", "   "])
def test_materia_vuota_da_errore(file_json, materia):
    with pytest.raises(ValueError, match="materia non può essere vuota"):
        start(materia, ora=datetime(2026, 12, 18, 9, 0), percorso=file_json)

    assert not file_json.exists()


def test_i_test_non_toccano_il_file_vero(file_json):
    esisteva_prima = tracker.FILE_PREDEFINITO.exists()

    start("Musica", ora=datetime(2026, 12, 18, 9, 0), percorso=file_json)
    stop(ora=datetime(2026, 12, 18, 10, 0), percorso=file_json)

    assert tracker.FILE_PREDEFINITO.exists() == esisteva_prima
