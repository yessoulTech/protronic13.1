import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import test from "node:test";
import { fileURLToPath } from "node:url";
import {
  MAX_PRODUCT_IMAGE_BYTES,
  validateProductImage,
  validateProductImageContents,
} from "../lib/product-image-validation.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const signatures = {
  jpeg: Buffer.from([0xff, 0xd8, 0xff, 0x00]),
  png: Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  webp: Buffer.from("RIFF0000WEBP", "ascii"),
};

test("accepts JPG, JPEG, PNG and WebP files with matching signatures", () => {
  assert.equal(validateProductImage("photo.jpg", signatures.jpeg.length, signatures.jpeg), "image/jpeg");
  assert.equal(validateProductImage("photo.JPEG", signatures.jpeg.length, signatures.jpeg), "image/jpeg");
  assert.equal(validateProductImage("photo.png", signatures.png.length, signatures.png), "image/png");
  assert.equal(validateProductImage("photo.webp", signatures.webp.length, signatures.webp), "image/webp");
});

test("rejects extensions outside the allowed image formats", () => {
  assert.throws(() => validateProductImage("photo.svg", 12, signatures.png), /extension refusée/);
  assert.throws(() => validateProductImage("photo.gif", 12, signatures.png), /extension refusée/);
});

test("rejects unknown signatures and mismatched extensions", () => {
  assert.throws(() => validateProductImage("photo.png", 12, Buffer.from("not an image")), /signature binaire/);
  assert.throws(() => validateProductImage("photo.jpg", signatures.png.length, signatures.png), /ne correspond pas/);
});

test("enforces the 10 MiB maximum while accepting the exact limit", () => {
  assert.equal(validateProductImage("photo.jpg", MAX_PRODUCT_IMAGE_BYTES, signatures.jpeg), "image/jpeg");
  assert.throws(
    () => validateProductImage("photo.jpg", MAX_PRODUCT_IMAGE_BYTES + 1, signatures.jpeg),
    /taille maximale de 10 Mio/,
  );
});

test("decodes valid images and rejects truncated files with a valid signature", async () => {
  const validPng = await sharp({
    create: { width: 1, height: 1, channels: 3, background: { r: 0, g: 0, b: 0 } },
  }).png().toBuffer();

  await assert.doesNotReject(() => validateProductImageContents("photo.png", validPng, "image/png"));
  await assert.rejects(
    () => validateProductImageContents("truncated.png", signatures.png, "image/png"),
    /image invalide ou impossible à décoder/,
  );
});

test("check mode validates the current catalogue without rewriting generated files", () => {
  const generatedFiles = ["PHOTOS.md", "lib/photos.generated.json", "lib/products.generated.json"];
  const before = generatedFiles.map(file => fs.readFileSync(path.join(root, file)));

  execFileSync(process.execPath, [path.join(root, "scripts/photos.mjs"), "--check"], { cwd: root });

  generatedFiles.forEach((file, index) => {
    assert.deepEqual(fs.readFileSync(path.join(root, file)), before[index], `${file} was modified`);
  });
});
