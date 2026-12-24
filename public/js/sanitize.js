"use strict";
/* Nettoie le texte copié ailleurs (Word, Google Docs, sites web, Excel…) :
   garde la mise en forme utile (gras, italique, souligné, barré, couleurs, surlignage, taille, police,
   exposant/indice, alignement, titres, listes, tableaux, liens) et supprime tout le reste. */
(function(){
 const SKIP=/^(SCRIPT|STYLE|META|LINK|HEAD|TITLE|IMG|PICTURE|SVG|IFRAME|OBJECT|EMBED|BUTTON|INPUT|SELECT|TEXTAREA|NOSCRIPT|CANVAS|VIDEO|AUDIO|HR|COLGROUP|COL|CAPTION|FORM)$/;
 const BLOCK=/^(DIV|P|CENTER|BLOCKQUOTE|PRE|SECTION|ARTICLE|HEADER|FOOTER|MAIN|ASIDE|NAV|FIGURE|FIGCAPTION|ADDRESS|DL|DT|DD|DETAILS|SUMMARY|BODY|HTML)$/;
 const STRUCT=/^(UL|OL|TABLE|TBODY|THEAD|TFOOT|TR)$/;
 const GENERIC=/^(serif|sans-serif|monospace|cursive|fantasy|system-ui|ui-[a-z-]+|-apple-system|blinkmacsystemfont|inherit|initial)$/i;
 const SZ=[8,10,12,14,18,24,36];
 const el=t=>document.createElement(t);

 function props(k){
  const c=k.style,g=k.tagName,p={},fw=c.fontWeight,td=(c.textDecorationLine||c.textDecoration||"").toLowerCase();
  if(fw==="bold"||fw==="bolder"||+fw>=600)p.b=1;
  else if(/^(normal|lighter|[1-5]00)$/.test(fw))p.b=0;
  else if((g==="B"||g==="STRONG")&&!/^(normal|lighter|[1-5]00)$/.test(fw))p.b=1;
  if(/italic|oblique/.test(c.fontStyle)||((g==="I"||g==="EM"||g==="CITE"||g==="DFN")&&c.fontStyle!=="normal"))p.i=1;
  else if(c.fontStyle==="normal")p.i=0;
  if(td.includes("underline")||g==="U"||g==="INS"||(g==="A"&&!td.includes("none")))p.u=1;
  if(td.includes("line-through")||g==="S"||g==="STRIKE"||g==="DEL")p.s=1;
  const va=c.verticalAlign;
  if(g==="SUP"||va==="super")p.v="super";else if(g==="SUB"||va==="sub")p.v="sub";
  let col=TW.normColor(c.color||(g==="FONT"&&k.getAttribute("color"))||"");
  if(!col&&g==="A")col="#0563c1";
  if(col)p.c=col;
  let hl=g==="MARK"?"#ffff00":TW.normColor(c.backgroundColor||k.getAttribute("bgcolor")||"");
  if(hl&&hl!=="#ffffff")p.h=hl;
  const m=(c.fontSize||"").match(/^([\d.]+)(pt|px)$/);
  if(m){const z=Math.round((m[2]==="pt"?+m[1]:+m[1]*0.75)*2)/2;if(z>=1&&z<=200)p.z=z}
  else if(g==="FONT"&&/^[1-7]$/.test(k.getAttribute("size")||""))p.z=SZ[+k.getAttribute("size")-1];
  let ff=c.fontFamily||(g==="FONT"&&k.getAttribute("face"))||"";
  if(g==="CODE"||g==="TT"||g==="KBD"||g==="SAMP")ff=ff||"monospace";
  if(ff){ff=ff.split(",")[0].replace(/["']/g,"").trim();if(/^monospace$/i.test(ff))ff="Courier New";if(ff&&!GENERIC.test(ff))p.f=ff}
  return p;
 }
 const css=p=>{const s=[];
  if(p.b)s.push("font-weight:bold");if(p.i)s.push("font-style:italic");
  const d=[p.u&&"underline",p.s&&"line-through"].filter(Boolean);if(d.length)s.push("text-decoration:"+d.join(" "));
  if(p.c)s.push("color:"+p.c);if(p.h)s.push("background-color:"+p.h);
  if(p.z)s.push("font-size:"+p.z+"pt");if(p.f)s.push('font-family:"'+p.f+'"');
  if(p.v)s.push("vertical-align:"+p.v);return s.join(";")};
 function align(e,k){let a=(k.style.textAlign||k.getAttribute("align")||"").toLowerCase();if(k.tagName==="CENTER")a="center";
  if(/^(left|center|right|justify)$/.test(a))e.style.textAlign=a}

 /* Noir sur fond clair = couleur normale ; blanc sans fond = invisible : les deux sont ignorés */
 const tidy=(p,dark)=>{const q={...p};if(q.c==="#000000"||(q.c&&TW.nearWhite(q.c)&&!q.h&&!dark))delete q.c;return q};
 const BOX=["marginLeft","marginTop","marginBottom","textIndent","lineHeight"];
 const box=(e,k)=>BOX.forEach(n=>{if(k.style[n])e.style[n]=k.style[n]});
 const lines=(e,k)=>["Top","Right","Bottom","Left"].forEach(s=>{const n="border"+s;if(k.style[n+"Style"])["Style","Width","Color"].forEach(q=>e.style[n+q]=k.style[n+q])});
 function walk(n,out,pre,inh={},dark=false){
  const text=(t,to)=>{const q=tidy(inh,dark),c=css(q),x=document.createTextNode(t);
   if(c){const s=el("span");s.setAttribute("style",c);s.appendChild(x);to.appendChild(s)}else to.appendChild(x)};
  for(const k of n.childNodes){
   if(k.nodeType===3){
    let t=k.nodeValue;
    if(pre){t.split("\n").forEach((l,i)=>{if(i)out.appendChild(el("br"));if(l)text(l,out)});continue}
    if(STRUCT.test(n.tagName)&&!t.trim())continue;
    t=t.replace(/[ \t\r\n\f]+/g," ");if(t)text(t,out);continue}
   if(k.nodeType!==1)continue;
   const g=k.tagName;
   if(SKIP.test(g))continue;
   if(g==="BR"){out.appendChild(el("br"));continue}
   if(/^H[1-6]$/.test(g)){const h=el(g==="H1"?"h1":"h2");align(h,k);box(h,k);walk(k,h,pre,{...inh,...props(k)},dark);out.appendChild(h);continue}
   if(/^(UL|OL|LI|TABLE|THEAD|TBODY|TFOOT|TR|TD|TH)$/.test(g)){
    const e=el(g.toLowerCase()),p={...inh,...props(k)};let d=dark;
    if(/^(UL|OL|LI)$/.test(g)){const t=k.style.listStyleType||{A:"upper-alpha",a:"lower-alpha",I:"upper-roman",i:"lower-roman",1:"decimal"}[k.getAttribute("type")];
     if(t)e.style.listStyleType=t;const st=parseInt(k.getAttribute("start"),10);if(st>1)e.setAttribute("start",st)}
    if(g==="TD"||g==="TH"){[["colspan"],["rowspan"]].forEach(([a])=>{const v=parseInt(k.getAttribute(a),10);if(v>1)e.setAttribute(a,Math.min(v,50))});
     const bg=p.h;if(bg){e.style.backgroundColor=bg;d=TW.lum(bg)<0.5}align(e,k);
     if(g==="TH"&&p.b===undefined)p.b=1;delete p.h}
    else if(g==="LI"){align(e,k);box(e,k)}
    if(g==="TD"||g==="TH"){lines(e,k);const w=k.style.width||(k.getAttribute("width")||"").replace(/^(\d+)$/,"$1px");if(w)e.style.width=w}
    walk(k,e,pre,p,d);out.appendChild(e);continue}
   if(BLOCK.test(g)){
    const d=el("div");align(d,k);box(d,k);const pre=g==="PRE";
    if(pre)d.style.fontFamily='"Courier New"';
    walk(k,d,pre,{...inh,...props(k)},dark);out.appendChild(d);continue}
   walk(k,out,pre,{...inh,...props(k)},dark);
  }
 }
 function trimEnds(root){
  root.querySelectorAll("div,li,td,th,h1,h2").forEach(b=>{
   const w=document.createTreeWalker(b,NodeFilter.SHOW_TEXT);const a=[];while(w.nextNode())a.push(w.currentNode);
   if(!a.length)return;a[0].nodeValue=a[0].nodeValue.replace(/^[ \u00a0]+/,"");const l=a[a.length-1];l.nodeValue=l.nodeValue.replace(/[ ]+$/,"")});
 }
 /* Word et Excel rangent la mise en forme dans des classes <style> : on la recopie sur chaque élément */
 function inlineStyles(doc){
  const rules=[];
  doc.querySelectorAll("style").forEach(st=>{try{const sh=new CSSStyleSheet();sh.replaceSync(st.textContent.replace(/<!--|-->/g,""));
   for(const r of sh.cssRules)if(r.selectorText)for(const sel of r.selectorText.split(",")){
    const n=re=>(sel.match(re)||[]).length;
    rules.push({sel,st:r.style,w:n(/#/g)*100+n(/\.|\[|:/g)*10+n(/(^|[\s>+~])[a-z]/gi)})}}catch(e){}});
  rules.sort((a,b)=>a.w-b.w);
  const own=new Map();
  for(const r of rules){let found;try{found=doc.body.querySelectorAll(r.sel)}catch(e){continue}
   found.forEach(e=>{if(!own.has(e))own.set(e,e.getAttribute("style")||"");
    for(const name of r.st)e.style.setProperty(name,r.st.getPropertyValue(name))})}
  own.forEach((v,e)=>{if(v)e.setAttribute("style",e.style.cssText+";"+v)});
 }
 /* Point d’entrée : reçoit le HTML du presse-papiers, renvoie du HTML propre */
 TW.cleanHtml=function(html){
  const doc=new DOMParser().parseFromString(html,"text/html");
  inlineStyles(doc);const out=el("div");walk(doc.body,out);trimEnds(out);
  return out.innerHTML;
 };
})();
