const assert = require("node:assert/strict");
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");
const { chromium } = require("playwright");

const root = path.resolve(__dirname, "../dist");
const output = path.resolve(__dirname, "../output/navbar");
const pages = {
  Home: "AgriTech and TimberTech marketplace",
  About: "A new company digitizing the poplar timber ecosystem",
  Platform: "One operating layer for marketplace participants",
  "How It Works": "Separate workflows for every participant",
  Marketplace: "Listings, rates, bids, bookings, and confirmed deals",
  Contact: "Start a business enquiry",
  Roles: "Purpose-built for every participant",
  Technology: "Modern, scalable product foundation",
  Ecosystem: "Connecting the timber supply chain",
  App: "The mobile app, presented with the same identity",
};
const extraPages = ["Roles", "Technology", "Ecosystem", "App"];
const logoRatio = 1297 / 1213;

function pngDimensions(file) {
  const image = fs.readFileSync(file);
  return { width: image.readUInt32BE(16), height: image.readUInt32BE(20) };
}

async function run() {
  const mime = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".ttf": "font/ttf" };
  assert.deepEqual(pngDimensions(path.join(root, "poptree-thumbnail.png")), { width: 1200, height: 630 }, "Share thumbnail has the expected social-card dimensions");
  const server = http.createServer((request, response) => {
    const pathname = decodeURIComponent(new URL(request.url, "http://localhost").pathname);
    const file = path.resolve(root, `.${pathname === "/" ? "/index.html" : pathname}`);
    if (!file.startsWith(root + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
      response.writeHead(404).end();
      return;
    }
    response.setHeader("Content-Type", mime[path.extname(file)] || "application/octet-stream");
    fs.createReadStream(file).pipe(response);
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  let browser;
  try {
    browser = await chromium.launch({ channel: "chrome", headless: true });
    const context = await browser.newContext({ deviceScaleFactor: 2 });
    const tab = await context.newPage();
    const errors = [];
    tab.on("pageerror", (error) => errors.push(error.message));
    const url = process.env.NAVBAR_URL || `http://127.0.0.1:${server.address().port}`;
    await tab.goto(url, { waitUntil: "networkidle" });
    await tab.locator(".company-logo img").waitFor();
    await tab.evaluate(() => document.fonts.ready);
    await tab.waitForFunction(() => [...document.fonts].some((font) => font.family === "PopWoodIonicons" && font.status === "loaded"));
    fs.mkdirSync(output, { recursive: true });

    const measure = () => tab.evaluate(() => {
      const header = document.querySelector(".company-header");
      const row = document.querySelector(".company-header-row");
      const logo = document.querySelector(".company-logo");
      const image = logo.querySelector("img");
      const toggle = document.querySelector(".company-menu-toggle");
      const nav = document.querySelector(".company-navigation");
      const rect = (element) => {
        const { x, y, width, height, right, bottom } = element.getBoundingClientRect();
        return { x, y, width, height, right, bottom };
      };
      const visible = [...nav.querySelectorAll("button, summary")].filter((el) => el.checkVisibility());
      return {
        header: rect(header), row: rect(row), logo: rect(logo), toggle: rect(toggle), nav: rect(nav),
        navVisible: nav.checkVisibility(),
        image: { loaded: image.complete, width: image.naturalWidth, height: image.naturalHeight },
        links: visible.map((el) => ({ text: el.textContent, ...rect(el) })),
        headerOverflow: header.scrollWidth > innerWidth,
        documentOverflow: document.documentElement.scrollWidth > innerWidth,
      };
    });

    for (const width of [320, 360, 390, 430, 600, 768, 820, 1024, 1119, 1120, 1280, 1440, 1920]) {
      await tab.setViewportSize({ width, height: 900 });
      await tab.getByRole("button", { name: "PopTree home", exact: true }).click();
      const small = width < 1120;
      const toggle = tab.locator(".company-menu-toggle");
      const nav = tab.locator(".company-navigation");
      const closed = await measure();
      assert(closed.header.height <= 122, `Header too tall at ${width}: ${closed.header.height}`);
      assert.equal(closed.header.y, 0);
      assert(!closed.headerOverflow && !closed.documentOverflow, `Overflow at ${width}`);
      assert((await tab.locator(".company-nav-link").first().evaluate((el) => getComputedStyle(el).fontFamily)).includes("sans-serif"), "Navigation uses the site's system font");
      assert(closed.image.loaded && closed.image.width === 1297 && closed.image.height === 1213, "Supplied PopTree logo loads without resampling");
      assert(Math.abs(closed.logo.width / closed.logo.height - logoRatio) < 0.01, "Logo proportions are preserved");
      assert.equal(await tab.locator('meta[property="og:site_name"]').getAttribute("content"), "PopTree");
      assert.equal(await tab.locator('meta[name="twitter:card"]').getAttribute("content"), "summary_large_image");
      assert.match(await tab.locator('meta[property="og:image"]').getAttribute("content"), /\/poptree-thumbnail\.png$/);
      assert.equal(await tab.locator('meta[property="og:image:width"]').getAttribute("content"), "1200");
      assert.equal(await tab.locator('meta[property="og:image:height"]').getAttribute("content"), "630");
      assert.match(await tab.locator('link[rel="icon"]').getAttribute("href"), /\/poptree-favicon\.png$/);
      if (small) {
        assert(!closed.navVisible, `Menu should start closed at ${width}`);
        assert(closed.logo.right + 12 <= closed.toggle.x, `Logo overlaps toggle at ${width}`);
        await toggle.click();
        const opened = await measure();
        assert.equal(opened.header.height, closed.header.height, "Menu must not stretch header");
        assert(opened.navVisible && opened.nav.bottom <= 900, "Menu stays in viewport");
        for (const link of opened.links) assert(link.x >= 0 && link.right <= width && link.height >= 44);
        if ([390, 768].includes(width)) await tab.screenshot({ path: path.join(output, `menu-${width}.png`) });
        await tab.keyboard.press("Escape");
        assert.equal(await toggle.getAttribute("aria-expanded"), "false");
        assert(await toggle.evaluate((el) => el === document.activeElement));
        await toggle.click();
        await tab.mouse.click(width - 2, 890);
        assert.equal(await toggle.getAttribute("aria-expanded"), "false", "Outside tap closes menu");
        await toggle.click();
        await toggle.click();
        assert.equal(await toggle.getAttribute("aria-expanded"), "false", "Toggle closes menu");
      } else {
        assert(closed.navVisible && closed.toggle.width === 0);
        assert(closed.logo.right + 24 <= closed.nav.x, `Desktop logo/link overlap at ${width}`);
        for (let i = 0; i < closed.links.length; i++) {
          assert(closed.links[i].right <= width, `Link outside viewport at ${width}`);
          if (i > 0) assert(closed.links[i - 1].right <= closed.links[i].x, "Desktop links overlap");
        }
      }

      for (const [name, heading] of Object.entries(pages)) {
        if (small) await toggle.click();
        if (extraPages.includes(name)) await nav.locator("summary").click();
        await nav.getByRole("button", { name, exact: true }).click();
        await tab.getByText(heading, { exact: true }).first().waitFor({ state: "visible" });
        assert.equal(await tab.title(), name === "Home" ? "PopTree | Buy & Sell Poplar Trees" : `PopTree | ${name}`);
        assert(!/PopWood/i.test(await tab.locator("body").innerText()), `No old visible branding on ${name}`);
        assert.equal(await nav.getByRole("button", { name, exact: true, includeHidden: true }).getAttribute("aria-current"), "page");
        if (small) assert.equal(await toggle.getAttribute("aria-expanded"), "false", "Navigation closes menu");
        const after = await measure();
        assert.equal(after.header.height, closed.header.height, `Header changed on ${name}`);
        assert(!after.headerOverflow && !after.documentOverflow, `Overflow on ${name} at ${width}`);
      }
      await tab.getByRole("button", { name: "PopTree home", exact: true }).click();
      if ([390, 768, 1440].includes(width)) await tab.screenshot({ path: path.join(output, `closed-${width}.png`) });
      console.log(`PASS ${width}px: all 10 pages, header ${closed.header.height.toFixed(1)}px, logo ${closed.logo.width}px`);
    }

    await tab.setViewportSize({ width: 390, height: 844 });
    await tab.locator(".company-menu-toggle").click();
    await tab.setViewportSize({ width: 1280, height: 900 });
    await tab.setViewportSize({ width: 390, height: 844 });
    assert.equal(await tab.locator(".company-menu-toggle").getAttribute("aria-expanded"), "false", "Breakpoint resize resets menu");
    await tab.setViewportSize({ width: 844, height: 390 });
    await tab.locator(".company-menu-toggle").click();
    await tab.locator(".company-nav-more summary").click();
    assert((await measure()).nav.bottom <= 390, "Landscape menu stays within screen");
    await tab.getByRole("navigation").getByRole("button", { name: "App", exact: true }).click();
    await tab.getByText(pages.App, { exact: true }).waitFor();
    await tab.mouse.move(500, 300);
    await tab.mouse.wheel(0, 700);
    assert.equal((await measure()).header.y, 0, "Header remains visible while scrolling");
    assert.deepEqual(errors, [], "No browser runtime errors");
    console.log("PASS breakpoint resize, landscape scrolling, sticky header, and runtime checks");
  } finally {
    if (browser) await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }
}
run().catch((error) => { console.error(error); process.exitCode = 1; });
