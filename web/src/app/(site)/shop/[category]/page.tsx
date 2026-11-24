import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getCatalog } from "@/lib/catalog";
import { PageHeader } from "@/components/site/PageHeader";
import { CategoryChips, ProductGrid } from "@/components/site/ProductGrid";
import { JsonLd } from "@/components/seo/JsonLd";
import { breadcrumbJsonLd } from "@/lib/jsonld";
import { primaryOutlet, site } from "@/lib/site";

type Props = { params: Promise<{ category: string }> };

export async function generateStaticParams() {
  const { categories } = await getCatalog();
  return categories.map((c) => ({ category: c.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { category } = await params;
  const { categories } = await getCatalog();
  const cat = categories.find((c) => c.slug === category);
  if (!cat) return {};
  const title = `${cat.name} — streetwear ${cat.name.toLowerCase()} in ${primaryOutlet.label}`;
  return {
    title,
    description: `Shop ${cat.name.toLowerCase()} at ${site.name}: ${cat.count} ${cat.count === 1 ? "piece" : "pieces"} in gender-neutral streetwear cuts. Available in-store in ${primaryOutlet.label} and online across India.`,
    alternates: { canonical: `/shop/${cat.slug}` },
    openGraph: { title: `${cat.name} | ${site.name}`, url: `/shop/${cat.slug}` },
  };
}

export default async function CategoryPage({ params }: Props) {
  const { category } = await params;
  const { items, categories } = await getCatalog();
  const cat = categories.find((c) => c.slug === category);
  if (!cat) notFound();

  const filtered = items.filter((i) => i.category.slug === category);
  const crumbs = [
    { name: "Home", path: "/" },
    { name: "Shop", path: "/shop" },
    { name: cat.name, path: `/shop/${cat.slug}` },
  ];

  return (
    <>
      <JsonLd data={breadcrumbJsonLd(crumbs)} />
      <PageHeader
        eyebrow={`${filtered.length} ${filtered.length === 1 ? "piece" : "pieces"}`}
        title={cat.name}
        crumbs={crumbs}
      />
      <div className="mx-auto max-w-7xl px-5 pb-20 md:px-8">
        <div className="mb-8">
          <CategoryChips categories={categories} active={cat.slug} />
        </div>
        <ProductGrid items={filtered} emptyLabel={`No ${cat.name.toLowerCase()} on the rail right now. New drops land often — check back soon.`} />
      </div>
    </>
  );
}
