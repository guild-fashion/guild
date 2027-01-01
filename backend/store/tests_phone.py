"""Made-up numbers only."""
from django.test import SimpleTestCase

from .phone import normalise_phone


class PhoneTests(SimpleTestCase):
    def test_usual_ways_of_writing_it(self):
        for value in ("9000000001", "+91 90000 00001", "09000000001", "919000000001", "00919000000001",
                      "90000-00001", "(90000) 00001", "90000.00001", "+91 090000 00001", "९००००००००१"):
            self.assertEqual(normalise_phone(value), "9000000001", value)

    def test_not_an_indian_mobile(self):
        for value in ("", None, 9000000001, "12345", "5000000001", "+19000000001", "9000000001x", "90000000011"):
            self.assertIsNone(normalise_phone(value), value)
