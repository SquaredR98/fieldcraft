// Screenshots of Present mode at exact pixel sizes.
//   node scripts/shoot.mjs <scenario> <step> [format...]
// Needs the Lab dev server running (pnpm dev). Writes shots/<scenario>-<step>-<format>.png
import { mkdirSync } from "node:fs";
import { chromium } from "playwright";

const FORMATS = {
  "16x9": [1920, 1080],
  "1x1": [1080, 1080],
  "4x5": [1080, 1350],
  "9x16": [1080, 1920],
};

const [scenario = "smoke-conversational-basics", step = "0", ...requested] = process.argv.slice(2);
const formats = requested.length > 0 ? requested : Object.keys(FORMATS);
const base = process.env.LAB_URL ?? "http://127.0.0.1:4040";

mkdirSync("shots", { recursive: true });
const browser = await chromium.launch();
try {
  for (const format of formats) {
    const [width, height] = FORMATS[format];
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
    const query = new URLSearchParams({ present: "1", format, scenario, step });
    await page.goto(`${base}/?${query}`);
    await page.waitForSelector("[data-present-ready]");
    await page.evaluate(() => document.fonts.ready);
    const path = `shots/${scenario}-${step}-${format}.png`;
    await page.screenshot({ path });
    console.log(path);
    await page.close();
  }
} finally {
  await browser.close();
}
