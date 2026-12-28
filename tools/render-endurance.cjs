// Run from the repo root with playwright-core and Chrome available locally.
const {chromium} = require('playwright-core');
const fs = require('node:fs/promises');

async function render() {
  const browser = await chromium.launch({channel:'chrome', args:['--enable-gpu']});
  try {
    const page = await browser.newPage();
    await page.addScriptTag({path:'endurance.js'});
    const data = await page.evaluate(() => {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 4096;
      const draw = window.createEndurance(canvas,true);
      if (!draw) throw Error('WebGL2 unavailable');
      draw({heading:-2.4, tilt:.25, roll:-.45, lightAngle:-1.1});
      const gl = canvas.getContext('webgl2');
      if (gl.drawingBufferWidth !== 4096 || gl.drawingBufferHeight !== 4096 ||
          gl.getError() !== gl.NO_ERROR) throw Error('Incomplete render');
      return canvas.toDataURL('image/webp',.94);
    });
    if (!data.startsWith('data:image/webp;base64,') || data.length < 100000) {
      throw Error('Check the render before replacing the homepage asset');
    }
    await fs.writeFile('endurance-flat.webp',Buffer.from(data.split(',')[1],'base64'));
  } finally {
    await browser.close();
  }
}
render().catch(error => {console.error(error); process.exitCode=1;});
