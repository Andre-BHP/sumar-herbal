/**
 * Lo que la persona hace antes de que React arranque no se pierde (en un celular lento es el primer segundo y medio). Va en el
 * HTML, dentro de <head>. Guarda el toque a un botón, el envío de un formulario y lo escrito en un campo; cuando React ya atiende
 * ese elemento (le cuelga `__reactProps…`) lo repite una sola vez y en el mismo orden. A los 12 s se olvida: una acción tan
 * tarde ya no se espera. Lo escrito se guarda aparte: React puede vaciar el campo al tomarlo. No toca lo que funciona sin React: enlaces, botones con popovertarget y formularios con action.
 * Los botones de la portada salen de HTML directo y nunca llevan `__reactProps`: ahí manda el aviso «sumar:listo» (Patio.tsx). En
 * Pages esos toques los guarda el cargador de scripts/demo-pages.mjs, que llega antes y los marca con preventDefault.
 * Segundo y medio después de que React toma la página, todo esto se quita.
 */
export const PRONTO = `(function(){var q=[],r=0,p=0,d=document,n=0;
function listo(x){if(p)return 1;for(var k in x)if(k.indexOf("__reactProps")===0)return 1;return 0}
function pon(x,f){for(var i=0;i<q.length;i++)if(q[i].x===x)return;q.push({x:x,f:f,t:Date.now(),v:0});r=r||setInterval(pasa,60)}
function pasa(){var a=q[0];if(!a){clearInterval(r);r=0}else if(!a.x.isConnected||Date.now()-a.t>12000)q.shift();else if(listo(a.x)&&a.v++){q.shift();a.f(a.x,a.w)}}
function campo(x,v){if(x.tagName==="SELECT"){x.value=v;return x.dispatchEvent(new Event("change",{bubbles:true}))}var c=x.tagName==="TEXTAREA"?HTMLTextAreaElement:HTMLInputElement;x.value="";Object.getOwnPropertyDescriptor(c.prototype,"value").set.call(x,v);x.dispatchEvent(new Event("input",{bubbles:true}))}
function solo(f){return f&&f.hasAttribute("action")}
function para(e){e.preventDefault();e.stopPropagation()}
d.addEventListener("click",function(e){var b=e.isTrusted&&!e.defaultPrevented&&e.target.closest&&e.target.closest("button:not([popovertarget])");if(b&&!listo(b)&&!(b.type==="submit"&&solo(b.form))){para(e);pon(b,function(x){x.click()})}},true);
d.addEventListener("submit",function(e){if(!listo(e.target)&&!solo(e.target)){para(e);pon(e.target,function(x){x.requestSubmit()})}},true);
function escribe(e){var x=e.target;if(e.isTrusted&&/^(INPUT|TEXTAREA|SELECT)$/.test(x.tagName)&&!/^(checkbox|radio|file)$/.test(x.type)&&!listo(x)){pon(x,campo);for(var i=0;i<q.length;i++)if(q[i].x===x)q[i].w=x.value}}
d.addEventListener("input",escribe,true);d.addEventListener("change",escribe,true);
addEventListener("sumar:listo",function(){p=1});
var m=setInterval(function(){if(++n>120||d.body&&listo(d.body)){clearInterval(m);setTimeout(function(){p=1},1500)}},250)})()`
