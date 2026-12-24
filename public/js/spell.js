"use strict";
/* Orthographe : les mots inconnus sont mis en rouge à l’écran, jamais dans le fichier */
(function(){
 const ed=document.getElementById("ed"),box=document.getElementById("spell");
 if(!window.CSS||!CSS.highlights){box.parentNode.hidden=true;return}
 let dico=null,timer;
 const known=w=>w==="aujourd'hui"||dico.has(w)||w.split("-").every(p=>dico.has(p));
 function ok(word){let w=word.toLowerCase().replace(/’/g,"'");
  if(known(w))return true;
  w=w.replace(/^(l|d|j|n|s|c|m|t|qu|jusqu|lorsqu|puisqu)'/,"");
  return w.length<2||known(w)}
 function check(){CSS.highlights.delete("faute");if(!dico||!box.checked)return;
  const h=new Highlight(),walk=document.createTreeWalker(ed,NodeFilter.SHOW_TEXT);let n;
  while(n=walk.nextNode()){if(n.parentElement.closest(".pb"))continue;
   for(const m of n.data.matchAll(/\p{L}+(?:['’\-]\p{L}+)*/gu)){const w=m[0];
    /* Les mots avec majuscule (noms, lieux, sigles) sont ignorés */
    const cap=w[0]!==w[0].toLowerCase(),start=/(^|[.!?…]\s+)$/.test(n.data.slice(0,m.index))&&!n.previousSibling;
    if((cap&&(!start||w===w.toUpperCase()))||ok(w))continue;
    const r=document.createRange();r.setStart(n,m.index);r.setEnd(n,m.index+w.length);h.add(r)}}
  CSS.highlights.set("faute",h)}
 /* Propositions de correction pour le mot touché */
 const ABC="abcdefghijklmnopqrstuvwxyzàâçéèêëîïôùûüœ'-";
 const bare=w=>w.normalize("NFD").replace(/\p{M}/gu,"");
 function edits(w){const o=new Set();for(let i=0;i<=w.length;i++){const a=w.slice(0,i),b=w.slice(i);
   if(b)o.add(a+b.slice(1));if(b.length>1)o.add(a+b[1]+b[0]+b.slice(2));
   for(const c of ABC){o.add(a+c+b);if(b)o.add(a+c+b.slice(1))}}return o}
 function suggest(word){
  const all=word.replace(/’/g,"'"),pre=(all.match(/^(l|d|j|n|s|c|m|t|qu|jusqu|lorsqu|puisqu)'/i)||[""])[0],w=all.slice(pre.length).toLowerCase();
  const near=edits(w);let list=[...near].filter(x=>dico.has(x));
  if(!list.length&&w.length<=12){const far=new Set();near.forEach(a=>edits(a).forEach(x=>{if(dico.has(x))far.add(x)}));list=[...far]}
  const score=x=>(bare(x)===bare(w)?0:10)+(x[0]===w[0]?0:3)+(x.slice(-1)===w.slice(-1)?0:1)+Math.abs(x.length-w.length);
  return list.filter(x=>x.length>1).sort((a,b)=>score(a)-score(b)).slice(0,5).map(x=>{const r=pre+x;return word[0]!==word[0].toLowerCase()?r[0].toUpperCase()+r.slice(1):r})}
 const bar=document.getElementById("sug"),hide=()=>{bar.hidden=true;bar.textContent=""};
 ed.addEventListener("click",()=>{hide();const s=getSelection(),hl=CSS.highlights.get("faute");if(!hl||!s.isCollapsed)return;
  const r=[...hl].find(x=>x.startContainer===s.anchorNode&&s.anchorOffset>=x.startOffset&&s.anchorOffset<=x.endOffset);if(!r)return;
  const word=r.toString(),list=suggest(word),label=document.createElement("span");
  label.textContent=list.length?"Corriger « "+word+" » :":"Aucune proposition pour « "+word+" »";bar.appendChild(label);
  list.forEach(t=>{const b=document.createElement("button");b.type="button";b.textContent=t;
   b.addEventListener("pointerdown",e=>e.preventDefault());
   b.addEventListener("click",()=>{if(r.toString()===word){ed.focus();s.removeAllRanges();s.addRange(r);document.execCommand("insertText",false,t)}hide()});bar.appendChild(b)});
  bar.hidden=false});
 ed.addEventListener("input",hide);
 const later=()=>{clearTimeout(timer);timer=setTimeout(check,400)};
 new MutationObserver(later).observe(ed,{subtree:true,childList:true,characterData:true});
 box.addEventListener("change",check);
 const s=document.createElement("script");s.src="vendor/mots-fr.js";
 s.onload=()=>{dico=new Set(window.TW_MOTS.split(" "));window.TW_MOTS=null;ed.spellcheck=false;check()};
 document.body.appendChild(s);
})();
