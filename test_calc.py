import pytest

from calc import divisione, moltiplicazione, somma, sottrazione


def test_somma():
    assert somma(2, 3) == 5
    assert somma(-1, 1) == 0
    assert somma(0.1, 0.2) == pytest.approx(0.3)


def test_sottrazione():
    assert sottrazione(5, 3) == 2
    assert sottrazione(3, 5) == -2
    assert sottrazione(0, 0) == 0


def test_moltiplicazione():
    assert moltiplicazione(4, 3) == 12
    assert moltiplicazione(-2, 3) == -6
    assert moltiplicazione(7, 0) == 0


def test_divisione():
    assert divisione(10, 2) == 5
    assert divisione(7, 2) == 3.5
    assert divisione(-9, 3) == -3


def test_divisione_per_zero():
    with pytest.raises(ZeroDivisionError, match="Impossibile dividere per zero"):
        divisione(5, 0)
