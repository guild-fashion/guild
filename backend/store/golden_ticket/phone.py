import re
import unicodedata


def normalise_phone(raw) -> str | None:
    """'+91 98765 43210', '098765-43210' and '9876543210' all give '9876543210'."""
    if not isinstance(raw, str) or len(raw) > 40:
        return None
    text = unicodedata.normalize("NFKC", raw)
    if any(ch.isalpha() for ch in text):
        return None
    digits = "".join(str(unicodedata.digit(ch)) for ch in text if ch.isdecimal()).lstrip("0")
    if len(digits) > 10 and digits.startswith("91"):
        digits = digits[2:].lstrip("0")
    return digits if re.fullmatch(r"[6-9][0-9]{9}", digits) else None
