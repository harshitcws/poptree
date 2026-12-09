const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");
const { chromium } = require("playwright");
const root = path.resolve(__dirname, "../output/account-preview-2026-10-29");
const shots = path.resolve(__dirname, "../output/account-checks-2026-10-29");
fs.mkdirSync(shots, { recursive: true });
const mime = { ".js": "application/javascript", ".css": "text/css", ".png": "image/png", ".ttf": "font/ttf", ".html": "text/html" };
const server = http.createServer((req, res) => {
  const pathname = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
  let file = path.resolve(root, "." + pathname);
  if (file !== root && !file.startsWith(root + path.sep)) { res.writeHead(403); return res.end(); }
  if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(root, "index.html");
  res.setHeader("Content-Type", mime[path.extname(file)] || "application/octet-stream");
  fs.createReadStream(file).pipe(res);
});
async function main() {
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    for (const viewport of [{ width: 390, height: 844 }, { width: 1440, height: 1000 }]) {
      const page = await browser.newPage({ viewport });
      const errors = []; page.on("pageerror", (error) => errors.push(error.message));
      await page.route("https://accounts.poptree.test/policy", (route) => route.fulfill({ contentType: "application/json", headers: { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "Content-Type", "Access-Control-Allow-Methods": "GET, OPTIONS" }, body: JSON.stringify({
        version: "browser-test-only", supportEmail: "support@example.test", processingDays: 7,
        businessRetentionDays: 30, receiptRetentionDays: 7, backupRetentionDays: 7,
      }) }));
      await page.goto(`${base}/delete-account`);
      await page.getByText("Verify account ownership", { exact: true }).waitFor().catch(async (error) => {
        console.error("Page errors:", errors, "Visible page:", await page.locator("body").innerText()); throw error;
      });
      assert.equal(await page.getByLabel("Account mobile number").count(), 1);
      assert.ok(await page.locator('img').evaluateAll((images) => images.every((img) => img.complete && img.naturalWidth > 0)));
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
      await page.screenshot({ path: path.join(shots, `deletion-${viewport.width}.png`), fullPage: true });
      await page.getByLabel("Account mobile number").fill("123");
      await page.getByRole("button", { name: "Send verification code" }).click();
      await page.getByText("Enter a valid Indian mobile number.", { exact: true }).waitFor();
      await page.getByLabel("Account mobile number").fill("9999999999");
      await page.getByRole("button", { name: "Send verification code" }).click();
      await page.getByText("Demo credentials cannot request account deletion.", { exact: true }).waitFor();
      await page.screenshot({ path: path.join(shots, `deletion-form-${viewport.width}.png`), fullPage: true });
      assert.deepEqual(errors, []);
      await page.close();
    }
    for (const role of ["Farmer", "Contractor", "Aadti", "Nursery", "Transporter"]) {
      const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
      const errors = []; const identityCalls = [];
      page.on("pageerror", (error) => errors.push(error.message));
      await page.route("https://**/*", (route) => {
        if (/identitytoolkit|firestore.googleapis|securetoken.googleapis/.test(route.request().url())) identityCalls.push(route.request().url().split("?")[0]);
        return route.abort();
      });
      page.on("dialog", (dialog) => dialog.accept());
      await page.goto(`${base}/demo`);
      await page.getByText(role, { exact: true }).last().click();
      await page.getByText("Use demo number", { exact: true }).click();
      await page.getByRole("button", { name: "Continue with demo", exact: true }).click();
      await page.getByLabel("One-time password").fill("111111");
      await page.getByRole("button", { name: "Verify OTP", exact: true }).click();
      assert.equal(await page.getByLabel("One-time password").count(), 1);
      await page.getByLabel("One-time password").fill("123456");
      await page.getByRole("button", { name: "Verify OTP", exact: true }).click();
      await page.getByText(`Demo access - ${role} - read-only`, { exact: true }).waitFor();
      await page.screenshot({ path: path.join(shots, `demo-${role}.png`), fullPage: true });
      assert.deepEqual(identityCalls, [], "Demo flow must not contact Firebase Auth/Firestore");
      assert.deepEqual(errors, []);
      await page.close();
    }
    console.log("PASS: public deletion page at 390/1440px; all five demo role flows; no Firebase Auth/Firestore requests.");
  } finally { await browser.close(); server.close(); }
}
main().catch((error) => { console.error(error); server.close(); process.exitCode = 1; });
