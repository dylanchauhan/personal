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
      const mask = document.createElement('canvas');
      mask.width = mask.height = 1024;
      const ctx = mask.getContext('2d');
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(canvas, 0, 0, 1024, 1024);
      ctx.globalCompositeOperation = 'source-in';
      ctx.fillStyle = 'white';
      ctx.fillRect(0, 0, 1024, 1024);
      return {ship:canvas.toDataURL('image/webp',.94), mask:mask.toDataURL('image/webp')};
    });
    if (!data.ship.startsWith('data:image/webp;base64,') || data.ship.length < 100000 || data.mask.length < 1000) {
      throw Error('Check the render before replacing the homepage asset');
    }
    await fs.writeFile('endurance-flat.webp',Buffer.from(data.ship.split(',')[1],'base64'));
    await fs.writeFile('endurance-mask.webp',Buffer.from(data.mask.split(',')[1],'base64'));
  } finally {
    await browser.close();
  }
}
render().catch(error => {console.error(error); process.exitCode=1;});
