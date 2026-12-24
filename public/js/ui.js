"use strict";
(function(){
 const tabs=document.querySelector(".tabs");
 function show(v){tabs.querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed",b.dataset.v===v));
  document.querySelectorAll("[data-tab]").forEach(e=>e.hidden=!e.dataset.tab.split(" ").includes(v));
  $("tb").hidden=v!=="edit"&&v!=="layout";
  if(v==="options"){$("more").open=true;document.querySelector(".side").scrollIntoView({behavior:"smooth"})}
  if(v==="export")document.querySelector(".bottom").scrollIntoView({behavior:"smooth"})}
 tabs.onclick=e=>{const b=e.target.closest("button");if(b)show(b.dataset.v)};show("edit");
 /* Orientation, marges et largeur de la feuille */
 function sheet(){const l=$("orient").value==="l",w=$("page").value==="letter"?[216,279]:[210,297],pw=w[l?1:0];ed.style.padding="32px "+($("marg").value/pw*100)+"%"}
 ["page","orient","marg"].forEach(id=>$(id).addEventListener("change",sheet));sheet();
 document.querySelectorAll(".dl").forEach(b=>b.onclick=()=>{document.querySelector("input[name=fmt][value="+b.dataset.d+"]").checked=true;$("go").click()});
 $("sym").onchange=e=>{const v=e.target.value;e.target.value="";if(v){restore();document.execCommand("insertText",false,v);save()}};
 const lines=a=>a.map(l=>"<div>"+(l?esc(l):"<br>")+"</div>").join("");
 function fill(h){if(ed.innerText.trim()&&!confirm("Remplacer le texte actuel ?"))return;ed.innerHTML=h;upd();save();show("edit")}
 const M={lettre:["Votre nom","Votre adresse","","Objet : ","","Madame, Monsieur,","","","Veuillez agréer mes salutations distinguées."],cr:["Compte rendu de réunion","Date : ","Présents : ","","Points abordés","","Décisions","","Prochaines actions"],cv:["Prénom Nom","Téléphone, e-mail","","Expérience","","Formation","","Compétences"]};
 document.querySelector(".models").onclick=e=>{const k=e.target.dataset.m;if(k)fill(lines(M[k]))};
 $("imp").onclick=()=>$("file").click();
 $("file").onchange=async e=>{const f=e.target.files[0];e.target.value="";if(!f)return;
  try{let a;if(/\.docx$/i.test(f.name)){const z=await JSZip.loadAsync(f),x=new DOMParser().parseFromString(await z.file("word/document.xml").async("string"),"application/xml");
    a=[...x.getElementsByTagName("w:p")].map(p=>[...p.getElementsByTagName("w:t")].map(t=>t.textContent).join(""))}
   else a=(await f.text()).split(/\r?\n/);
   fill(lines(a));msg("Fichier importé.","ok")}catch(err){console.error(err);msg("Impossible de lire ce fichier. Choisissez un .docx ou un .txt.","err")}};
})();
/* Rangement : symbole avec l'insertion, niveaux avec les listes, recherche repliée */
(function(){
 const sym=$("sym"),ins=$("tbl").parentNode,sg=sym.parentNode;ins.appendChild(sym);sg.remove();
 const lv=$("lists");while(lv.firstChild)ins.insertBefore(lv.firstChild,$("tbl"));lv.remove();
 ins.dataset.t0="Listes et insertion";sym.title="Insérer un symbole";
 const f=$("find"),b=document.createElement("button");b.type="button";b.className="fbtn";b.textContent="Rechercher et remplacer";
 f.before(b);f.style.display="none";b.setAttribute("aria-expanded","false");
 b.onclick=()=>{const o=f.style.display==="none";f.style.display=o?"":"none";b.setAttribute("aria-expanded",o);if(o)$("q").focus()};
})();
/* Barre unique : outils puis réglages du document, sans titre ni onglets */
(function(){
 const tb=$("tb"),side=document.querySelector(".side"),q=s=>document.querySelector(s);
 tb.hidden=false;document.querySelectorAll("[data-tab]").forEach(e=>e.hidden=false);
 const gr=t=>{const d=document.createElement("div");d.className="g";d.dataset.t0=t;return d};
 const move=(d,ids)=>ids.forEach(x=>{const e=typeof x==="string"?q(x):x;if(e)d.appendChild(e)});
 const txt=gr("Texte"),par=gr("Paragraphe"),ins=gr("Insertion"),his=gr(""),more=document.createElement("details");his.className="g his";
 move(txt,['[data-c=bold]','[data-c=italic]','[data-c=underline]','[data-c=strikeThrough]','#fc','#hc'].map(s=>{const e=q(s);return e&&e.tagName==="INPUT"?e.parentNode:e}).concat(['#blk','#font','#size']));
 move(par,[...$("al").children,'[data-c=insertUnorderedList]','[data-c=insertOrderedList]','[data-c=outdent]','[data-c=indent]']);
 move(ins,['#tbl','#sym','#pb']);
 move(his,['[data-c=undo]','[data-c=redo]']);
 const lh=$("lh"),ls=$("ls");
 more.innerHTML="<summary>Plus d’outils</summary>";more.className="plus";
 move(more,[ls.parentNode===tb?ls:'#ls','#para','#cells','#tools','.fbtn','#find','.models']);
 [...tb.children].forEach(c=>c.remove());tb.append(txt,par,ins,his);
 /* Réglages */
 const h=side.querySelector("h2"),lab=(t,e)=>{const l=document.createElement("label");l.textContent=t;side.insertBefore(l,side.querySelector("details"));side.insertBefore(e,side.querySelector("details"))};
 lab("Interligne",lh);
 const df=$("font").cloneNode(true);df.id="dfont";df.value=baseFont;lab("Police par défaut",df);
 df.onchange=()=>{baseFont=df.value;ed.style.fontFamily='"'+df.value+'",sans-serif';$("font").value=df.value;save()};
 side.querySelectorAll("label:not(.chk):not(details label)").forEach(l=>{const w=document.createElement("div");w.className="f";const c=l.nextElementSibling;l.before(w);w.append(l,c)});
 h.remove();side.appendChild(more);tb.after(side);
 more.querySelector(".fbtn").style.margin="8px 0";
 q(".tabs").remove();
})();
