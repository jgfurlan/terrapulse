const puppeteer = require('puppeteer');
const path = require('path');

(async () => {
  const browser = await puppeteer.launch({ args: ['--no-sandbox', '--disable-setuid-sandbox'] });
  const page = await browser.newPage();
  
  // screenshot 1
  const url1 = 'file://' + path.resolve(__dirname, '../stitch/analytics_hub.html');
  await page.goto(url1, { waitUntil: 'networkidle0' });
  await page.setViewport({ width: 1280, height: 720 });
  await page.screenshot({ path: path.resolve(__dirname, '../assets/stitch_hub.png') });

  // screenshot 2
  const url2 = 'file://' + path.resolve(__dirname, '../stitch/spatial_transition.html');
  await page.goto(url2, { waitUntil: 'networkidle0' });
  await page.setViewport({ width: 1280, height: 720 });
  await page.screenshot({ path: path.resolve(__dirname, '../assets/stitch_transition.png') });

  await browser.close();
})();
