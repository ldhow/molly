/**
 * Draws every brand and UI image from code: the app icon, the Android adaptive
 * layers, splash, notification icon, favicon and the in-app icon set.
 *
 * The fish on the icon is baked by the same renderer the app uses, so the icon
 * can't drift away from the art. Run `yarn generate:brand`, then
 * `yarn generate:variant-icons` for the DEV/PREVIEW ribbons. Output is
 * committed; nothing here runs at build time.
 */
import fs from "node:fs";
import path from "node:path";
import sharp, { type Sharp } from "sharp";

import { bakeFish } from "@/shared/aquarium/fish/bake-fish";
import { standardTraits } from "@/shared/fish/catalog";

import { loadSkiaNode } from "./lib/skia-node";

const OUT = path.join(__dirname, "..", "assets", "images");
const ICONS = path.join(OUT, "icons");

const INK = "#0A2A35";

/** Baked fish, trimmed to its own silhouette. */
async function fishPng(): Promise<Buffer> {
  const Skia = await loadSkiaNode();
  const traits = { ...standardTraits("gold"), dorsal: "sailfin" as const };
  const baked = bakeFish(Skia, traits, "adult", 8);
  if (!baked) throw new Error("fish did not bake");
  return sharp(Buffer.from(baked.image.encodeToBytes())).trim().png().toBuffer();
}

function waterSvg(size: number): Buffer {
  const bubble = (x: number, y: number, r: number) =>
    `<circle cx="${x}" cy="${y}" r="${r}" fill="#EAFBF4" fill-opacity="0.16" stroke="#EAFBF4" stroke-opacity="0.75" stroke-width="7"/>
     <path d="M ${x - r * 0.5} ${y - r * 0.15} A ${r * 0.55} ${r * 0.55} 0 0 1 ${x - r * 0.05} ${y - r * 0.55}" fill="none" stroke="#FFFFFF" stroke-width="9" stroke-linecap="round"/>`;
  return Buffer.from(`<svg width="${size}" height="${size}" viewBox="0 0 1024 1024" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="w" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#4FC3BE"/><stop offset="0.5" stop-color="#1D8290"/><stop offset="1" stop-color="#0C4557"/>
      </linearGradient>
      <linearGradient id="ray" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#E9FFF4" stop-opacity="0.34"/><stop offset="1" stop-color="#E9FFF4" stop-opacity="0"/>
      </linearGradient>
    </defs>
    <rect width="1024" height="1024" fill="url(#w)"/>
    <path d="M 120 0 L 330 0 L 170 820 L -90 820 Z" fill="url(#ray)"/>
    <path d="M 520 0 L 640 0 L 620 700 L 420 700 Z" fill="url(#ray)"/>
    <path d="M 0 880 C 210 800 420 850 610 880 C 780 905 900 850 1024 830 L 1024 1024 L 0 1024 Z" fill="#E7C98F"/>
    <path d="M 0 880 C 210 800 420 850 610 880 C 780 905 900 850 1024 830" fill="none" stroke="#FFF0C9" stroke-width="12" stroke-opacity="0.8"/>
    ${bubble(806, 214, 46)}${bubble(716, 122, 26)}${bubble(880, 104, 20)}
  </svg>`);
}

async function placeFish(fish: Buffer, size: number, width: number, dx = 0, dy = 0) {
  const resized = await sharp(fish)
    .resize({ width: Math.round(width) })
    .png()
    .toBuffer();
  const meta = await sharp(resized).metadata();
  return {
    input: resized,
    left: Math.round((size - meta.width!) / 2 + dx),
    top: Math.round((size - meta.height!) / 2 + dy),
  };
}

const blank = (size: number) =>
  sharp({
    create: { width: size, height: size, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } },
  });

/** White fish, for places the OS tints itself. */
async function silhouette(fish: Buffer, size: number, width: number) {
  const { input, left, top } = await placeFish(fish, size, width);
  const alpha = await sharp(input).ensureAlpha().extractChannel(3).threshold(110).toBuffer();
  const meta = await sharp(input).metadata();
  const white = await sharp({
    create: { width: meta.width!, height: meta.height!, channels: 3, background: "#FFFFFF" },
  })
    .joinChannel(alpha)
    .png()
    .toBuffer();
  return blank(size).composite([{ input: white, left, top }]);
}

/**
 * In-app icons: one 24-unit grid, 2-unit round strokes, drawn in white and
 * tinted at runtime. `fill` parts are solid at reduced opacity to echo the
 * two-tone ink of the fish.
 */
const UI: Record<string, string> = {
  focus: `<circle cx="12" cy="13.2" r="7.8"/><path d="M12 9v4.4l2.8 1.8M9.6 2.6h4.8M18 6.2l1.4-1.4"/>`,
  tank: `<path d="M3.2 12c2.6-4.6 8.6-5.8 12.8-1.6l4.6-3.2c-.7 3.2-.7 6.4 0 9.6L16 13.6c-4.2 4.200-10.200 3-12.800-1.600Z"/><circle cx="7.600" cy="11.200" r="0.900" fill="#fff" stroke="none"/>`,
  stats: `<path d="M5 20v-6.500M12 20V5M19 20v-9.500" stroke-width="3.400"/>`,
  book: `<path d="M12 6.400C9.800 4.700 6.800 4.200 3.600 4.600v13.200c3.200-.4 6.200.1 8.400 1.800 2.200-1.700 5.200-2.200 8.400-1.800V4.600c-3.200-.4-6.200.1-8.400 1.800ZM12 6.400v13.200"/>`,
  settings: `<path d="M3.600 7.500h6.200M15.600 7.500h4.800M3.600 16.500h3.800M13.200 16.500h7.200" stroke-width="2.400"/><circle cx="12.700" cy="7.500" r="2.800"/><circle cx="10.300" cy="16.500" r="2.800"/>`,
  back: `<path d="M14.800 5 8 12l6.800 7" stroke-width="2.600"/>`,
  close: `<path d="m6 6 12 12M18 6 6 18" stroke-width="2.600"/>`,
  chevron: `<path d="m9.200 5 6.800 7-6.800 7" stroke-width="2.400"/>`,
  lock: `<rect x="5" y="10.600" width="14" height="9.600" rx="3"/><path d="M8.200 10.600V8a3.800 3.800 0 0 1 7.600 0v2.600"/>`,
  check: `<path d="m5 12.800 4.600 4.600L19.200 7" stroke-width="3"/>`,
  play: `<path d="M8 5.400v13.200c0 .8.900 1.300 1.600.8l9.600-6.600a1 1 0 0 0 0-1.600L9.600 4.600C8.900 4.100 8 4.600 8 5.400Z" fill="#fff"/>`,
  swap: `<path d="M4 8.400h14.500M14.500 4.200l4.200 4.200-4.200 4.200M20 16H5.500M9.500 11.800 5.300 16l4.200 4.200"/>`,
  bag: `<path d="M5 8.600h14l1 11.200H4L5 8.600Z"/><path d="M8.600 8.600V7a3.400 3.400 0 0 1 6.800 0v1.600"/>`,
  plant: `<path d="M12 21V9.500"/><path d="M12 13.500C7.500 13.500 5 11 4.600 6.400c4.600 0 7.200 2.500 7.400 7.100Z"/><path d="M12 10.500c0-4.200 2.400-6.800 7.200-7.200.2 4.700-2.400 7.200-7.200 7.200Z"/>`,
  flame: `<path d="M12.300 2.800c.6 3.600 5.900 5.600 5.900 11.200a6.200 6.200 0 0 1-12.400 0c0-2.600 1.300-4 2.600-5.400.3 1.500 1 2.300 1.900 2.700-.4-3.400.3-6.200 2-8.500Z"/>`,
  bell: `<path d="M6 16.500V11a6 6 0 0 1 12 0v5.500l1.600 1.500H4.400L6 16.500ZM10 20.800h4"/>`,
  shield: `<path d="M12 3 4.800 5.800v5.600c0 4.600 3 8 7.200 9.800 4.200-1.800 7.200-5.200 7.200-9.800V5.800L12 3Z"/><path d="m8.800 11.900 2.300 2.300 4.200-4.400"/>`,
  trash: `<path d="M4.600 6.800h14.800M9.400 6.600V4.200h5.200v2.400M6.400 7l.9 13h9.400l.9-13M10.300 11v5.200M13.700 11v5.200"/>`,
  star: `<path d="m12 3.200 2.700 5.600 6.100.8-4.500 4.200 1.200 6.100L12 16.900l-5.500 3 1.200-6.100-4.500-4.200 6.100-.8L12 3.200Z"/>`,
  mail: `<rect x="3.200" y="5.400" width="17.600" height="13.200" rx="2.600"/><path d="m4.200 7.200 7.800 6 7.800-6"/>`,
  gift: `<rect x="4.600" y="11" width="14.800" height="9.400" rx="1.600"/><path d="M3.400 7.400h17.200V11H3.400zM12 7.400v13M12 7.200C9 7.200 7.200 6 7.400 4.400 7.700 2.500 11 2.700 12 7.200c1-4.500 4.300-4.700 4.600-2.800.2 1.600-1.600 2.800-4.600 2.800Z"/>`,
  info: `<circle cx="12" cy="12" r="9"/><path d="M12 11v5.600M12 7.300v.2" stroke-width="2.600"/>`,
  bone: `<path d="M8.200 13.700a2.600 2.600 0 1 0-1.900 4.400 2.600 2.600 0 1 0 4.300-1.900l5.600-5.600a2.600 2.600 0 1 0 1.900-4.400 2.600 2.600 0 1 0-4.300 1.900l-5.600 5.600Z"/>`,
  flag: `<path d="M6 21V4M6 4.600c4-2 7.500 2 12.500 0v9.200c-5 2-8.500-2-12.500 0"/>`,
};

/** Drawn in colour, never tinted. */
const COIN = `<circle cx="12" cy="12.700" r="9.300" fill="#B9761C"/><circle cx="12" cy="11.600" r="9.300" fill="#FFC857"/><circle cx="12" cy="11.600" r="6.900" fill="none" stroke="#D9932B" stroke-width="1.300"/><path d="M7.700 11.700c1.700-2.600 4.700-3.100 6.900-.9l2.200-1.500c-.3 1.500-.3 3 0 4.500l-2.200-1.500c-2.200 2.200-5.200 1.900-6.900-.6Z" fill="#B9761C"/>`;

async function main() {
  fs.mkdirSync(ICONS, { recursive: true });
  const fish = await fishPng();

  const save = async (name: string, image: Sharp) => {
    await image.png({ compressionLevel: 9 }).toFile(path.join(OUT, name));
    console.log(`wrote ${name}`);
  };

  // iOS rejects icons with an alpha channel.
  await save(
    "icon.png",
    sharp(waterSvg(1024))
      .composite([await placeFish(fish, 1024, 850, -4, -20)])
      .flatten({ background: INK })
      .removeAlpha(),
  );
  await save("android-icon-background.png", sharp(waterSvg(1024)));
  // Launchers crop the foreground to the middle two thirds.
  await save(
    "android-icon-foreground.png",
    blank(1024).composite([await placeFish(fish, 1024, 590, 0, -10)]),
  );
  await save("android-icon-monochrome.png", await silhouette(fish, 1024, 590));
  await save("splash-icon.png", blank(900).composite([await placeFish(fish, 900, 860)]));
  await save("notification-icon.png", await silhouette(fish, 96, 92));
  await save(
    "favicon.png",
    sharp(await sharp(path.join(OUT, "icon.png")).toBuffer()).resize(256, 256),
  );

  const uiIcon = async (name: string, body: string, attrs: string) => {
    const svg = Buffer.from(
      `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" ${attrs}>${body}</svg>`,
    );
    await Promise.all(
      [1, 2, 3].map((scale) =>
        sharp(svg, { density: 72 * scale * 4 })
          .resize(24 * scale, 24 * scale)
          .png({ compressionLevel: 9 })
          .toFile(path.join(ICONS, `${name}${scale === 1 ? "" : `@${scale}x`}.png`)),
      ),
    );
  };
  const line = `fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"`;
  await Promise.all(Object.entries(UI).map(([name, body]) => uiIcon(name, body, line)));
  await uiIcon("coin", COIN, "");
  console.log(`wrote ${Object.keys(UI).length + 1} UI icons`);

  // A contact sheet for eyeballing the set, outside the repo's assets.
  const sheet = process.argv[2];
  if (sheet) {
    const names = [...Object.keys(UI), "coin"];
    await sharp({ create: { width: 8 * 90, height: 4 * 90, channels: 4, background: INK } })
      .composite(
        names.map((name, i) => ({
          input: path.join(ICONS, `${name}@3x.png`),
          left: (i % 8) * 90 + 9,
          top: Math.floor(i / 8) * 90 + 9,
        })),
      )
      .png()
      .toFile(sheet);
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
