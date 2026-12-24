"use strict";
/* Interface : éditeur, barre d’outils, téléchargement, installation */

const $=id=>document.getElementById(id),ed=$("ed");
const msg=(t,c)=>{$("msg").textContent=t;$("msg").className=c||""};
let baseFont="Arial",baseSize=12,saved=null;
try{document.execCommand("defaultParagraphSeparator",false,"div")}catch(e){}

/* Icônes d’alignement */
const AL={left:[[2,14],[2,10],[2,14],[2,9]],center:[[2,14],[4,12],[2,14],[5,11]],right:[[2,14],[6,14],[2,14],[7,14]],justify:[[2,14],[2,14],[2,14],[2,14]]};
const ALN={left:"Aligner à gauche",center:"Centrer",right:"Aligner à droite",justify:"Justifier"};
const CM={left:"justifyLeft",center:"justifyCenter",right:"justifyRight",justify:"justifyFull"};
for(const k in AL){const b=document.createElement("button");b.type="button";b.dataset.c=CM[k];b.title=ALN[k];b.setAttribute("aria-label",ALN[k]);
 b.innerHTML='<svg viewBox="0 0 16 16">'+AL[k].map((l,i)=>'<line x1="'+l[0]+'" x2="'+l[1]+'" y1="'+(3+i*3.4)+'" y2="'+(3+i*3.4)+'"/>').join("")+'</svg>';$("al").appendChild(b)}

/* Sélection mémorisée (les menus la font perdre) */
document.addEventListener("selectionchange",()=>{const s=getSelection();if(s.rangeCount&&ed.contains(s.anchorNode))saved=s.getRangeAt(0).cloneRange()});
function restore(){ed.focus();if(saved){const s=getSelection();s.removeAllRanges();s.addRange(saved)}}
function exec(c,v,css){restore();document.execCommand("styleWithCSS",false,!!css);document.execCommand(c,false,v||null);upd()}
const hasSel=()=>saved&&!saved.collapsed&&ed.contains(saved.commonAncestorContainer);
function setFont(f){if(!hasSel()){baseFont=f;ed.style.fontFamily='"'+f+'",sans-serif';return}exec("fontName",f)}
function setSize(pt){if(!hasSel()){baseSize=pt;ed.style.fontSize=pt+"pt";return}
 restore();document.execCommand("styleWithCSS",false,false);document.execCommand("fontSize",false,"7");
 ed.querySelectorAll('font[size="7"]').forEach(f=>{const s=document.createElement("span");s.style.fontSize=pt+"pt";while(f.firstChild)s.appendChild(f.firstChild);f.replaceWith(s)});upd()}
const tb=$("tb");
tb.addEventListener("pointerdown",e=>{if(e.target.closest("button"))e.preventDefault()});
const TABLE3='<table><tbody>'+('<tr>'+'<td><br></td>'.repeat(3)+'</tr>').repeat(3)+'</tbody></table><div><br></div>';
tb.addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;
 if(b.id==="pb"){restore();document.execCommand("insertHTML",false,'<div class="pb" contenteditable="false">Saut de page</div><div><br></div>');upd();return}
 if(b.id==="tbl"){restore();document.execCommand("insertHTML",false,TABLE3);upd();return}
 if(b.dataset.c)exec(b.dataset.c)});
$("fc").addEventListener("change",e=>{exec("foreColor",e.target.value);$("fcb").style.borderBottomColor=e.target.value});
$("hc").addEventListener("change",e=>{exec("hiliteColor",e.target.value,true);$("hcb").style.borderBottomColor=e.target.value});
$("font").addEventListener("change",e=>setFont(e.target.value));
$("size").addEventListener("change",e=>setSize(+e.target.value));
$("blk").addEventListener("change",e=>{exec("formatBlock","<"+e.target.value+">")});
ed.style.fontFamily='"Arial",sans-serif';

/* Collage : on garde la mise en forme utile (gras, tableaux, couleurs…) */
const esc=t=>t.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
ed.addEventListener("paste",e=>{
 e.preventDefault();
 const cd=e.clipboardData||window.clipboardData,html=cd.getData("text/html"),txt=cd.getData("text/plain").replace(/\r/g,"");
 let h="";
 if(html){try{h=TW.cleanHtml(html)}catch(err){console.error(err);h=""}}
 if(!h.replace(/<[^>]*>/g,"").trim()&&!/<table/.test(h))
  h=txt.split("\n").map(l=>"<div>"+(l?esc(l):"<br>")+"</div>").join("");
 document.execCommand("insertHTML",false,h);upd()});
function upd(){if(!ed.querySelector(".pb")&&!ed.innerText.trim()&&!ed.querySelector("ul,ol"))ed.innerHTML="";
 const n=(ed.innerText.trim().match(/\S+/g)||[]).length;$("count").textContent=n+(n>1?" mots":" mot")}
ed.addEventListener("input",upd);


/* Téléchargement */
function saveBlob(blob,fn){
 const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=fn;
 document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),10000)}
$("go").addEventListener("click",async()=>{
 const blocks=TW.readBlocks(ed);
 if(!blocks.length){msg("Écris ou colle d’abord un texte.","err");return}
 const fmt=document.querySelector("input[name=fmt]:checked").value;
 const o={blocks,font:baseFont,size:baseSize,page:$("page").value,land:$("orient").value==="l",margin:+$("marg").value,head:$("head").value.trim(),foot:$("foot").value.trim(),num:$("num").checked};
 const name=($("fname").value.trim()||"document").replace(/[\\/:*?"<>|]+/g,"").slice(0,80)||"document";
 const btn=$("go");btn.disabled=true;msg("Création du fichier…");
 try{
  const blob=fmt==="pdf"?TW.buildPdf(o):await TW.buildDocx(o),fn=name+"."+fmt;
  saveBlob(blob,fn);msg("Fichier prêt : "+fn,"ok");
 }catch(e){console.error(e);msg("Impossible de créer le fichier. Réessaie.","err")}
 finally{btn.disabled=false}
});

/* Application installable (PWA) */
let installEvt=null;
window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();installEvt=e;$("install").hidden=false});
$("install").addEventListener("click",async()=>{if(!installEvt)return;installEvt.prompt();await installEvt.userChoice;installEvt=null;$("install").hidden=true});
window.addEventListener("appinstalled",()=>{$("install").hidden=true});
/* Le mode hors ligne est géré par l’application (src/lib/register-sw.ts). */

/* Lignes et colonnes du tableau où se trouve le curseur */
$("tools").addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;
 if(b.id==="clear"){if(confirm("Effacer tout le texte ?")){ed.innerHTML="";upd();save();msg("")}return}
 let n=saved&&saved.startContainer;while(n&&n!==ed&&!/^(TD|TH)$/.test(n.nodeName))n=n.parentNode;
 if(!n||n===ed||!ed.contains(n)){msg("Touche d’abord une case du tableau.","err");return}
 const tr=n.parentNode,t=tr.closest("table"),i=n.cellIndex,a=b.dataset.t;
 const blank=c=>{const d=c.cloneNode(false);d.removeAttribute("colspan");d.removeAttribute("rowspan");d.innerHTML="<br>";return d};
 if(a==="row+"){const r=document.createElement("tr");[...tr.cells].forEach(c=>r.appendChild(blank(c)));tr.after(r)}
 else if(a==="col+")[...t.rows].forEach(r=>{const c=r.cells[Math.min(i,r.cells.length-1)];if(c)c.after(blank(c))});
 else if(a==="row-")tr.remove();
 else [...t.rows].forEach(r=>{if(r.cells[i])r.deleteCell(i)});
 if(![...t.rows].some(r=>r.cells.length))t.remove();saved=null;msg("");upd();save()});

/* Brouillon : le texte reste sur l’appareil, même si la page est fermée */
function save(){try{localStorage.setItem("brouillon",JSON.stringify({h:ed.innerHTML,f:baseFont,s:baseSize}))}catch(e){msg("Brouillon non enregistré : télécharge ton fichier avant de fermer.","err")}}
try{const d=JSON.parse(localStorage.getItem("brouillon"));if(d){ed.innerHTML=d.h;baseFont=d.f;baseSize=d.s;$("font").value=d.f;$("size").value=d.s;
 ed.style.fontFamily='"'+d.f+'",sans-serif';ed.style.fontSize=d.s+"pt";upd()}}catch(e){}
ed.addEventListener("input",save);
["font","size"].forEach(id=>$(id).addEventListener("change",save));

/* Styles de liste comme dans Word */
$("ls").addEventListener("change",e=>{const v=e.target.value;e.target.value="";if(!v)return;
 const tag=/^(disc|circle|square|dash)$/.test(v)?"UL":"OL";restore();
 const find=()=>{let n=getSelection().anchorNode;while(n&&n!==ed&&!/^(UL|OL)$/.test(n.nodeName))n=n.parentNode;return n&&n!==ed&&ed.contains(n)?n:null};
 let l=find();if(!l){document.execCommand(tag==="UL"?"insertUnorderedList":"insertOrderedList");l=find()}
 if(!l)return;
 if(l.tagName!==tag){const x=document.createElement(tag);while(l.firstChild)x.appendChild(l.firstChild);l.replaceWith(x);l=x;
  const r=document.createRange();r.selectNodeContents(x.lastElementChild||x);r.collapse(false);getSelection().removeAllRanges();getSelection().addRange(r)}
 l.style.listStyleType=v;upd();save()});

/* Interligne et retraits des paragraphes sélectionnés */
function paragraphs(){restore();const Q="div:not(.pb),p,h1,h2,li";
 let s=getSelection();if(!s.rangeCount)return[];
 const inBlock=()=>{let n=s.anchorNode;if(n&&n.nodeType===3)n=n.parentNode;const b=n&&n.closest(Q);return b&&b!==ed&&ed.contains(b)};
 if(!inBlock()){document.execCommand("formatBlock",false,"<div>");s=getSelection()}
 const r=s.getRangeAt(0);return[...ed.querySelectorAll(Q)].filter(b=>r.intersectsNode(b)&&!b.querySelector(Q+",table,ul,ol"))}
function layout(f){const l=paragraphs();if(!l.length){msg("Touche d’abord un paragraphe.","err");return}l.forEach(f);msg("");save()}
$("lh").addEventListener("change",e=>{const v=e.target.value;e.target.value="";if(v)layout(b=>b.style.lineHeight=v)});
$("para").addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;const a=b.dataset.p;
 layout(p=>{if(a==="1"){p.style.textIndent=p.style.textIndent?"":"36pt";return}
  const v=Math.max(0,Math.min(216,(parseFloat(p.style.marginLeft)||0)+(a==="+"?36:-36)));p.style.marginLeft=v?v+"pt":""})});

/* En-tête et pied de page, mémorisés sur l’appareil */
["head","foot"].forEach(id=>{try{$(id).value=localStorage.getItem(id)||""}catch(e){}
 $(id).addEventListener("input",()=>{try{localStorage.setItem(id,$(id).value)}catch(e){}})});

/* Rechercher et remplacer, même si le mot a plusieurs mises en forme */
function matches(q){const out=[],w=document.createTreeWalker(ed,NodeFilter.SHOW_TEXT),groups=new Map();let n;
 while(n=w.nextNode()){const el=n.parentElement;if(el.closest(".pb"))continue;const b=el.closest("div,p,li,td,th,h1,h2")||ed;(groups.get(b)||groups.set(b,[]).get(b)).push(n)}
 q=q.toLowerCase();
 groups.forEach(nodes=>{const t=nodes.map(x=>x.data).join("").toLowerCase().replace(/\u00a0/g," ");
  const at=(pos,end)=>{for(const x of nodes){if(pos<x.length||(end&&pos===x.length))return[x,pos];pos-=x.length}};
  for(let i=t.indexOf(q);i>=0;i=t.indexOf(q,i+q.length)){const r=document.createRange();r.setStart(...at(i));r.setEnd(...at(i+q.length,true));out.push(r)}});
 return out.sort((a,b)=>a.compareBoundaryPoints(Range.START_TO_START,b))}
function pick(r){ed.focus();const s=getSelection();s.removeAllRanges();s.addRange(r);saved=r.cloneRange();r.startContainer.parentElement.scrollIntoView({block:"nearest"})}
const put=t=>{t?document.execCommand("insertText",false,t):document.execCommand("delete")};
$("find").addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;const q=$("q").value,t=$("rp").value,a=b.dataset.f;
 if(!q){msg("Écris le mot à rechercher.","err");return}
 let l=matches(q);if(!l.length){msg("Aucun résultat.","err");return}
 if(a==="all"){for(let i=l.length-1;i>=0;i--){const r=matches(q)[i];if(r){pick(r);put(t)}}msg(l.length+" remplacement(s).","ok");upd();save();return}
 if(a==="one"&&saved&&saved.toString().toLowerCase()===q.toLowerCase()){pick(saved);put(t);upd();save();l=matches(q)}
 const next=l.find(r=>!saved||r.compareBoundaryPoints(Range.END_TO_START,saved)>=0)||l[0];
 if(next){pick(next);msg(l.length+" résultat(s).","ok")}else msg("Remplacé.","ok")});

/* Couleur et bordures de la case où se trouve le curseur (ou des cases sélectionnées) */
function cells(f){const s=saved;const l=s?[...ed.querySelectorAll("td,th")].filter(c=>s.intersectsNode(c)):[];
 if(!l.length){msg("Touche d’abord une case du tableau.","err");return}l.forEach(f);msg("");save()}
$("cbg").addEventListener("change",e=>cells(c=>c.style.backgroundColor=e.target.value));
$("bd").addEventListener("change",e=>{const v=e.target.value;e.target.value="";if(v)cells(c=>c.style.border=v==="none"?"0 none":v+" "+$("bdc").value)});
$("bdc").addEventListener("change",e=>cells(c=>{if(!c.style.borderTopStyle)c.style.border="solid 1pt";c.style.borderColor=e.target.value}));
