// Drives each page in a real browser. One line per page; exits 1 on any failure.
const pw = await import(`file:///${process.env.PLAYWRIGHT.replace(/^\//, "")}/index.mjs`);
const { chromium } = pw.default ?? pw;
const base = process.env.BASE_URL;
const browser = await chromium.launch();
let failed = 0;

async function page(name, steps) {
  const p = await browser.newPage();
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  try {
    await p.goto(`${base}/?form=${name}`, { waitUntil: "networkidle" });
    await steps(p);
    if (errors.length) throw new Error(`page errors: ${errors.slice(0, 3).join(" | ")}`);
    console.log(`ok    ${name}`);
  } catch (error) {
    failed++;
    console.log(`FAIL  ${name}: ${String(error.message ?? error).split("\n")[0]}`);
  } finally {
    await p.close();
  }
}

const result = (p) => p.locator("#result").textContent({ timeout: 5000 });

/** Fills what is on screen with plausible answers, then presses the main button, until done. */
async function fillAndSubmit(p, finalLabel = /Submit/) {
  for (let step = 0; step < 8; step++) {
    if (await p.locator("#result").count()) return;
    for (const input of await p.locator("form input[type=email]:visible").all()) await input.fill("ada@example.com");
    for (const input of await p.locator("form input[type=tel]:visible").all()) await input.fill("7700 900123");
    for (const input of await p.locator("form input[type=text]:visible, form input:not([type]):visible").all()) {
      if (!(await input.inputValue())) await input.fill("Test answer");
    }
    for (const area of await p.locator("form textarea:visible").all()) {
      await area.fill("A message long enough for any minimum length rule in a template.");
    }
    for (const group of await p.locator("form [role=radiogroup]:visible").all()) {
      await group.locator("[role=radio], input[type=radio]").first().click();
    }
    for (const box of await p.locator("form input[type=checkbox]:visible").all()) await box.check();
    // Dropdowns and comboboxes: open, take the first option.
    for (const combo of await p.locator("form [role=combobox]:visible").all()) {
      await combo.click();
      await p.locator("[role=option]").first().click();
    }
    const main = p.locator("form button[type=submit]").last();
    const label = (await main.textContent()) ?? "";
    await main.click();
    if (finalLabel.test(label)) await p.waitForTimeout(300);
  }
}

await page("template", async (p) => {
  await fillAndSubmit(p);
  if (!(await result(p))?.includes("Test answer")) throw new Error("no response");
});

await page("review", async (p) => {
  await p.getByLabel(/Full name/).fill("Ada");
  await p.getByRole("button", { name: "Next" }).click();
  await p.getByText("Express").click();
  await p.getByRole("button", { name: "Review answers" }).click();
  await p.getByRole("heading", { name: "Review your answers" }).waitFor();
  await p.getByRole("button", { name: "Submit" }).click();
  if (!(await result(p))?.includes("exp")) throw new Error("no response after review");
});

await page("address", async (p) => {
  await p.getByLabel("PIN code").fill("110001");
  await p.getByRole("combobox", { name: "State" }).filter({ hasText: "Delhi" }).waitFor({ timeout: 3000 });
});

await page("custom", async (p) => {
  await p.getByLabel(/Nickname/).fill("Ace");
  await p.getByRole("button", { name: "Absenden" }).click();
  if (!(await result(p))?.includes("Ace")) throw new Error("no response from the custom field");
});

await page("dialog", async (p) => {
  await p.getByRole("dialog", { name: "Quick add" }).waitFor();
  const focused = await p.evaluate(() => document.activeElement?.id);
  if (focused !== "nick") throw new Error(`focus on ${focused}, not the first field`);
});

await browser.close();
process.exit(failed ? 1 : 0);
