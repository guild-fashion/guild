import type { Metadata } from "next";
import { getCatalog } from "@/lib/catalog";
import { PageHeader } from "@/components/site/PageHeader";
import { CategoryChips, ProductGrid } from "@/components/site/ProductGrid";
import { JsonLd } from "@/components/seo/JsonLd";
import { breadcrumbJsonLd } from "@/lib/jsonld";
import { primaryOutlet, site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Shop streetwear — hoodies, shirts, jackets & more",
  description: `Shop the full Guild collection online: oversized hoodies, heavyweight tees, overshirts, jackets and knitwear. Gender-neutral streetwear from ${primaryOutlet.label}, delivered across India.`,
  alternates: { canonical: "/shop" },
  openGraph: { title: `Shop | ${site.name}`, url: "/shop", images: [{ url: "/images/ui/og-shop.jpg", width: 1200, height: 630 }] },
};

export default async function ShopPage() {
  const { items, categories } = await getCatalog();
  return (
    <>
      <JsonLd data={breadcrumbJsonLd([{ name: "Home", path: "/" }, { name: "Shop", path: "/shop" }])} />
      <PageHeader
        eyebrow="The collection"
        title={<>All pieces</>}
        intro="Everything on the rail, plus what didn't fit on it. Gender-neutral cuts, sizes XS to XXL. Try it on in Kinnigoli or order online."
        crumbs={[{ name: "Home", path: "/" }, { name: "Shop", path: "/shop" }]}
      />
      <div className="mx-auto max-w-7xl px-5 pb-20 md:px-8">
        <div className="mb-8">
          <CategoryChips categories={categories} />
        </div>
        <ProductGrid items={items} />
      </div>
    </>
  );
}
