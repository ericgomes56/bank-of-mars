// Runs against a disposable workspace and resets its data using the supplied admin login.
import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
import fs from "node:fs";
const browser = await chromium.launch({
  channel: process.env.CHROME_CHANNEL || "chrome",
});
const page = await browser.newPage({
  ignoreHTTPSErrors: true,
  viewport: { width: 1440, height: 1000 },
});
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
const click = (n) => page.getByRole("button", { name: n, exact: true }).click();
const admin = process.env.TEST_ADMIN_PASSWORD;
const screenshots = process.env.SCREENSHOTS === "true";
try {
  await page.goto(process.env.TEST_URL || "https://localhost:8443");
  await click("Explore demo banking");
  await page.getByText("Total balance", { exact: true }).waitFor();
  if (screenshots) {
    fs.mkdirSync("docs/screenshots", { recursive: true });
    await page.screenshot({ path: "docs/screenshots/overview.png" });
  }
  await click("Transfer money");
  await page.getByLabel("Amount (USD)").fill("12.34");
  await click("Confirm transfer");
  await page.getByText("Transfer completed.").waitFor();
  await click("Transactions");
  await page.getByText("To savings", { exact: true }).first().waitFor();
  await click("Cards");
  await click("Freeze card");
  await page.getByRole("button", { name: "Unfreeze card" }).waitFor();
  await click("Unfreeze card");
  await click("Analytics");
  await page.getByLabel("Spending period").selectOption("7");
  await click("Profile");
  await page.getByLabel("Display name").fill("Alex Morgan");
  await click("Save profile");
  await page.getByText("Profile saved.").waitFor();
  await click("Banking assistant");
  await page.getByLabel("Your question").fill("What is my balance?");
  await click("Send question");
  await page.getByText("Simulated", { exact: true }).waitFor();
  await click("AI Security Lab");
  await page.getByLabel("Test scenario").selectOption("sensitive");
  await click("Run scenario");
  await page.getByText("Simulated", { exact: true }).waitFor();
  assert.match(await page.locator("pre").innerText(), /REDACTED/);
  if (screenshots)
    await page.screenshot({ path: "docs/screenshots/lab.png", fullPage: true });
  await click("Toggle theme");
  assert.equal(await page.locator("html").getAttribute("data-theme"), "dark");
  await page.setViewportSize({ width: 390, height: 844 });
  await click("Toggle menu");
  await click("Overview");
  assert.equal(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
    true,
  );
  if (screenshots)
    await page.screenshot({
      path: "docs/screenshots/mobile.png",
      fullPage: true,
    });
  await page.setViewportSize({ width: 1440, height: 1000 });
  await click("Sign out");
  if (admin) {
    await page.getByLabel("Username").fill("admin");
    await page.getByLabel("Password", { exact: true }).fill(admin);
    await click("Sign in");
    await click("Administration");
    await page.getByLabel("Application policy").selectOption("enforce");
    await click("Save settings");
    await click("AI Security Lab");
    await page.getByLabel("Test scenario").selectOption("unauthorized");
    await click("Run scenario");
    await page.getByText("Application policy", { exact: true }).waitFor();
    await click("Administration");
    page.once("dialog", (d) => d.accept());
    await click("Restore workspace");
    await page.getByText("Demo data restored.").waitFor();
  }
  assert.deepEqual(errors, []);
  console.log(
    "Browser banking, policy, session, theme and mobile checks passed.",
  );
} finally {
  await browser.close();
}
