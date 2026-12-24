"use strict";
/* Outils communs : reconnaissance des couleurs */
window.TW=window.TW||{};
(function(){
 let probe;
 /* Transforme n’importe quelle couleur CSS (rouge, #f00, rgb(...)) en #rrggbb. Renvoie null si transparente ou inconnue. */
 TW.normColor=function(s){
  if(!s)return null;s=String(s).trim();
  if(!s||/^(transparent|inherit|initial|unset|currentcolor|windowtext|auto)$/i.test(s))return null;
  if(!probe){probe=document.createElement("span");probe.style.display="none";document.body.appendChild(probe)}
  probe.style.color="";probe.style.color=s;if(!probe.style.color)return null;
  const m=getComputedStyle(probe).color.match(/rgba?\(([^)]+)\)/);if(!m)return null;
  const p=m[1].split(/[ ,\/]+/).filter(Boolean).map(Number);
  if(p.length>3&&p[3]===0)return null;
  return "#"+p.slice(0,3).map(v=>Math.round(v).toString(16).padStart(2,"0")).join("");
 };
 /* Luminosité de 0 (noir) à 1 (blanc) */
 TW.lum=h=>{const v=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));return(0.2126*v[0]+0.7152*v[1]+0.0722*v[2])/255};
  /* Presque noir (inutile comme couleur de texte) et presque blanc (invisible sur page blanche) */
  TW.nearBlack=h=>Math.max(...[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)))<64;
  TW.nearWhite=h=>Math.min(...[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)))>238;
})();
