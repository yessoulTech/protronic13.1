import sharp from "sharp";

export const MAX_PRODUCT_IMAGE_BYTES = 10 * 1024 * 1024;
const MAX_PRODUCT_IMAGE_PIXELS = 40_000_000;

const MIME_BY_EXTENSION = new Map([
  [".jpg", "image/jpeg"],
  [".jpeg", "image/jpeg"],
  [".png", "image/png"],
  [".webp", "image/webp"],
]);

function detectImageMime(header) {
  if (
    header.length >= 8 &&
    header.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
  ) return "image/png";
  if (header.length >= 3 && header[0] === 0xff && header[1] === 0xd8 && header[2] === 0xff) {
    return "image/jpeg";
  }
  if (header.length >= 12 && header.toString("ascii", 0, 4) === "RIFF" && header.toString("ascii", 8, 12) === "WEBP") {
    return "image/webp";
  }
  return null;
}

export function validateProductImage(filename, size, header) {
  const expectedMime = MIME_BY_EXTENSION.get(filename.slice(filename.lastIndexOf(".")).toLowerCase());
  if (!expectedMime) {
    throw new Error(`${filename}: extension refusée. Extensions autorisées : JPG, JPEG, PNG et WebP.`);
  }
  if (!Number.isSafeInteger(size) || size <= 0) {
    throw new Error(`${filename}: taille de fichier invalide.`);
  }
  if (size > MAX_PRODUCT_IMAGE_BYTES) {
    throw new Error(`${filename}: dépasse la taille maximale de 10 Mio.`);
  }

  const actualMime = detectImageMime(header);
  if (!actualMime) {
    throw new Error(`${filename}: signature binaire d’image non reconnue.`);
  }
  if (actualMime !== expectedMime) {
    throw new Error(`${filename}: l’extension ne correspond pas au type réel ${actualMime}.`);
  }
  return actualMime;
}

export async function validateProductImageContents(filename, buffer, expectedMime) {
  const options = { failOn: "error", limitInputPixels: MAX_PRODUCT_IMAGE_PIXELS, sequentialRead: true };
  let metadata;
  try {
    metadata = await sharp(buffer, options).metadata();
    await sharp(buffer, options).stats();
  } catch (cause) {
    throw new Error(`${filename}: image invalide ou impossible à décoder.`, { cause });
  }

  const mimeByFormat = {
    jpeg: "image/jpeg",
    png: "image/png",
    webp: "image/webp",
  };
  if (mimeByFormat[metadata.format] !== expectedMime) {
    throw new Error(`${filename}: le contenu décodé ne correspond pas au type attendu ${expectedMime}.`);
  }
}
