"""Contact messages: anyone can send one, only an admin or developer can do anything else with them."""
import json

from django.core.cache import cache
from django.test import TestCase
from rest_framework import permissions
from rest_framework.test import APIClient

from store.models import ContactQuery, User
from store.views import ContactQueryViewSet

URL = "/api/queries/"
FORM = {"name": "Test Person", "email": "ask@example.com", "phone": "9000000001", "query": "Do you ship?"}


class ContactAccessTests(TestCase):
    def setUp(self):
        cache.clear()
        self.message = ContactQuery.objects.create(**FORM, reply="Private note")
        self.one = f"{URL}{self.message.pk}/"
        self.visitor = APIClient()
        self.customer, self.admin, self.developer = (self.signed_in(role) for role in ("customer", "admin", "developer"))

    def signed_in(self, role):
        client = APIClient()
        client.force_authenticate(User.objects.create_user(role, f"{role}@example.com", "x", role=role))
        return client

    def outsiders(self):
        return ("visitor", self.visitor, 401), ("customer", self.customer, 403)

    def staff(self):
        return ("admin", self.admin), ("developer", self.developer)

    def assertRefused(self, method, url, body=None):
        before = ContactQuery.objects.values().get()
        for who, client, code in self.outsiders():
            with self.subTest(who):
                response = getattr(client, method)(url, body, format="json")
                self.assertEqual(response.status_code, code)
                self.assertNotIn("Do you ship?", json.dumps(response.data))
                self.assertEqual(list(ContactQuery.objects.values()), [before])

    def test_list(self):
        self.assertRefused("get", URL)
        for who, client in self.staff():
            with self.subTest(who):
                self.assertEqual([m["id"] for m in client.get(URL).data], [self.message.pk])

    def test_retrieve(self):
        self.assertRefused("get", self.one)
        for who, client in self.staff():
            with self.subTest(who):
                self.assertEqual(client.get(self.one).data["query"], "Do you ship?")

    def test_put(self):
        self.assertRefused("put", self.one, {**FORM, "query": "Overwritten"})
        for who, client in self.staff():
            with self.subTest(who):
                self.assertEqual(client.put(self.one, {**FORM, "query": who}, format="json").status_code, 200)
                self.message.refresh_from_db()
                self.assertEqual((self.message.query, self.message.reply), (who, "Private note"))

    def test_patch(self):
        self.assertRefused("patch", self.one, {"is_resolved": True})
        for who, client in self.staff():
            with self.subTest(who):
                ContactQuery.objects.update(is_resolved=False)
                self.assertEqual(client.patch(self.one, {"is_resolved": True}, format="json").status_code, 200)
                self.message.refresh_from_db()
                self.assertTrue(self.message.is_resolved)

    def test_delete(self):
        self.assertRefused("delete", self.one)
        for who, client in self.staff():
            with self.subTest(who):
                message = ContactQuery.objects.create(**FORM)
                self.assertEqual(client.delete(f"{URL}{message.pk}/").status_code, 204)
                self.assertFalse(ContactQuery.objects.filter(pk=message.pk).exists())

    def test_anyone_can_send_one_but_not_write_the_reply(self):
        for who, client in (("visitor", self.visitor), ("customer", self.customer), *self.staff()):
            with self.subTest(who):
                response = client.post(URL, {**FORM, "query": who, "reply": "Fake", "replied_at": "2026-01-01T00:00:00Z"}, format="json")
                self.assertEqual(response.status_code, 201)
                self.assertNotIn("reply", response.data)
                made = ContactQuery.objects.get(query=who)
                self.assertEqual((made.reply, made.replied_at), ("", None))

    def test_an_action_added_later_is_closed_too(self):
        class Request:
            user = User.objects.get(username="customer")

        view = ContactQueryViewSet()
        for action in ("something_new", None):
            view.action = action
            self.assertFalse(all(p.has_permission(Request, view) for p in view.get_permissions()))
        view.action = "create"
        self.assertIsInstance(view.get_permissions()[0], permissions.AllowAny)
