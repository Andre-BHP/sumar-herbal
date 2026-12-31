import { createRequire } from 'node:module';import { pathToFileURL } from 'node:url';import path from 'node:path'
const { chromium } = createRequire(path.resolve('../../web/package.json'))('@playwright/test')
const b=await chromium.launch({channel:'msedge',headless:true}),p=await b.newPage({viewport:{width:1560,height:900}})
await p.goto(pathToFileURL(path.resolve('hoja.html')).href);await p.evaluate(()=>document.fonts.ready);await p.screenshot({path:'../../capturas/mano_sol_1.png',fullPage:true});await b.close()
