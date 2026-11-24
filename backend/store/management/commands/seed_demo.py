"""
Seed the catalogue with Guild categories and the 7 demo garments used by the
Next.js stage, copying their front renders into MEDIA_ROOT so /media/ URLs work.

    python manage.py seed_demo            # idempotent: updates existing by name
    python manage.py seed_demo --reset    # wipe products/categories/matches first

Demo garment images live in web/public/images/garments (extracted from the
Delta Archive reference build). Replace with real product photos as they're shot.
"""
from pathlib import Path
import shutil

from django.conf import settings
from django.core.management.base import BaseCommand
from django.utils.text import slugify

from store.models import Category, MatchingOutfit, Product, ProductSize

REPO_ROOT = Path(settings.BASE_DIR).parent
GARMENT_DIR = REPO_ROOT / "web" / "public" / "images" / "garments"

CATEGORIES = [
    # name, is_womens
    ("Outerwear", False),
    ("Hoodies", False),
    ("Jackets", False),
    ("Fleece", False),
    ("Knitwear", False),
    ("Shirts", False),
    ("T-Shirts", False),
    ("Pants", False),
    ("Shorts", False),
]

GARMENTS = [
    dict(slug="varsity-jacket", name="Archive Varsity Jacket", category="Outerwear",
         price=4999, mrp=6499, cost=2800, sizes=["S", "M", "L", "XL"],
         description="Heavyweight Melton wool body with off-white leather sleeves. Chainstitch chest monogram, dual welt pockets and custom snap hardware. Relaxed boxy streetwear silhouette with dropped shoulders."),
    dict(slug="heavyweight-hoodie", name="Loopback Heavyweight Hoodie", category="Hoodies",
         price=2299, mrp=2999, cost=1200, sizes=["XS", "S", "M", "L", "XL"],
         description="500gsm loopback cotton fleece. Double-layer crossover hood, kangaroo pocket and flatlock reinforced seams. Oversized boxy drape."),
    dict(slug="chore-jacket", name="Canvas Chore Work Jacket", category="Jackets",
         price=3999, mrp=5199, cost=2200, sizes=["S", "M", "L", "XL"],
         description="14oz washed duck canvas with a dark brown corduroy collar. Antiqued brass buttons, dual patch pockets and an interior chest pocket."),
    dict(slug="piped-pullover", name="Retro Sport Piped Pullover", category="Fleece",
         price=2799, mrp=3699, cost=1500, sizes=["S", "M", "L", "XL"],
         description="Bonded thermal fleece with white micro-piping. Ribbed crew collar, raglan sleeves and a clean athletic silhouette."),
    dict(slug="mohair-cardigan", name="Brushed Mohair Striped Cardigan", category="Knitwear",
         price=3299, mrp=4299, cost=1800, sizes=["S", "M", "L", "XL"],
         description="Mohair-alpaca blend with a brushed high-pile surface. Deep V-neck, chunky tortoiseshell buttons and horizontal stripes."),
    dict(slug="chunky-knit", name="Chunky Fisherman Cable Knit", category="Knitwear",
         price=3399, mrp=4499, cost=1900, sizes=["S", "M", "L", "XL"],
         description="3-gauge Aran wool blend in deep burgundy. Honeycomb cable patterns, thick ribbed crew collar and raglan shoulders."),
    dict(slug="shadow-plaid", name="Shadow Plaid Wool Overshirt", category="Shirts",
         price=2599, mrp=3399, cost=1400, sizes=["S", "M", "L", "XL"],
         description="10oz brushed wool-flannel in a muted shadow plaid. Dual flap chest pockets, camp collar, curved hem and corozo buttons."),
]

# shirt-ish -> bottom-ish pairings, mirrors web/src/data/garments.ts `pairsWith`
PAIRS = [
    ("varsity-jacket", "heavyweight-hoodie"),
    ("varsity-jacket", "shadow-plaid"),
    ("heavyweight-hoodie", "chore-jacket"),
    ("chore-jacket", "piped-pullover"),
    ("piped-pullover", "shadow-plaid"),
    ("mohair-cardigan", "shadow-plaid"),
    ("mohair-cardigan", "chunky-knit"),
    ("chunky-knit", "varsity-jacket"),
    ("shadow-plaid", "heavyweight-hoodie"),
]


class Command(BaseCommand):
    help = "Seed Guild demo catalogue (categories, 7 garments, matching pairs)."

    def add_arguments(self, parser):
        parser.add_argument("--reset", action="store_true", help="Delete existing catalogue first")

    def handle(self, *args, **opts):
        if opts["reset"]:
            MatchingOutfit.objects.all().delete()
            Product.objects.all().delete()
            Category.objects.all().delete()
            self.stdout.write(self.style.WARNING("Catalogue wiped."))

        cats = {}
        for name, is_womens in CATEGORIES:
            cat, _ = Category.objects.update_or_create(
                slug=slugify(name), defaults={"name": name, "is_womens": is_womens, "is_published": True}
            )
            cats[name] = cat
        # Remove categories not in our list that have no products (e.g. legacy "Bottom" from an old data migration).
        stale = Category.objects.exclude(slug__in=[slugify(n) for n, _ in CATEGORIES]).filter(products__isnull=True)
        if stale.exists():
            self.stdout.write(self.style.WARNING(f"Removing stale empty categories: {[c.name for c in stale]}"))
            stale.delete()
        self.stdout.write(f"Categories: {len(cats)}")

        media_products = Path(settings.MEDIA_ROOT) / "products"
        media_products.mkdir(parents=True, exist_ok=True)

        by_slug = {}
        for g in GARMENTS:
            src = GARMENT_DIR / f"{g['slug']}-front.png"
            image_rel = None
            if src.exists():
                dst = media_products / f"{g['slug']}.png"
                if not dst.exists() or dst.stat().st_size != src.stat().st_size:
                    shutil.copyfile(src, dst)
                image_rel = f"products/{g['slug']}.png"
            else:
                self.stdout.write(self.style.WARNING(f"  missing image {src}"))

            product, created = Product.objects.update_or_create(
                name=g["name"],
                defaults=dict(
                    category=cats[g["category"]],
                    price=g["price"],
                    actual_price=g["mrp"],
                    cost_price=g["cost"],
                    description=g["description"],
                    sizes=",".join(g["sizes"]),
                    stock=sum(range(3, 3 + len(g["sizes"]))),
                    image=image_rel,
                ),
            )
            product.variants.all().delete()
            for i, size in enumerate(g["sizes"]):
                ProductSize.objects.create(
                    product=product, size=size, quantity=3 + i,
                    weight=650, length=35, width=28, height=6,
                )
            by_slug[g["slug"]] = product
            self.stdout.write(f"  {'created' if created else 'updated'}: {product.name}")

        MatchingOutfit.objects.all().delete()
        for a, b in PAIRS:
            MatchingOutfit.objects.get_or_create(shirt=by_slug[a], bottom=by_slug[b])
        self.stdout.write(f"Matching pairs: {len(PAIRS)}")
        self.stdout.write(self.style.SUCCESS("Demo catalogue seeded."))
