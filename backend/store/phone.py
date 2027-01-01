import re
import unicodedata

INDIAN_MOBILE = re.compile(r"0*(?:91)?0*([6-9][0-9]{9})")


def normalise_phone(value) -> str | None:
    """Any usual way of writing an Indian mobile number, as its ten digits. None if it is not one."""
    if not isinstance(value, str):
        return None
    plain = "".join(str(unicodedata.digit(c, c)) for c in value if c.isalnum())
    match = INDIAN_MOBILE.fullmatch(plain)
    return match[1] if match else None
