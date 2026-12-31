// node saca.mjs textos|laminas [lamina...]
import { createRequire } from 'node:module';import { pathToFileURL } from 'node:url';import path from 'node:path';import fs from 'node:fs'
const { chromium } = createRequire(path.resolve('../../web/package.json'))('@playwright/test')
const M={portada:[1440,900,1],portada_m:[390,844,2],producto:[1440,900,1],producto_m:[390,1110,2],panel:[1440,900,1],panel_m:[390,844,2]},[,,q,...l]=process.argv
const b=await chromium.launch({channel:'msedge',headless:true,args:['--allow-file-access-from-files']}),u=pathToFileURL(path.resolve('p.html')).href
for(const n of l.length?l:Object.keys(M)){const[w,h,d]=M[n],p=await b.newPage({viewport:{width:w,height:h},deviceScaleFactor:d});p.on('pageerror',e=>console.log('ERROR',e.message))
 await p.goto(`${u}?${n}${q=='textos'?'-bn':''}`);await p.waitForFunction(()=>window.listo);const t=await p.evaluate(()=>textos())
 fs.writeFileSync(`fondo/${n}.json`,JSON.stringify(t));await p.screenshot({path:q=='textos'?`fondo/${n}_bn.png`:`l_${n}.png`})
 if(q!='textos'){await p.evaluate(()=>document.body.classList.add('mide'));await p.screenshot({path:`fondo/${n}_mide.png`})}await p.close()}
await b.close()
