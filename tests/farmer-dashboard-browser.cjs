const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");
const { chromium } = require("playwright");
const root = path.resolve(process.argv[2] || "output/farmer-ui-2026-10-30");
const shots = path.join(root, "checks");
fs.mkdirSync(shots, { recursive: true });
const types = { ".js": "application/javascript", ".html": "text/html", ".css": "text/css", ".png": "image/png", ".ttf": "font/ttf" };
const server = http.createServer((req, res) => {
  const pathname = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
  let file = path.resolve(root, "." + pathname);
  if (file !== root && !file.startsWith(root + path.sep)) { res.writeHead(403); return res.end(); }
  if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(root, "index.html");
  res.setHeader("Content-Type", types[path.extname(file)] || "application/octet-stream");
  fs.createReadStream(file).pipe(res);
});

async function main() {
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  let browser;
  try {
    browser = await chromium.launch({ channel: "chrome", headless: true });
    for (const role of ["Farmer", "Contractor"]) {
      const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
      const errors = [];
      page.on("pageerror", (error) => errors.push(error.message));
      await page.route("https://**/*", (route) => route.abort());
      page.on("dialog", (dialog) => dialog.accept());
      await page.goto(`http://127.0.0.1:${server.address().port}/demo`);
      await page.getByText(role, { exact: true }).last().click();
      await page.getByText("Use demo number", { exact: true }).click();
      await page.getByRole("button", { name: "Continue with demo", exact: true }).click();
      await page.getByLabel("One-time password").fill("123456");
      await page.getByRole("button", { name: "Verify OTP", exact: true }).click();
      await page.getByText(`Demo access - ${role} - read-only`, { exact: true }).waitFor();
      const label = role === "Farmer" ? "My Booking" : "My Orders";
      await page.getByText(label, { exact: true }).scrollIntoViewIfNeeded();
      assert.equal(await page.getByText("My Bids", { exact: true }).count(), role === "Farmer" ? 0 : 1);
      assert.equal(await page.getByText(role === "Farmer" ? "My Orders" : "My Booking", { exact: true }).count(), 0);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
      await page.screenshot({ path: path.join(shots, `${role}-quick-actions.png`) });
      await page.getByText(label, { exact: true }).click();
      await page.getByText("All orders", { exact: true }).waitFor();
      await page.getByText(role === "Farmer" ? "My Booking" : "Orders & Bookings", { exact: true }).last().waitFor();
      await page.screenshot({ path: path.join(shots, `${role}-orders-header.png`) });
      if (role === "Farmer") {
        await page.getByRole("button", { name: "Go back", exact: true }).click();
        await page.getByText("Profile", { exact: true }).last().click();
        await page.getByText("Farmer Profile", { exact: true }).waitFor();
        assert.equal(await page.getByText("My Orders", { exact: true }).count(), 0);
        await page.getByText("My Bids", { exact: true }).waitFor();
        await page.getByText("My Booking", { exact: true }).last().click();
        await page.getByText("All orders", { exact: true }).waitFor();
        await page.getByText("My Booking", { exact: true }).last().waitFor();
      }
      assert.deepEqual(errors, []);
      await page.close();
    }
    console.log("PASS: Farmer Quick Actions, booking header and profile navigation; Contractor labels unchanged; no browser errors.");
  } finally { await browser?.close(); server.close(); }
}
main().catch((error) => { console.error(error); server.close(); process.exitCode = 1; });
