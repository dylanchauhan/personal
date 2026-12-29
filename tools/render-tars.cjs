// Bake the standing pose using the same panel textures as the animated header.
const {chromium} = require('playwright-core');
const fs = require('node:fs/promises');

async function render() {
  const browser = await chromium.launch({channel:'chrome'});
  try {
    const page = await browser.newPage({reducedMotion:'reduce'});
    await page.setContent('<canvas id="tars-model" style="width:160px;height:160px"></canvas>');
    await page.addScriptTag({path:'tars.js'});
    await page.waitForFunction(() => document.querySelector('canvas').width >= 1200);
    for (const size of [192,32]) {
      const data = await page.evaluate(size => {
        const output = document.createElement('canvas');
        output.width = output.height = size;
        const ctx = output.getContext('2d');
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(document.querySelector('canvas'), 90, 90, 1020, 1020, 0, 0, size, size);
        return output.toDataURL();
      },size);
      const file = size === 32 ? 'favicon-32.png' : 'favicon.png';
      await fs.writeFile(file, Buffer.from(data.split(',')[1],'base64'));
    }
  } finally {
    await browser.close();
  }
}
render().catch(error => { console.error(error); process.exitCode=1; });
