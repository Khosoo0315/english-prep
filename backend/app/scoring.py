"""Wall Street English (W.S.E) level <-> TOEIC score conversion.

The table is taken verbatim from the official exam-instructions sheet
(W.S.E levels 3..20 map to TOEIC 120..990). Kept as-is, not interpolated.
"""

WSE_TO_TOEIC: dict[int, int] = {
    3: 120, 4: 160, 5: 200, 6: 250, 7: 300, 8: 350, 9: 400, 10: 450,
    11: 500, 12: 550, 13: 600, 14: 650, 15: 700, 16: 750, 17: 800,
    18: 860, 19: 930, 20: 990,
}

MIN_LEVEL = 3
MAX_LEVEL = 20


def clamp_level(level: float) -> int:
    return max(MIN_LEVEL, min(MAX_LEVEL, int(round(level))))


def wse_to_toeic(level: float) -> int:
    return WSE_TO_TOEIC[clamp_level(level)]


def cefr_for_toeic(toeic: int) -> str:
    """Rough TOEIC -> CEFR band, for display context only."""
    if toeic >= 945:
        return "C1"
    if toeic >= 785:
        return "B2"
    if toeic >= 550:
        return "B1"
    if toeic >= 225:
        return "A2"
    return "A1"
