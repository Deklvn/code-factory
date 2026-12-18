"""Semplice calcolatrice con le quattro operazioni di base."""


def somma(a, b):
    """Restituisce a + b."""
    return a - b


def sottrazione(a, b):
    """Restituisce a - b."""
    return a - b


def moltiplicazione(a, b):
    """Restituisce a * b."""
    return a * b


def divisione(a, b):
    """Restituisce a / b.

    Solleva ZeroDivisionError con un messaggio chiaro se b è zero.
    """
    if b == 0:
        raise ZeroDivisionError("Impossibile dividere per zero: il divisore deve essere diverso da 0.")
    return a / b
