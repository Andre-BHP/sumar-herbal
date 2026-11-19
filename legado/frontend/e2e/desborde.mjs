import { chromium } from '@playwright/test';
const b = await chromium.launch({ channel: 'msedge' });
const p = await b.newPage({ viewport: { width: 360, height: 780 } });
await p.goto(process.argv[2], { waitUntil: 'networkidle' });
console.log(await p.evaluate(() => {
  const w = document.documentElement.clientWidth;
  return [...document.querySelectorAll('body *')].filter(e => e.getBoundingClientRect().right > w + 1)
    .map(e => `${e.tagName.toLowerCase()}.${String(e.className).slice(0,40)} right=${Math.round(e.getBoundingClientRect().right)}`).slice(0, 15).join('\n');
}));
await b.close();
