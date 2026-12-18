"""Registra le sessioni di studio in un file JSON.

Ogni sessione è un dizionario con le chiavi:
    materia: nome della materia
    inizio:  orario di inizio, in formato ISO (es. "2026-12-18T09:00:00")
    fine:    orario di fine in formato ISO, oppure None se la sessione è ancora aperta
"""

import json
from datetime import datetime
from pathlib import Path

FILE_PREDEFINITO = Path(__file__).parent / "sessioni.json"


def _carica(percorso):
    percorso = Path(percorso)
    if not percorso.exists():
        return []
    with percorso.open(encoding="utf-8") as f:
        return json.load(f)


def _salva(sessioni, percorso):
    with Path(percorso).open("w", encoding="utf-8") as f:
        json.dump(sessioni, f, ensure_ascii=False, indent=2)


def _sessione_aperta(sessioni):
    if sessioni and sessioni[-1]["fine"] is None:
        return sessioni[-1]
    return None


def start(materia, ora=None, percorso=FILE_PREDEFINITO):
    """Registra l'inizio di una sessione di studio e la restituisce.

    ora: datetime dell'inizio; se omesso si usa l'ora attuale.
    percorso: file JSON dove salvare le sessioni.
    """
    if not materia or not materia.strip():
        raise ValueError("La materia non può essere vuota.")

    sessioni = _carica(percorso)
    aperta = _sessione_aperta(sessioni)
    if aperta is not None:
        raise RuntimeError(
            f"C'è già una sessione aperta per '{aperta['materia']}': "
            "chiudila con stop() prima di iniziarne un'altra."
        )

    if ora is None:
        ora = datetime.now()
    sessione = {
        "materia": materia.strip(),
        "inizio": ora.isoformat(timespec="seconds"),
        "fine": None,
    }
    sessioni.append(sessione)
    _salva(sessioni, percorso)
    return sessione


def stop(ora=None, percorso=FILE_PREDEFINITO):
    """Chiude la sessione aperta e la restituisce.

    ora: datetime della fine; se omesso si usa l'ora attuale.
    percorso: file JSON dove sono salvate le sessioni.
    """
    sessioni = _carica(percorso)
    sessione = _sessione_aperta(sessioni)
    if sessione is None:
        raise RuntimeError("Nessuna sessione aperta da chiudere: usa prima start(materia).")

    if ora is None:
        ora = datetime.now()
    inizio = datetime.fromisoformat(sessione["inizio"])
    if ora.replace(microsecond=0) < inizio:
        raise ValueError(
            f"L'orario di fine ({ora.isoformat(timespec='seconds')}) è precedente "
            f"all'inizio della sessione ({sessione['inizio']})."
        )

    sessione["fine"] = ora.isoformat(timespec="seconds")
    _salva(sessioni, percorso)
    return sessione
