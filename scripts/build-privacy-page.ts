/**
 * Writes `store/privacy-policy.html` from the text the app shows, so the page
 * the stores link to always says the same thing. Run `yarn build:privacy`,
 * then upload the file to any public web address.
 */
import fs from "node:fs";
import path from "node:path";

import { PRIVACY_SECTIONS, PRIVACY_UPDATED } from "@/features/settings/constants/privacy";

const contact = process.env.SUPPORT_EMAIL;
if (!contact) {
  console.warn("SUPPORT_EMAIL is not set. Both stores expect a contact on this page.");
}

const escape = (text: string) =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

const sections = [
  ...PRIVACY_SECTIONS,
  ...(contact ? [{ title: "Contact", body: `Questions about privacy: ${contact}` }] : []),
];

const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Molly privacy policy</title>
<style>
  body { margin: 0; background: #0a2430; color: #b3ccd0; font: 17px/1.6 system-ui, sans-serif; }
  main { max-width: 38rem; margin: 0 auto; padding: 3rem 1.25rem 5rem; }
  h1, h2 { color: #f6f1e3; line-height: 1.25; }
  h1 { font-size: 2rem; margin: 0; }
  h2 { font-size: 1.2rem; margin: 2rem 0 0.25rem; }
  p { margin: 0.25rem 0 0; }
</style>
</head>
<body>
<main>
<h1>Molly privacy policy</h1>
<p>Updated ${PRIVACY_UPDATED}</p>
${sections.map((s) => `<h2>${escape(s.title)}</h2>\n<p>${escape(s.body)}</p>`).join("\n")}
</main>
</body>
</html>
`;

const out = path.join(__dirname, "..", "store", "privacy-policy.html");
fs.writeFileSync(out, html);
console.log(`wrote ${path.relative(process.cwd(), out)}`);
