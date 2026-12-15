// A blog hero card renders end to end (satori → resvg → sharp) as a JPEG and a
// WebP at card size, carrying its title in the image metadata. Guards the
// native image libraries across upgrades. Run with: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import sharp from "sharp";
import { CARD_H, CARD_W, cardBrandFor, renderPostCard } from "../lib/post-image";

test("a post card renders as a JPEG and a WebP with its title in the metadata", async () => {
  const brand = cardBrandFor("unknown-repo", "Example Site");
  const { jpg, webp } = await renderPostCard(brand, {
    title: "How to keep a small site fast",
    description: "A short guide.",
    keyword: "site speed",
    pageUrl: "https://www.example.com/blog/fast",
    year: 2026,
  });

  const j = await sharp(jpg).metadata();
  assert.equal(j.format, "jpeg");
  assert.equal(j.width, CARD_W);
  assert.equal(j.height, CARD_H);
  assert.ok(j.exif && j.exif.length > 0, "JPEG has EXIF");
  assert.match(j.xmp?.toString("utf8") ?? "", /How to keep a small site fast/);

  const w = await sharp(webp).metadata();
  assert.equal(w.format, "webp");
  assert.equal(w.width, CARD_W);
  assert.equal(w.height, CARD_H);
});
