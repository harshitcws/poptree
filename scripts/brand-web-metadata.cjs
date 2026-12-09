const fs = require("node:fs/promises");
const path = require("node:path");

const siteName = "PopTree";
const title = "PopTree | Buy & Sell Poplar Trees";
const description = "PopTree is a digital marketplace for buying and selling poplar trees.";
const origin = process.env.WEBSITE_ORIGIN || "https://popwood-ai-sudhanshu.vercel.app";
const thumbnailFilename = "poptree-thumbnail.png";
const faviconFilename = "poptree-favicon.png";

async function main() {
  const outputDirectory = path.resolve(__dirname, "..", "dist");
  const projectRoot = path.resolve(__dirname, "..");
  const imagesDirectory = path.join(projectRoot, "assets", "images");
  await fs.copyFile(path.join(imagesDirectory, thumbnailFilename), path.join(outputDirectory, thumbnailFilename));
  await fs.copyFile(path.join(imagesDirectory, faviconFilename), path.join(outputDirectory, faviconFilename));

  const indexPath = path.join(outputDirectory, "index.html");
  let html = await fs.readFile(indexPath, "utf8");
  html = html
    .replace(/<title>[\s\S]*?<\/title>/i, `<title>${title}</title>`)
    .replace(/\s*<meta (?:property|name)="(?:og:[^"]+|twitter:[^"]+)"[^>]*>\s*/gi, "\n")
    .replace(/\s*<link\s+[^>]*rel=["'](?:shortcut\s+)?icon["'][^>]*>\s*/gi, "\n");

  const thumbnailUrl = new URL(`/${thumbnailFilename}`, origin).href;
  const socialMetadata = [
    `<link rel="icon" type="image/png" sizes="256x256" href="/${faviconFilename}" />`,
    `<meta property="og:title" content="${title}" />`,
    `<meta property="og:description" content="${description}" />`,
    `<meta property="og:site_name" content="${siteName}" />`,
    '<meta property="og:type" content="website" />',
    `<meta property="og:image" content="${thumbnailUrl}" />`,
    '<meta property="og:image:width" content="1200" />',
    '<meta property="og:image:height" content="630" />',
    '<meta property="og:image:type" content="image/png" />',
    `<meta property="og:image:alt" content="${siteName} - Buy & Sell Poplar Trees" />`,
    '<meta name="twitter:card" content="summary_large_image" />',
    `<meta name="twitter:title" content="${title}" />`,
    `<meta name="twitter:description" content="${description}" />`,
    `<meta name="twitter:image" content="${thumbnailUrl}" />`,
    `<meta name="twitter:image:alt" content="${siteName} - Buy & Sell Poplar Trees" />`,
  ].join("\n    ");

  if (!html.includes("</head>")) throw new Error("The web export is missing its document head.");
  html = html.replace("</head>", `    ${socialMetadata}\n  </head>`);
  await fs.writeFile(indexPath, html);
  // Physical route entries work on static hosts without a catch-all rewrite.
  for (const route of ["delete-account", ...(process.env.EXPO_PUBLIC_DEMO_MODE === "read-only" ? ["demo"] : [])]) {
    const directory = path.join(outputDirectory, route);
    await fs.mkdir(directory, { recursive: true });
    const page = route === "delete-account" ? html.replaceAll(title, "Delete your PopTree account | PopTree") : html;
    await fs.writeFile(path.join(directory, "index.html"), page);
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
