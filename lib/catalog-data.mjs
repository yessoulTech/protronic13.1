import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const productsDirectory = fileURLToPath(new URL("../content/products/", import.meta.url));

const products = fs.readdirSync(productsDirectory)
  .filter(file => file.endsWith(".json"))
  .map(file => {
    const slug = path.basename(file, ".json");
    const product = JSON.parse(fs.readFileSync(path.join(productsDirectory, file), "utf8"));
    return { ...product, slug };
  })
  .sort((a, b) => (a.order ?? Number.MAX_SAFE_INTEGER) - (b.order ?? Number.MAX_SAFE_INTEGER) || a.slug.localeCompare(b.slug));

export const CATALOG = Object.fromEntries(
  [...new Set(products.map(product => product.category))].map(category => [
    category,
    products.filter(product => product.category === category)
      .map(product => [product.name, product.price, product.spec, product.badge, product.description]),
  ]),
);

export const slugify = s => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

export function listProducts() {
  return products;
}
