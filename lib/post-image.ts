// Branded hero / share card for a generated blog post. 1200×630, in the site's
// own colours and fonts, with the post title on it. Written as JPEG (og:image,
// the safest format for every social crawler) plus WebP (on-page <picture>).
// The filename comes from the post's target keyword, and the file carries the
// post's metadata (title, description, keywords, credit) as EXIF + XMP.
//
// Layout is satori (HTML/CSS → SVG) rasterised by resvg: both take font files
// directly, so the card renders the same on this Mac and on Vercel. (libvips
// text on macOS goes through CoreText and ignores bundled font files.)

import { promises as fs } from "fs";
import path from "path";
import { Resvg } from "@resvg/resvg-js";
import satori from "satori";
import sharp from "sharp";

export const CARD_W = 1200;
export const CARD_H = 630;

const FONTS = path.join(process.cwd(), "assets", "fonts");

type Weight = 400 | 600 | 700 | 800;
interface FontRef {
  family: string;
  file: string; // static .woff in assets/fonts (satori can't read woff2 or variable fonts)
  weight: Weight;
}

export interface CardBrand {
  siteName: string;
  bg: string;
  text: string;
  muted: string;
  accent: string;
  displayFont: FontRef;
  bodyFont: FontRef;
  uppercase?: boolean;
  /** Diagonal accent stripes on the right (Game Assistant's poster look). */
  stripes?: boolean;
  /** Narrow display faces (e.g. Instrument Serif) read small at the default size. */
  titleScale?: number;
}

const f = (family: string, file: string, weight: Weight): FontRef => ({ family, file, weight });

// Keyed by git_repo_path, like NEXT_SITE_SHELLS in webly-channel.ts.
export const CARD_BRANDS: Record<string, CardBrand> = {
  "/Users/Shared/Webly/Fresh-Step": {
    siteName: "FreshStep",
    bg: "#0E0E10",
    text: "#F7F5EF",
    muted: "#9A9AA2",
    accent: "#F5A623",
    displayFont: f("Anton", "anton-400.woff", 400),
    bodyFont: f("Inter", "inter-600.woff", 600),
    uppercase: true,
  },
  "/Users/Shared/Webly/Horizn-Site/website": {
    siteName: "Horizn",
    bg: "#0a0a0b",
    text: "#f5f5f4",
    muted: "#9a9b9f",
    accent: "#ff6b00",
    displayFont: f("Inter", "inter-800.woff", 800),
    bodyFont: f("Inter", "inter-600.woff", 600),
  },
  "/Users/Shared/Webly/webly-northbound-visuals": {
    siteName: "Northbound Visuals",
    bg: "#0b0b0c",
    text: "#f4f1ea",
    muted: "#9a978f",
    accent: "#D4B15E",
    displayFont: f("Instrument Serif", "instrument-serif-400.woff", 400),
    bodyFont: f("Archivo", "archivo-600.woff", 600),
    titleScale: 1.25,
  },
  // Light, as the site is (css/site.css: --wl-bg-light, --wl-ink, --wl-muted, --wl-accent).
  "/Users/Shared/Webly/Webly-Studio-Site": {
    siteName: "Web-ly",
    bg: "#f5f5f7",
    text: "#1d1d1f",
    muted: "#6e6e73",
    accent: "#0071e3",
    displayFont: f("Inter", "inter-800.woff", 800),
    bodyFont: f("Inter", "inter-600.woff", 600),
  },
  "/Users/Shared/Webly/gameassistant-site": {
    siteName: "Game Assistant",
    bg: "#000000",
    text: "#ffffff",
    muted: "#9b9b9b",
    accent: "#e5304b",
    displayFont: f("Oswald", "oswald-700.woff", 700),
    bodyFont: f("Inter", "inter-600.woff", 600),
    uppercase: true,
    stripes: true,
  },
};

export function cardBrandFor(repo: string, siteName: string): CardBrand {
  return (
    CARD_BRANDS[repo] ?? {
      siteName,
      bg: "#111114",
      text: "#f5f5f4",
      muted: "#9a9b9f",
      accent: "#60a5fa",
      displayFont: f("Inter", "inter-800.woff", 800),
      bodyFont: f("Inter", "inter-600.woff", 600),
    }
  );
}

function escapeXml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

// Minimal element factory for satori's object form (no JSX in lib/).
type Node = { type: string; props: Record<string, unknown> };
const el = (type: string, style: Record<string, unknown>, children?: unknown): Node => ({
  type,
  props: { style, children },
});

/** Title size by length — satori can't report overflow, so size up front. */
function titleSize(title: string, condensed: boolean): number {
  const n = title.length * (condensed ? 0.8 : 1);
  if (n <= 32) return 92;
  if (n <= 48) return 80;
  if (n <= 64) return 68;
  if (n <= 80) return 60;
  return 52;
}

export interface CardMeta {
  title: string;
  description: string;
  keyword: string;
  pageUrl: string;
  year: number;
}

export async function renderPostCard(
  brand: CardBrand,
  meta: CardMeta,
): Promise<{ jpg: Buffer; webp: Buffer }> {
  const pad = 80;
  const title = brand.uppercase ? meta.title.toUpperCase() : meta.title;
  const host = new URL(meta.pageUrl).host.replace(/^www\./, "");
  const condensed = ["Anton", "Oswald"].includes(brand.displayFont.family);
  const size = Math.round(titleSize(title, condensed) * (brand.titleScale ?? 1));

  const stripes = brand.stripes
    ? Array.from({ length: 7 }, (_, i) =>
        el("div", {
          position: "absolute",
          top: -100,
          left: 960 + i * 44,
          width: 16,
          height: CARD_H + 200,
          background: brand.accent,
          opacity: 0.16 + i * 0.04,
          transform: "rotate(25deg)",
        }),
      )
    : [];

  const tree = el(
    "div",
    {
      width: CARD_W,
      height: CARD_H,
      display: "flex",
      flexDirection: "column",
      position: "relative",
      overflow: "hidden",
      background: brand.bg,
      padding: pad,
    },
    [
      ...stripes,
      el("div", { width: 56, height: 6, background: brand.accent }),
      el(
        "div",
        {
          marginTop: 24,
          fontFamily: brand.bodyFont.family,
          fontWeight: brand.bodyFont.weight,
          fontSize: 24,
          letterSpacing: 3,
          color: brand.accent,
        },
        brand.siteName.toUpperCase(),
      ),
      el(
        "div",
        {
          display: "flex",
          flexGrow: 1,
          alignItems: "center",
          paddingRight: brand.stripes ? 200 : 40,
        },
        el(
          "div",
          {
            fontFamily: brand.displayFont.family,
            fontWeight: brand.displayFont.weight,
            fontSize: size,
            lineHeight: condensed ? 1.08 : 1.12,
            letterSpacing: condensed ? 1 : -1,
            color: brand.text,
            lineClamp: 4,
          },
          title,
        ),
      ),
      el(
        "div",
        {
          fontFamily: brand.bodyFont.family,
          fontWeight: brand.bodyFont.weight,
          fontSize: 26,
          color: brand.muted,
        },
        host,
      ),
      el("div", {
        position: "absolute",
        left: 0,
        bottom: 0,
        width: CARD_W,
        height: 10,
        background: brand.accent,
      }),
    ],
  );

  const fonts = await Promise.all(
    [brand.displayFont, brand.bodyFont].map(async (font) => ({
      name: font.family,
      weight: font.weight,
      style: "normal" as const,
      data: await fs.readFile(path.join(FONTS, font.file)),
    })),
  );
  const svg = await satori(tree as Parameters<typeof satori>[0], {
    width: CARD_W,
    height: CARD_H,
    fonts,
  });
  const png = new Resvg(svg, { fitTo: { mode: "width", value: CARD_W } }).render().asPng();

  const exif = {
    IFD0: {
      ImageDescription: `${meta.title}: ${meta.description}`,
      Artist: brand.siteName,
      Copyright: `© ${meta.year} ${brand.siteName}`,
      Software: "Webly Sentinel",
    },
  };
  const xmp = `<?xpacket begin="" id="W5M0MpCehiHzreSzNTczkc9d"?>
<x:xmpmeta xmlns:x="adobe:ns:meta/">
 <rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">
  <rdf:Description rdf:about="" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:Iptc4xmpCore="http://iptc.org/std/Iptc4xmpCore/1.0/xmlns/">
   <dc:title><rdf:Alt><rdf:li xml:lang="x-default">${escapeXml(meta.title)}</rdf:li></rdf:Alt></dc:title>
   <dc:description><rdf:Alt><rdf:li xml:lang="x-default">${escapeXml(meta.description)}</rdf:li></rdf:Alt></dc:description>
   <dc:creator><rdf:Seq><rdf:li>${escapeXml(brand.siteName)}</rdf:li></rdf:Seq></dc:creator>
   <dc:rights><rdf:Alt><rdf:li xml:lang="x-default">© ${meta.year} ${escapeXml(brand.siteName)}</rdf:li></rdf:Alt></dc:rights>
   <dc:subject><rdf:Bag><rdf:li>${escapeXml(meta.keyword)}</rdf:li></rdf:Bag></dc:subject>
   <dc:source>${escapeXml(meta.pageUrl)}</dc:source>
   <Iptc4xmpCore:AltTextAccessibility><rdf:Alt><rdf:li xml:lang="x-default">${escapeXml(meta.title)}</rdf:li></rdf:Alt></Iptc4xmpCore:AltTextAccessibility>
  </rdf:Description>
 </rdf:RDF>
</x:xmpmeta>
<?xpacket end="w"?>`;

  const jpg = await sharp(png).withExif(exif).withXmp(xmp).jpeg({ quality: 84, mozjpeg: true }).toBuffer();
  const webp = await sharp(png).withExif(exif).withXmp(xmp).webp({ quality: 82 }).toBuffer();
  return { jpg, webp };
}
