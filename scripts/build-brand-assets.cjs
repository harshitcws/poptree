const fs = require("node:fs/promises");
const path = require("node:path");
const { generateImageAsync, generateImageBackgroundAsync, compositeImagesAsync } = require("@expo/image-utils");
const Jimp = require("jimp-compact");

// Keep the supplied master unchanged; only resize and pad build assets.
async function main() {
  const projectRoot = path.resolve(__dirname, "..");
  const directory = path.join(projectRoot, "assets/images");
  const src = path.join(directory, "PopTree_logo.png");
  const variants = [
    ["poptree-icon.png", 1024, 80],
    ["poptree-adaptive-icon.png", 1024, 256],
    ["poptree-splash.png", 1024, 80],
    ["poptree-favicon.png", 256, 12],
  ];
  for (const [name, size, padding] of variants) {
    const { source: foreground } = await generateImageAsync({ projectRoot }, {
      src, name, width: size - padding * 2, height: size - padding * 2,
      resizeMode: "contain", backgroundColor: "#ffffff", removeTransparency: true,
    });
    const background = await generateImageBackgroundAsync({
      width: size, height: size, backgroundColor: "#ffffff", resizeMode: "contain",
    });
    const source = await compositeImagesAsync({ foreground, background, x: padding, y: padding });
    await fs.writeFile(path.join(directory, name), source);
    console.log(`${name}: ${size} x ${size}`);
  }

  // Jimp is used here because Expo's fallback background generator is square-only.
  const shareLogo = await Jimp.read(src);
  shareLogo.contain(960, 570, Jimp.HORIZONTAL_ALIGN_CENTER | Jimp.VERTICAL_ALIGN_MIDDLE);
  const shareThumbnail = new Jimp(1200, 630, "#ffffff");
  shareThumbnail.composite(shareLogo, 120, 30);
  await fs.writeFile(path.join(directory, "poptree-thumbnail.png"), await shareThumbnail.getBufferAsync(Jimp.MIME_PNG));
  console.log("poptree-thumbnail.png: 1200 x 630");

  // Retain legacy filenames for any external references, with the new artwork.
  for (const name of ["Logo.png", "loginLogo.png", "popwood-logo-hd.png"]) {
    await fs.copyFile(src, path.join(directory, name));
  }
  await fs.copyFile(path.join(directory, "poptree-icon.png"), path.join(directory, "favicon.png"));
  await fs.copyFile(path.join(directory, "poptree-splash.png"), path.join(directory, "splash.png"));
}

main().catch((error) => { console.error(error); process.exitCode = 1; });
