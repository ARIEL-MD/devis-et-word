"use strict";
/* Création du fichier PDF avec jsPDF */
(function(){
 function buildPdf(o){
  const {jsPDF}=window.jspdf,doc=new jsPDF({unit:"mm",format:o.page,orientation:o.land?"l":"p"});
  const PW=doc.internal.pageSize.getWidth(),PH=doc.internal.pageSize.getHeight(),M=o.margin||25,TWD=PW-2*M,PT=0.3528;
  const fam=f=>/courier|mono|consolas/i.test(f)?"courier":(/times|georgia|garamond|cambria|palatino|serif/i.test(f)&&!/sans/i.test(f))?"times":"helvetica";
  const sty=t=>t.b&&t.i?"bolditalic":t.b?"bold":t.i?"italic":"normal";
  const sz=t=>(t.z||o.size)*(t.v?0.7:1);
  const font=t=>{doc.setFont(fam(t.f||o.font),sty(t));doc.setFontSize(sz(t))};
  const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
  let y=M;

  /* Découpe un paragraphe en lignes selon la largeur disponible */
  function lay(runs,w,op){
   const toks=[];
   runs.forEach(r=>{if(r.br){toks.push({br:1});return}r.t.split(/( +)/).forEach(s=>{if(s)toks.push({...r,t:s,sp:/^ +$/.test(s)})})});
   if(op.h)toks.forEach(t=>{if(!t.br){t.b=1;t.z=t.z||(o.size+op.h)}});
   toks.forEach(t=>{if(!t.br){font(t);t.w=doc.getTextWidth(t.t)}});
   const lines=[];let cur=[],cw=0;
   const push=e=>{while(cur.length&&cur[cur.length-1].sp)cur.pop();
    const s=Math.max(o.size+(op.h||0),...cur.map(sz));
    lines.push({t:cur,e,s,lh:op.lx?op.lx*PT:s*PT*(op.lm?op.lm*1.17:1.35),lw:cur.reduce((a,t)=>a+t.w,0),gaps:cur.filter(t=>t.sp).length});cur=[];cw=0};
   toks.forEach(t=>{if(t.br){push(1);return}if(t.sp&&!cur.length)return;if(cw+t.w>w-(lines.length?0:op.ti||0)&&!t.sp&&cur.length)push(0);cur.push(t);cw+=t.w});
   push(1);return lines;
  }
  /* Dessine une ligne dont le haut est à la hauteur yt */
  function drawLine(ln,al,x0,w,yt,marker,mx){
   const yb=yt+ln.lh*0.78;let ex=0,xs=x0;
   if(al==="center")xs=x0+(w-ln.lw)/2;else if(al==="right")xs=x0+w-ln.lw;else if(al==="justify"&&!ln.e&&ln.gaps)ex=(w-ln.lw)/ln.gaps;
   if(marker){doc.setFont(fam(o.font),"normal");doc.setFontSize(o.size);doc.setTextColor(0);doc.text(marker==="○"?"o":marker==="▪"?"•":marker,mx,yb)}
   ln.t.forEach(t=>{
    font(t);const tw=t.w+(t.sp?ex:0),s=sz(t),col=t.c?rgb(t.c):[0,0,0];
    if(t.h){doc.setFillColor(...rgb(t.h));doc.rect(xs,yt,tw,ln.lh,"F")}
    doc.setTextColor(...col);doc.setDrawColor(...col);doc.setLineWidth(0.15);
    const yy=yb+(t.v==="sup"?-s*PT*0.55:t.v==="sub"?s*PT*0.25:0);
    doc.text(t.t,xs,yy);
    if(t.u)doc.line(xs,yy+0.5,xs+tw,yy+0.5);
    if(t.s)doc.line(xs,yy-s*PT*0.3,xs+tw,yy-s*PT*0.3);
    xs+=tw});
   doc.setTextColor(0);doc.setDrawColor(0);
  }
  function para(runs,al,x0,w,op){
   lay(runs,w,op).forEach((ln,i)=>{const d=i?0:op.ti||0;if(y+ln.lh>PH-M){doc.addPage();y=M}drawLine(ln,al,x0+d,w-d,y,i===0&&op.m,x0-5);y+=ln.lh});
   y+=op.a;
  }
  function table(k){
   const sum=k.w.reduce((a,b)=>a+b,0),cw=k.w.map(v=>TWD*v/sum),P=1.5;
   k.rows.forEach(row=>{
    let c=0;
    const cells=row.map(cell=>{
     const cx=M+cw.slice(0,c).reduce((a,v)=>a+v,0),w=cw.slice(c,c+cell.span).reduce((a,v)=>a+v,0);c+=cell.span;
     let h=2*P;const items=cell.blocks.map(b=>{
      const ind=b.k==="li"?5+4*(b.lv||0):0,L=lay(b.runs||[],w-2*P-ind,{h:b.k==="h1"?8:b.k==="h2"?4:0});
      h+=L.reduce((a,l)=>a+l.lh,0)+1;return{b,L,ind}});
     return{cx,w,h,items,bg:cell.bg,bd:cell.bd||{}}});
    const rh=Math.max(...cells.map(q=>q.h));
    if(y+rh>PH-M){doc.addPage();y=M}
    cells.forEach(q=>{
     if(q.bg){doc.setFillColor(...rgb(q.bg));doc.rect(q.cx,y,q.w,rh,"F")}
     const R=q.cx+q.w,B=y+rh;
     [["top",q.cx,y,R,y],["right",R,y,R,B],["bottom",q.cx,B,R,B],["left",q.cx,y,q.cx,B]].forEach(([s,x1,y1,x2,y2])=>{const d=q.bd[s];
      if(d&&/none|hidden/.test(d.y))return;
      doc.setDrawColor(...(d?rgb(d.c):[128,128,128]));doc.setLineWidth(d?d.w*PT:0.2);doc.setLineDashPattern(!d?[]:d.y==="dashed"?[1.5,1]:d.y==="dotted"?[0.4,0.8]:[],0);doc.line(x1,y1,x2,y2)});
     doc.setLineDashPattern([],0);doc.setDrawColor(0);
     let yy=y+P;
     q.items.forEach(it=>{it.L.forEach((ln,i)=>{drawLine(ln,it.b.al||"left",q.cx+P+it.ind,q.w-2*P-it.ind,yy,i===0&&it.b.m,q.cx+P+it.ind-4.5);yy+=ln.lh});yy+=1})});
    y+=rh});
   y+=3;
  }
  for(const k of o.blocks){
   if(k.k==="br"){doc.addPage();y=M}
   else if(k.k==="table")table(k);
   else if(k.k==="h1"){y+=3;para(k.runs,k.al||"left",M,TWD,{h:8,a:3})}
   else if(k.k==="h2"){y+=2;para(k.runs,k.al||"left",M,TWD,{h:4,a:2})}
   else if(k.k==="li"){const b=k.box||{},l=9+5*(k.lv||0)+Math.min((b.ml||0)*PT,TWD/2);para(k.runs,k.al||"left",M+l,TWD-l,{a:1.5,m:k.m,lm:b.lm,lx:b.lx})}
   else{const b=k.box||{},l=Math.max(0,Math.min((b.ml||0)*PT,TWD/2));y+=Math.max(0,b.mt||0)*PT;para(k.runs,k.al||"left",M+l,TWD-l,{ti:(b.ti||0)*PT,a:b.mb!==undefined?Math.max(0,b.mb)*PT:2.5,lm:b.lm,lx:b.lx})}
  }
  if(o.num){const n=doc.getNumberOfPages();for(let i=1;i<=n;i++){doc.setPage(i);doc.setFont(fam(o.font),"normal");doc.setFontSize(9);doc.setTextColor(0);doc.text("Page "+i+" sur "+n,PW/2,PH-12,{align:"center"})}}
  if(o.head||o.foot){const n=doc.getNumberOfPages(),mid={align:"center",maxWidth:TWD};for(let i=1;i<=n;i++){doc.setPage(i);doc.setFont(fam(o.font),"normal");doc.setFontSize(9);doc.setTextColor(0);
   if(o.head)doc.text(doc.splitTextToSize(o.head,TWD).slice(0,2),PW/2,12,mid);if(o.foot)doc.text(doc.splitTextToSize(o.foot,TWD)[0],PW/2,PH-(o.num?17:12),mid)}}
  return doc.output("blob");
 }
 TW.buildPdf=buildPdf;
})();
