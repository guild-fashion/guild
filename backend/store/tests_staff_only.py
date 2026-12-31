"""What only the shop's own people (admin or developer role) may do through the API, and what customers keep."""
import json
from unittest import mock

from allauth.account.models import EmailAddress
from django.conf import settings
from django.core.cache import cache
from django.test import Client, TestCase, override_settings
from rest_framework.test import APIClient

from store import views
from store.models import (
    Cart, CartItem, Category, ContactQuery, MatchingOutfit, Order, OrderItem, OrderItemShipmentProof,
    OrderReturnRequest, Product, ProductSize, ReturnPolicyConfig, ReturnRequest, User,
)

OWNER = "owner@example.com"
PASSWORD = "long-test-pass-91"


@override_settings(
    PASSWORD_HASHERS=["django.contrib.auth.hashers.MD5PasswordHasher"],
    # settings.STORAGES has no "default", so any picture URL crashes outside these tests too (Session 18).
    STORAGES={**settings.STORAGES, "default": {"BACKEND": "django.core.files.storage.InMemoryStorage"}},
)
class Shop(TestCase):
    def setUp(self):
        cache.clear()
        self.users = {}
        self.visitor = APIClient()
        self.customer, self.other, self.admin, self.developer = (
            self.signed_in(name, role)
            for name, role in (("customer", "customer"), ("other", "customer"), ("admin", "admin"), ("developer", "developer"))
        )
        self.category = Category.objects.create(name="Shirts", slug="shirts")
        self.shirt, self.bottom = (
            Product.objects.create(name=n, category=self.category, price=100, cost_price=40, description="x", stock=5, image="x.png")
            for n in ("Shirt", "Bottom")
        )
        ProductSize.objects.create(product=self.shirt, size="M", quantity=5)
        self.outfit = MatchingOutfit.objects.create(shirt=self.shirt, bottom=self.bottom)
        ReturnPolicyConfig.get_solo()
        self.order = self.order_for("customer")
        self.others_order = self.order_for("other")

    def signed_in(self, name, role, **extra):
        user = User.objects.create_user(name, extra.pop("email", f"{name}@example.com"), PASSWORD, role=role, **extra)
        self.users[name] = user
        client = APIClient()
        client.force_authenticate(user)
        return client

    def order_for(self, name, **extra):
        order = Order.objects.create(user=self.users[name], total_price=100, **extra)
        OrderItem.objects.create(order=order, product=self.shirt, price=100, size="M")
        return order

    def staff(self):
        return ("admin", self.admin), ("developer", self.developer)

    def assertStaffOnly(self, method, url, body=None):
        """A visitor and a customer are refused, and nothing in the shop changes."""
        for who, client, code in ("visitor", self.visitor, 401), ("customer", self.customer, 403):
            with self.subTest(f"{who} {method} {url}"):
                before = self.everything()
                response = getattr(client, method)(url, body, format="json")
                self.assertEqual(response.status_code, code)
                self.assertEqual(self.everything(), before)

    def assertStaffCan(self, method, url, body=None, code=200):
        for who, client in self.staff():
            with self.subTest(f"{who} {method} {url}"):
                response = getattr(client, method)(url, body, format="json")
                self.assertEqual(response.status_code, code, getattr(response, "data", None))

    def everything(self):
        kinds = (Category, Product, ProductSize, MatchingOutfit, ReturnPolicyConfig, Order, OrderItem,
                 ReturnRequest, OrderReturnRequest, OrderItemShipmentProof)
        return [list(kind.objects.order_by("pk").values()) for kind in kinds]


class CatalogueTests(Shop):
    def test_everyone_can_still_read(self):
        urls = [
            "/api/products/", f"/api/products/{self.shirt.pk}/", "/api/products/last_updated/",
            "/api/categories/", f"/api/categories/{self.category.pk}/",
            "/api/matching-outfits/", f"/api/matching-outfits/{self.outfit.pk}/",
            f"/api/matching-outfits/match/?product_id={self.shirt.pk}",
            "/api/return-policy-configs/", "/api/return-policy-configs/1/", "/api/return-policy-config/",
        ]
        for url in urls:
            for who, client in (("visitor", self.visitor), ("customer", self.customer), *self.staff()):
                with self.subTest(f"{who} {url}"):
                    self.assertEqual(client.get(url).status_code, 200)

    def test_products(self):
        one = f"/api/products/{self.shirt.pk}/"
        full = {"name": "New", "category": self.category.pk, "price": "120.00", "description": "y"}
        self.assertStaffOnly("post", "/api/products/", full)
        self.assertStaffOnly("put", one, full)
        self.assertStaffOnly("patch", one, {"price": "1.00"})
        self.assertStaffOnly("delete", one)
        self.assertStaffCan("post", "/api/products/", full, 201)
        self.assertStaffCan("put", one, full)
        self.assertStaffCan("patch", one, {"price": "90.00"})
        self.assertEqual(self.admin.delete(one).status_code, 204)
        self.assertEqual(self.developer.delete(f"/api/products/{self.bottom.pk}/").status_code, 204)

    def test_categories(self):
        one = f"/api/categories/{self.category.pk}/"
        self.assertStaffOnly("post", "/api/categories/", {"name": "New", "slug": "new"})
        self.assertStaffOnly("put", one, {"name": "New", "slug": "new"})
        self.assertStaffOnly("patch", one, {"is_published": False})
        self.assertStaffOnly("delete", one)
        for who, client in self.staff():
            with self.subTest(who):
                made = client.post("/api/categories/", {"name": who, "slug": who}, format="json")
                self.assertEqual(made.status_code, 201)
                url = f"/api/categories/{made.data['id']}/"
                self.assertEqual(client.put(url, {"name": "Z", "slug": who}, format="json").status_code, 200)
                self.assertEqual(client.patch(url, {"name": "Y"}, format="json").status_code, 200)
                self.assertEqual(client.delete(url).status_code, 204)

    def test_outfits(self):
        one = f"/api/matching-outfits/{self.outfit.pk}/"
        pair = {"shirt": self.bottom.pk, "bottom": self.shirt.pk}
        ids = {"shirt_id": self.bottom.pk, "bottom_id": self.shirt.pk}
        self.assertStaffOnly("post", "/api/matching-outfits/", pair)
        self.assertStaffOnly("put", one, pair)
        self.assertStaffOnly("patch", one, pair)
        self.assertStaffOnly("delete", one)
        self.assertStaffOnly("post", "/api/matching-outfits/link/", ids)
        self.assertStaffOnly("post", "/api/matching-outfits/unlink/", {"shirt_id": self.shirt.pk, "bottom_id": self.bottom.pk})
        for who, client in self.staff():
            with self.subTest(who):
                self.assertEqual(client.post("/api/matching-outfits/link/", ids, format="json").status_code, 201)
                self.assertEqual(client.post("/api/matching-outfits/unlink/", ids, format="json").status_code, 200)
                made = client.post("/api/matching-outfits/", pair, format="json")
                self.assertEqual(made.status_code, 201)
                url = f"/api/matching-outfits/{made.data['id']}/"
                self.assertEqual(client.put(url, pair, format="json").status_code, 200)
                self.assertEqual(client.patch(url, pair, format="json").status_code, 200)
                self.assertEqual(client.delete(url).status_code, 204)

    def test_return_policy(self):
        for base in "/api/return-policy-configs/", "/api/return-policy-config/":
            self.assertStaffOnly("post", base, {"return_window_days": 999})
            self.assertStaffOnly("put", f"{base}1/", {"return_window_days": 999})
            self.assertStaffOnly("patch", f"{base}1/", {"return_window_days": 999})
            self.assertStaffOnly("delete", f"{base}1/")
            self.assertStaffCan("post", base, {"return_window_days": 8})
            self.assertStaffCan("put", f"{base}1/", {"return_window_days": 8})
            self.assertStaffCan("patch", f"{base}1/", {"return_window_days": 9})
        for who, client in self.staff():
            with self.subTest(who):
                ReturnPolicyConfig.get_solo()
                self.assertEqual(client.delete("/api/return-policy-config/1/").status_code, 204)


class SalesTotalsTests(Shop):
    def test_only_staff_see_sales(self):
        for url in "/api/dashboard/stats/", "/api/analytics/", "/api/analytics/?range=yearly":
            self.assertStaffOnly("get", url)
            self.assertStaffCan("get", url)


class OrderTests(Shop):
    def test_changing_an_order(self):
        one = f"/api/orders/{self.order.pk}/"
        cheat = {"status": "delivered", "total_price": "1.00", "user": self.users["customer"].pk}
        self.assertStaffOnly("put", one, cheat)
        self.assertStaffOnly("patch", one, cheat)
        self.assertStaffOnly("delete", one)
        # update() treats PATCH like PUT, so "user" has to be sent. That was so before these rules (Session 18).
        self.assertStaffCan("patch", one, {"user": self.users["customer"].pk, "shipping_city": "Mangalore"})
        self.assertStaffCan("put", one, {"user": self.users["customer"].pk, "total_price": "100.00"})
        self.assertEqual(self.admin.delete(one).status_code, 204)
        self.assertEqual(self.developer.delete(f"/api/orders/{self.others_order.pk}/").status_code, 204)

    def test_cancel_and_refund(self):
        self.assertStaffOnly("post", f"/api/orders/{self.order.pk}/cancel/")
        self.assertStaffOnly("post", f"/api/orders/{self.order.pk}/refund/")
        for who, client in self.staff():
            # create=True: this function does not exist yet, so a real cancel saves and then crashes (Session 18).
            with self.subTest(who), mock.patch("store.views.send_cancellation_notification", create=True):
                order = self.order_for("customer")
                self.assertEqual(client.post(f"/api/orders/{order.pk}/cancel/").status_code, 200)
                # No online payment on it, so staff get as far as that answer. Razorpay is never called.
                refund = client.post(f"/api/orders/{order.pk}/refund/")
                self.assertEqual(refund.status_code, 400)
                self.assertIn("No online transaction", refund.data["error"])

    def test_customers_read_only_their_own(self):
        self.assertEqual(self.visitor.get("/api/orders/").status_code, 401)
        self.assertEqual([o["id"] for o in self.customer.get("/api/orders/").data], [self.order.pk])
        self.assertEqual(self.customer.get(f"/api/orders/{self.order.pk}/").status_code, 200)
        self.assertEqual(self.customer.get(f"/api/orders/{self.others_order.pk}/").status_code, 404)
        for who, client in self.staff():
            with self.subTest(who):
                self.assertEqual(len(client.get("/api/orders/").data), 2)

    def test_customers_can_still_order(self):
        cart = Cart.objects.create(user=self.users["customer"])
        CartItem.objects.create(cart=cart, product=self.shirt, size="M")
        with mock.patch("store.shiprocket_service.ShiprocketClient") as ship:
            ship.return_value.calculate_shipping_rate.return_value = {"status": "success", "rate": 50}
            rate = self.customer.post("/api/orders/calculate_shipping/", {"delivery_pincode": "574150"}, format="json")
            self.assertEqual(rate.status_code, 200)
        # Let in as far as the shop's own checks. A full cart cannot be ordered at all yet: create() adds a
        # Decimal to a float and crashes. That was so before these rules (Session 18 of the log).
        cart.items.all().delete()
        made = self.customer.post("/api/orders/", {}, format="json")
        self.assertEqual((made.status_code, made.data), (400, {"error": "Cart is empty"}))
        self.assertEqual(self.visitor.post("/api/orders/").status_code, 401)

    def test_customers_can_still_ask_for_a_return(self):
        for name in "customer", "other":
            order = self.order_for(name, status="delivered")
            mine = name == "customer"
            with self.subTest(name):
                self.assertEqual(self.customer.get(f"/api/orders/{order.pk}/eligible_items/").status_code, 200 if mine else 404)
                asked = self.customer.post(f"/api/orders/{order.pk}/request_return/", {"reason": "size", "status": "approved"}, format="json")
                self.assertEqual(asked.status_code, 200 if mine else 404)
                order.refresh_from_db()
                self.assertEqual(order.status, "return_requested" if mine else "delivered")
        self.assertEqual(ReturnRequest.objects.get().status, "pending")


class ReturnTests(Shop):
    def setUp(self):
        super().setUp()
        self.mine = ReturnRequest.objects.create(order=self.order, reason="size")
        self.theirs = ReturnRequest.objects.create(order=self.others_order, reason="size")
        self.free = self.order_for("other")
        self.mine_multi, self.theirs_multi = (
            OrderReturnRequest.objects.create(order=o, user=o.user) for o in (self.order, self.others_order)
        )

    def test_customers_read_only_their_own(self):
        for base, mine, theirs in (
            ("/api/returns/", self.mine, self.theirs),
            ("/api/post-order-requests/", self.mine, self.theirs),
            ("/api/order-return-requests/", self.mine_multi, self.theirs_multi),
        ):
            with self.subTest(base):
                self.assertEqual(self.visitor.get(base).status_code, 401)
                self.assertEqual([r["id"] for r in self.customer.get(base).data], [mine.pk])
                self.assertEqual(self.customer.get(f"{base}{mine.pk}/").status_code, 200)
                self.assertEqual(self.customer.get(f"{base}{theirs.pk}/").status_code, 404)
                self.assertEqual({r["id"] for r in self.admin.get(base).data}, {mine.pk, theirs.pk})

    def test_returns(self):
        for base in "/api/returns/", "/api/post-order-requests/":
            one = f"{base}{self.mine.pk}/"
            body = {"order": self.order.pk, "reason": "size", "status": "approved"}
            self.assertStaffOnly("post", base, {**body, "order": self.free.pk})
            self.assertStaffOnly("put", one, body)
            self.assertStaffOnly("patch", one, {"status": "approved"})
            self.assertStaffOnly("delete", one)
            self.assertStaffOnly("post", f"{one}approve/")
            self.assertStaffOnly("post", f"{one}reject/")
        for who, client in self.staff():
            for action, ends in ("approve", "returned"), ("reject", "return_rejected"):
                with self.subTest(f"{who} {action}"):
                    order = self.order_for("customer")
                    made = client.post("/api/returns/", {"order": order.pk, "reason": "size"}, format="json")
                    self.assertEqual(made.status_code, 201)
                    url = f"/api/returns/{made.data['id']}/"
                    self.assertEqual(client.patch(url, {"description": "x"}, format="json").status_code, 200)
                    self.assertEqual(client.post(f"{url}{action}/").status_code, 200)
                    order.refresh_from_db()
                    self.assertEqual(order.status, ends)
                    self.assertEqual(client.delete(url).status_code, 204)

    def test_order_return_requests(self):
        base = "/api/order-return-requests/"
        one = f"{base}{self.mine_multi.pk}/"
        body = {"order": self.order.pk, "user": self.users["customer"].pk, "status": "refunded"}
        self.assertStaffOnly("post", base, {**body, "order": self.free.pk})
        self.assertStaffOnly("put", one, body)
        self.assertStaffOnly("patch", one, {"status": "refunded"})
        self.assertStaffOnly("delete", one)
        for who, client in self.staff():
            with self.subTest(who):
                made = client.post(base, body, format="json")
                self.assertEqual(made.status_code, 201)
                url = f"{base}{made.data['id']}/"
                self.assertEqual(client.put(url, body, format="json").status_code, 200)
                self.assertEqual(client.patch(url, {"status": "approved"}, format="json").status_code, 200)
                self.assertEqual(client.delete(url).status_code, 204)


class ShipmentProofTests(Shop):
    def test_only_staff_write(self):
        base = "/api/shipment-proofs/"
        proof = OrderItemShipmentProof.objects.create(order=self.order, order_item=self.order.items.get())
        one = f"{base}{proof.pk}/"
        body = {"order": self.others_order.pk, "order_item": self.others_order.items.get().pk, "notes": "x"}
        self.assertStaffOnly("post", base, body)
        self.assertStaffOnly("put", one, body)
        self.assertStaffOnly("patch", one, {"notes": "y"})
        self.assertStaffOnly("delete", one)
        self.assertEqual(self.customer.get(base).data, [])
        for who, client in self.staff():
            with self.subTest(who):
                made = client.post(base, body, format="json")
                self.assertEqual(made.status_code, 201)
                self.assertEqual(made.data["uploaded_by_admin"], self.users[who].pk)
                url = f"{base}{made.data['id']}/"
                self.assertEqual(client.patch(url, {"notes": "y"}, format="json").status_code, 200)
                self.assertEqual(client.delete(url).status_code, 204)


class LaterActionTests(Shop):
    def test_an_action_added_later_is_closed_too(self):
        class Request:
            user = self.users["customer"]

        for name in ("ReturnPolicyConfigViewSet", "ProductViewSet", "CategoryViewSet", "MatchingOutfitViewSet", "OrderViewSet",
                     "ReturnRequestViewSet", "OrderReturnRequestViewSet", "OrderItemShipmentProofViewSet"):
            view = getattr(views, name)()
            for action in "something_new", None:
                with self.subTest(f"{name} {action}"):
                    view.action = action
                    self.assertFalse(all(p.has_permission(Request, view) for p in view.get_permissions()))


class ContactFormTests(Shop):
    def test_a_message_cannot_arrive_already_resolved(self):
        form = {"name": "Test", "email": "ask@example.com", "phone": "9000000001", "query": "Hi", "is_resolved": True}
        for who, client in (("visitor", self.visitor), ("customer", self.customer), *self.staff()):
            with self.subTest(who):
                sent = client.post("/api/queries/", form, format="json")
                self.assertEqual((sent.status_code, sent.data["is_resolved"]), (201, False))
                self.assertFalse(ContactQuery.objects.get(pk=sent.data["id"]).is_resolved)
        for who, client in self.staff():
            with self.subTest(f"{who} resolves"):
                message = ContactQuery.objects.filter(is_resolved=False).first()
                self.assertEqual(client.patch(f"/api/queries/{message.pk}/", {"is_resolved": True}, format="json").status_code, 200)
                message.refresh_from_db()
                self.assertTrue(message.is_resolved)


@override_settings(SUPER_ADMIN_EMAIL="Owner@Example.com")
class SuperAdminTests(Shop):
    LIST = "/api/superadmin/users/"

    def allowed(self, user):
        client = APIClient()
        client.force_authenticate(User.objects.get(pk=user.pk))
        return client.get(self.LIST).status_code == 200

    def sign_up(self, route, email):
        second = {"password": PASSWORD, "confirm_password": PASSWORD, "password1": PASSWORD, "password2": PASSWORD}
        return self.visitor.post(route, {"username": f"new{User.objects.count()}", "email": email, **second}, format="json")

    def test_signing_up_never_gives_super_admin(self):
        # Nobody holds the owner's address yet, so the sign-up itself works.
        for route in "/api/auth/register/", "/auth/registration/":
            for email in OWNER, "OWNER@example.com":
                with self.subTest(f"{route} {email}"):
                    self.assertEqual(self.sign_up(route, email).status_code, 201)
                    user = User.objects.latest("pk")
                    self.assertEqual(user.role, "customer")
                    self.assertFalse(self.allowed(user))
                    # Not even once the address is confirmed: the owner may click that link by mistake.
                    EmailAddress.objects.update_or_create(user=user, email=OWNER, defaults={"verified": True, "primary": True})
                    self.assertFalse(self.allowed(user))
                    user.delete()

    def test_an_address_in_use_cannot_be_signed_up_again_in_other_capitals(self):
        self.signed_in("boss", "admin", email=OWNER)
        for route in "/api/auth/register/", "/auth/registration/":
            for email in OWNER, "OWNER@example.com", "Owner@EXAMPLE.com":
                with self.subTest(f"{route} {email}"):
                    self.assertEqual(self.sign_up(route, email).status_code, 400)
                    self.assertEqual(User.objects.filter(email__iexact=OWNER).count(), 1)
        self.assertEqual(self.visitor.post("/api/auth/send-email-otp/", {"email": "OWNER@example.com"}, format="json").status_code, 400)
        for fresh, route in ("one", "/api/auth/register/"), ("two", "/auth/registration/"):
            self.assertEqual(self.sign_up(route, f"{fresh}@example.com").status_code, 201)

    def test_the_owner_is_not_locked_out(self):
        self.signed_in("boss", "admin", email="oWner@example.com")
        self.assertTrue(self.allowed(self.users["boss"]))
        EmailAddress.objects.create(user=self.users["boss"], email=OWNER, verified=True, primary=True)
        self.assertTrue(self.allowed(self.users["boss"]))
        self.assertTrue(self.allowed(User.objects.create_superuser("root", "root@example.com", PASSWORD)))

    def test_other_staff_and_an_empty_setting(self):
        for name in "customer", "admin", "developer":
            self.assertFalse(self.allowed(self.users[name]))
        nobody = User.objects.create_user("blank", "", PASSWORD, role="admin")
        with override_settings(SUPER_ADMIN_EMAIL=""):
            self.assertFalse(self.allowed(nobody))

    def test_staff_cannot_get_it_by_changing_their_own_address(self):
        browser = Client()
        browser.force_login(self.users["admin"], backend="django.contrib.auth.backends.ModelBackend")
        browser.post("/accounts/email/", {"action_add": "", "email": OWNER})
        browser.post("/accounts/email/", {"action_primary": "", "email": OWNER})
        user = User.objects.get(username="admin")
        self.assertEqual(user.email, OWNER, "the address change itself no longer works, so this test proves nothing")
        self.assertFalse(self.allowed(user))
        self.assertNotIn(OWNER, json.dumps(self.other.get("/api/auth/user/").data))
