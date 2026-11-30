import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { listProducts } from "../lib/catalog-data.mjs";
import { validateProductImage, validateProductImageContents } from "../lib/product-image-validation.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const imagesDirectory = path.join(root, "public", "products");
const checkOnly = process.argv.includes("--check");
if (checkOnly) {
  if (!fs.existsSync(imagesDirectory)) throw new Error(`Product images directory not found: ${imagesDirectory}`);
} else {
  fs.mkdirSync(imagesDirectory, { recursive: true });
}

const categories = ["Apple", "Samsung", "Outils grand public", "Consommables", "Outillage professionnel", "Gamer"];
const files = [];
for (const entry of fs.readdirSync(imagesDirectory, { withFileTypes: true })) {
  if (entry.isDirectory()) continue;
  if (!entry.isFile()) throw new Error(`Unsupported file entry in product images: ${entry.name}`);
  const imagePath = path.join(imagesDirectory, entry.name);
  const { size } = fs.statSync(imagePath);
  const buffer = fs.readFileSync(imagePath);
  if (buffer.length !== size) throw new Error(`${entry.name}: fichier modifié pendant sa validation.`);
  const mime = validateProductImage(entry.name, size, buffer.subarray(0, 12));
  await validateProductImageContents(entry.name, buffer, mime);
  files.push(entry.name);
}
const byName = Object.fromEntries(files.map(file => [file.replace(/\.[^.]+$/, ""), file]));
const products = listProducts();
const slugs = new Set();
const manifest = {};

for (const product of products) {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(product.slug)) throw new Error(`Invalid product filename: ${product.slug}`);
  if (slugs.has(product.slug)) throw new Error(`Duplicate product filename: ${product.slug}`);
  slugs.add(product.slug);
  if (typeof product.name !== "string" || !product.name.trim()) throw new Error(`Product ${product.slug} needs a name.`);
  if (!categories.includes(product.category)) throw new Error(`Product ${product.slug} has an unknown category: ${product.category}`);
  if (product.price !== null && product.price !== undefined && (!Number.isFinite(product.price) || product.price < 0)) {
    throw new Error(`Product ${product.slug} has an invalid price.`);
  }
  if (product.spec !== undefined && product.spec !== null && typeof product.spec !== "string") throw new Error(`Product ${product.slug} has an invalid variant.`);
  if (product.description !== undefined && product.description !== null && typeof product.description !== "string") {
    throw new Error(`Product ${product.slug} has an invalid description.`);
  }
  if (product.badge !== undefined && product.badge !== null && product.badge !== "" && !["Nouveau", "Vedette"].includes(product.badge)) {
    throw new Error(`Product ${product.slug} has an invalid badge.`);
  }
  if (product.order !== undefined && (!Number.isInteger(product.order) || product.order < 0)) throw new Error(`Product ${product.slug} has an invalid display order.`);
  if (product.images !== undefined && product.images !== null && (!Array.isArray(product.images) || product.images.some(image => typeof image !== "string"))) {
    throw new Error(`Product ${product.slug} has an invalid photo list.`);
  }

  const detectedImages = [product.slug, ...Array.from({ length: 8 }, (_, index) => `${product.slug}_${index + 2}`)]
    .filter(name => byName[name])
    .map(name => `/products/${byName[name]}`);
  const images = [...new Set([...(product.images ?? []), ...detectedImages])];
  for (const image of images) {
    if (!/^\/products\/[^/\\]+$/.test(image) || !fs.existsSync(path.join(root, "public", image.slice(1)))) {
      throw new Error(`Product ${product.slug} references a missing or invalid photo: ${image}`);
    }
  }
  if (images.length) manifest[product.slug] = images;
  else delete product.images;
  if (images.length) product.images = images;
  if (product.price === undefined) product.price = null;
  if (!product.spec) delete product.spec;
  if (!product.badge) delete product.badge;
  if (!product.description) delete product.description;
}

const catalog = products.map(({ slug, ...product }) => ({ slug, ...product }));
if (checkOnly) {
  console.log(`Validation réussie : ${products.length} produits ; ${Object.keys(manifest).length} produits avec photo.`);
} else {
  fs.writeFileSync(path.join(root, "lib", "products.generated.json"), JSON.stringify({ products: catalog }, null, 2) + "\n");
  fs.writeFileSync(path.join(root, "lib", "photos.generated.json"), JSON.stringify(manifest, null, 2) + "\n");

  let markdown = `# Photos produits\n\nDans le Store, les photos se gèrent dans l’administration. Pour les ajouter directement au dépôt, placez-les dans \`public/products/\` avec le nom indiqué ci-dessous, puis lancez \`npm run photos\`.\nFormat conseillé : carré 900 × 900 px, produit centré, fond blanc.\n\n**${Object.keys(manifest).length} / ${products.length} produits avec photo.**\n`;
  let currentCategory = "";
  for (const product of products) {
    if (product.category !== currentCategory) {
      currentCategory = product.category;
      markdown += `\n## ${currentCategory}\n\n| | Produit | Fichier |\n|---|---|---|\n`;
    }
    markdown += `| ${manifest[product.slug] ? "✅" : "⬜"} | ${product.name}${product.spec ? ` — ${product.spec}` : ""} | \`${product.slug}.webp\` |\n`;
  }
  fs.writeFileSync(path.join(root, "PHOTOS.md"), markdown);
  console.log(`Catalogue : ${products.length} produits ; photos : ${Object.keys(manifest).length} produits avec photo.`);
}
