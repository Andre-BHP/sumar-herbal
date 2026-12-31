import {L} from './lugares.js'
export async function monta(c,P){const [p,bn]=location.search.slice(1).split('-');document.body.className=(p.endsWith('_m')?'m ':'')+(bn?'bn':'')
 const h=bn?L[c][p].map(([s,x,y,a,g=0])=>`<img class="x" src="../img/${s}-hd.webp" style="height:${a}px;left:${x}px;top:${y-a}px;transform:translateX(-50%) rotate(${g}deg)">`).join(''):`<img class="f" src="fondo/${c}_${p}.png">`
 document.body.innerHTML=h+P[p]();await document.fonts.ready;await Promise.all([...document.images].map(i=>i.decode().catch(()=>0)));window.listo=true}
export const logo=(t=44)=>`<img src="../img/logo-384.webp" style="width:${t}px;height:${t}px;background:#fffdf8;padding:3px">`
export const o=(x,y,w,h,e='')=>`<div class="o" style="left:${x}px;top:${y}px;${w?`width:${w}px;`:''}${e}">${h}</div>`
