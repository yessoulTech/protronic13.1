import catalog from "./products.generated.json";
export type Category = "Apple" | "Samsung" | "Outils grand public" | "Consommables" | "Outillage professionnel" | "Gamer";
export type Badge = "Nouveau" | "Vedette";
export type Product = { slug: string; name: string; spec?: string; category: Category; price: number | null; badge?: Badge; image?: string; images?: string[]; stock?: "in" | "low" | "out" | "order"; description: string };

type CatalogProduct = Omit<Product, "description" | "image" | "images"> & { description?: string; images?: string[]; order?: number };
const entries = (catalog as { products: CatalogProduct[] }).products;

export const CATEGORIES = [...new Set(entries.map(product => product.category))];
export const PRODUCTS: Product[] = entries.map(({ order: _order, images, ...product }) => ({
  ...product,
  image: images?.[0],
  images,
  description: product.description ?? `${product.name}${product.spec ? ` — ${product.spec}` : ""}. Contactez-nous sur WhatsApp pour la disponibilité et la commande.`,
}));
export const STOCK_LABEL = { in: "En stock", low: "Stock limité", out: "Indisponible", order: "Sur commande" } as const;
export const formatPrice = (p: number | null) => p === null ? "Prix sur demande"
  : new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR", minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(p);
