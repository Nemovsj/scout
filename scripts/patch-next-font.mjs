// Next 15.5.x crashes at build time when Google Fonts returns a font file URL
// without an extension (https://fonts.gstatic.com/l/font?kit=...). The payload
// is still woff2. This patch adds a woff2 fallback to the font loader.
// Upstream issue: vercel/next.js#99114 (fixed in Next 16.4.3).
import fs from "node:fs";
import path from "node:path";

const loader = path.join(
  process.cwd(),
  "node_modules/next/dist/compiled/@next/font/dist/google/loader.js",
);

if (!fs.existsSync(loader)) {
  console.log("next/font loader not found; patch skipped");
  process.exit(0);
}

const source = fs.readFileSync(loader, "utf8");
const broken = "/\\.(woff|woff2|eot|ttf|otf)$/.exec(googleFontFileUrl)[1]";
const fixed =
  "(/\\.(woff|woff2|eot|ttf|otf)$/.exec(googleFontFileUrl) || [null, 'woff2'])[1]";

if (source.includes(fixed)) {
  console.log("next/font loader already patched");
  process.exit(0);
}

if (!source.includes(broken)) {
  console.log("next/font loader changed; patch skipped");
  process.exit(0);
}

fs.writeFileSync(loader, source.replace(broken, fixed));
console.log("Patched next/font loader for extensionless Google Fonts URLs");
