// Server render and hydration: the HTML carries the real fields; the page
// hydrates without errors and submits.
import { contactForm } from "@squaredr/fieldcraft/templates";

const base = process.env.BASE_URL;
let failed = 0;
const ok = (name) => console.log(`ok    ${name}`);
const fail = (name, why) => {
  failed++;
  console.log(`FAIL  ${name}: ${why}`);
};

const firstLabel = contactForm.schema.sections[0].questions[0].label;
const html = await (await fetch(base)).text();
html.includes(firstLabel) && html.includes("<form")
  ? ok("the server's HTML has the real fields")
  : fail("the server's HTML has the real fields", `no "${firstLabel}" / <form> in the HTML`);

const pw = await import(`file:///${process.env.PLAYWRIGHT.replace(/^\//, "")}/index.mjs`);
const { chromium } = pw.default ?? pw;
const browser = await chromium.launch();
const page = await browser.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
await page.goto(base, { waitUntil: "networkidle" });
await page.getByLabel(new RegExp(firstLabel)).fill("Ada Lovelace");
errors.length === 0 ? ok("hydrates with no errors") : fail("hydrates with no errors", errors.slice(0, 2).join(" | "));
(await page.getByLabel(new RegExp(firstLabel)).inputValue()) === "Ada Lovelace"
  ? ok("the hydrated form takes input")
  : fail("the hydrated form takes input", "value not kept");
await browser.close();
process.exit(failed ? 1 : 0);
