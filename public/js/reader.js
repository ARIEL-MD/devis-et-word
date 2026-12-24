"use strict";
/* Lit le contenu de l’éditeur et le transforme en blocs : paragraphes, titres, listes, tableaux, sauts de page.
   Chaque morceau de texte (« run ») porte sa mise en forme :
   b gras, i italique, u souligné, s barré, c couleur, h surlignage, v exposant/indice, f police, z taille (pt). */
(function(){
 const alOf=e=>{const a=((e.style&&e.style.textAlign)||(e.getAttribute&&e.getAttribute("align"))||"").toLowerCase();return /^(left|center|right|justify)$/.test(a)?a:""};
 const clean=r=>{while(r.length&&r[r.length-1].br)r.pop();return r.filter(x=>x.br||x.t)};
 const plain=r=>r.map(x=>x.br?" ":x.t||"").join("");

 const UNIT={pt:1,px:.75,in:72,cm:28.35,mm:2.835,em:12,pc:12};
 const toPt=v=>{const m=String(v||"").match(/^(-?[\d.]+)(pt|px|in|cm|mm|em|pc)$/);return m?+m[1]*UNIT[m[2]]:undefined};
 function boxOf(e){const c=e.style,o={ml:toPt(c.marginLeft),ti:toPt(c.textIndent),mt:toPt(c.marginTop),mb:toPt(c.marginBottom)},l=c.lineHeight;
  if(/^[\d.]+%$/.test(l))o.lm=parseFloat(l)/100;else if(/^[\d.]+$/.test(l))o.lm=+l;else o.lx=toPt(l);return o}

 function inl(n,st,out){
  if(n.nodeType===3){const t=n.nodeValue.replace(/\u00a0/g," ");if(t)out.push({...st,t});return}
  if(n.nodeType!==1||n.classList.contains("pb"))return;
  const g=n.tagName;
  if(g==="BR"){out.push({br:1});return}
  if(g==="TABLE"||g==="UL"||g==="OL")return;
  const s={...st},c=n.style,fw=c.fontWeight,td=(c.textDecorationLine||c.textDecoration||"").toLowerCase();
  if(g==="B"||g==="STRONG"||fw==="bold"||+fw>=600)s.b=1;else if(fw==="normal"||(+fw>0&&+fw<600))s.b=0;
  if(g==="I"||g==="EM"||c.fontStyle==="italic")s.i=1;else if(c.fontStyle==="normal")s.i=0;
  if(g==="U"||g==="INS"||td.includes("underline"))s.u=1;
  if(g==="S"||g==="STRIKE"||g==="DEL"||td.includes("line-through"))s.s=1;
  if(g==="SUP"||c.verticalAlign==="super")s.v="sup";else if(g==="SUB"||c.verticalAlign==="sub")s.v="sub";
  const col=TW.normColor(c.color||(g==="FONT"&&n.getAttribute("color"))||"");if(col)s.c=col;
  const hl=g==="MARK"?"#ffff00":TW.normColor(c.backgroundColor||"");if(hl)s.h=hl;
  const ff=c.fontFamily||(g==="FONT"&&n.getAttribute("face"));if(ff)s.f=ff.split(",")[0].replace(/["']/g,"").trim();
  if(c.fontSize){const m=c.fontSize.match(/([\d.]+)(pt|px)/);if(m)s.z=m[2]==="pt"?+m[1]:+m[1]*0.75}
  n.childNodes.forEach(k=>inl(k,s,out));
 }

 function roman(n){let s="";[[1000,"m"],[900,"cm"],[500,"d"],[400,"cd"],[100,"c"],[90,"xc"],[50,"l"],[40,"xl"],[10,"x"],[9,"ix"],[5,"v"],[4,"iv"],[1,"i"]].forEach(([v,r])=>{while(n>=v){s+=r;n-=v}});return s}
 const alpha=n=>{let s="";while(n>0){n--;s=String.fromCharCode(97+n%26)+s;n=Math.floor(n/26)}return s};
 function marker(type,n,ol,lv){
  const t=type||(ol?"decimal":lv?"dash":"disc"),b={disc:"•",circle:"○",square:"▪",dash:"–"}[t];if(b)return b;
  const v=/alpha|latin/.test(t)?alpha(n):/roman/.test(t)?roman(n):String(n);
  return(/^upper/.test(t)?v.toUpperCase():v)+(/^paren/.test(t)?")":".")}

 function listWalk(list,lv,al,res){
  let i=(list.start||1)-1;
  list.childNodes.forEach(li=>{
   if(li.nodeType!==1)return;
   if(/^(UL|OL)$/.test(li.tagName)){listWalk(li,lv+1,al,res);return}
   if(li.tagName!=="LI")return;
   const runs=[],subs=[];
   li.childNodes.forEach(k=>{
    if(k.nodeType===1&&/^(UL|OL)$/.test(k.tagName))subs.push(k);
    else if(k.nodeType===1&&/^(DIV|P)$/.test(k.tagName)){if(runs.length&&!runs[runs.length-1].br)runs.push({br:1});k.childNodes.forEach(q=>inl(q,{},runs))}
    else inl(k,{},runs)});
   res.push({k:"li",al:alOf(li)||al,runs:clean(runs),box:boxOf(li),lv,m:marker(li.style.listStyleType||list.style.listStyleType,++i,list.tagName==="OL",lv)});
   subs.forEach(s=>listWalk(s,lv+1,al,res));
  });
 }

 function tableBlock(t){
  const occ=[],rows=[];
  [...t.rows].forEach((tr,ri)=>{
   const row=[];occ[ri]=occ[ri]||[];let c=0;
   [...tr.cells].forEach(td=>{
    while(occ[ri][c]){row.push({blocks:[],span:1});c++}
    const cs=Math.max(1,Math.min(td.colSpan||1,50)),rs=Math.max(1,Math.min(td.rowSpan||1,100));
    const bl=[];walk(td,alOf(td),bl,true);
    if(td.tagName==="TH")bl.forEach(b=>b.runs&&b.runs.forEach(r=>{if(r.b===undefined)r.b=1}));
    let bg=TW.normColor(td.style.backgroundColor||td.getAttribute("bgcolor")||"");if(bg&&TW.lum(bg)>0.97)bg=null;
    const bd={};["Top","Left","Bottom","Right"].forEach(s=>{const y=td.style["border"+s+"Style"];if(y)bd[s.toLowerCase()]={y,w:toPt(td.style["border"+s+"Width"])||.75,c:TW.normColor(td.style["border"+s+"Color"])||"#000000"}});
    row.push({blocks:bl,span:cs,bg,bd,pw:toPt(td.style.width)});
    for(let r2=ri+1;r2<ri+rs;r2++){occ[r2]=occ[r2]||[];for(let q=0;q<cs;q++)occ[r2][c+q]=1}
    c+=cs});
   while(occ[ri][c]){row.push({blocks:[],span:1});c++}
   rows.push(row)});
  if(!rows.length)return null;
  const nc=Math.max(1,...rows.map(r=>r.reduce((a,c)=>a+c.span,0)));
  rows.forEach(r=>{let n=r.reduce((a,c)=>a+c.span,0);while(n<nc){r.push({blocks:[],span:1});n++}
   r.forEach(c=>{if(!c.blocks.length)c.blocks=[{k:"p",al:"",runs:[]}]})});
  const w=Array(nc).fill(0);
  rows.forEach(r=>{let c=0;r.forEach(cell=>{
   if(cell.span===1){const txt=cell.blocks.map(b=>b.runs?plain(b.runs):"").join(" ");
    const lw=Math.max(0,...txt.split(/\s+/).map(s=>s.length));w[c]=Math.max(w[c],lw,Math.min(txt.length,24))}
   c+=cell.span})});
  const own=Array(nc).fill(0);rows.forEach(r=>{let c=0;r.forEach(q=>{if(q.span===1&&q.pw)own[c]=q.pw;c+=q.span})});
  return {k:"table",rows,w:own.every(v=>v)?own:w.map(v=>Math.min(40,Math.max(6,v)))};
 }
 /* Tableau dans un tableau : mis à plat, une ligne de texte par rangée */
 function flatTable(t,res){
  [...t.rows].forEach(tr=>{const runs=[];[...tr.cells].forEach((td,i)=>{if(i)runs.push({t:"  |  "});td.childNodes.forEach(k=>inl(k,{},runs))});res.push({k:"p",al:"",runs:clean(runs)})});
 }

 const SUB="div,p,h1,h2,h3,ul,ol,table,.pb";
 function walk(p,al,res,inCell){
  let pend=[];
  const flush=()=>{if(pend.some(r=>r.br||(r.t&&r.t.trim())))res.push({k:"p",al,runs:clean(pend)});pend=[]};
  p.childNodes.forEach(n=>{
   if(n.nodeType===1&&n.classList.contains("pb")){flush();res.push({k:"br"});return}
   if(n.nodeType===1&&n.tagName==="TABLE"){flush();if(inCell)flatTable(n,res);else{const b=tableBlock(n);if(b)res.push(b)}return}
   if(n.nodeType===1&&/^(DIV|P|H1|H2|H3|BLOCKQUOTE)$/.test(n.tagName)){
    flush();const a=alOf(n)||al;
    if(n.querySelector(SUB))walk(n,a,res,inCell);
    else{const runs=[];n.childNodes.forEach(k=>inl(k,{},runs));
     res.push({k:n.tagName==="H1"?"h1":/^H[23]$/.test(n.tagName)?"h2":"p",al:a,runs:clean(runs),box:boxOf(n)})}
    return}
   if(n.nodeType===1&&/^(UL|OL)$/.test(n.tagName)){flush();listWalk(n,0,al,res);return}
   inl(n,{},pend)});
  flush();
 }
 TW.readBlocks=root=>{const res=[];walk(root,"",res,false);return res};
})();
