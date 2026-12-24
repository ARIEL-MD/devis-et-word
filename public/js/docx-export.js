"use strict";
/* Création du fichier Word (.docx) avec JSZip */
(function(){
 const x=s=>String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
 const NS='xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"';
 const JC={left:"left",center:"center",right:"right",justify:"both"};
 const hex=c=>c.slice(1).toUpperCase();

 function runs(rs){return rs.map(r=>{
  if(r.br)return"<w:r><w:br/></w:r>";
  let p="";
  if(r.f)p+='<w:rFonts w:ascii="'+x(r.f)+'" w:hAnsi="'+x(r.f)+'" w:cs="'+x(r.f)+'"/>';
  if(r.b)p+="<w:b/>";if(r.i)p+="<w:i/>";if(r.s)p+="<w:strike/>";
  if(r.c)p+='<w:color w:val="'+hex(r.c)+'"/>';
  if(r.z)p+='<w:sz w:val="'+Math.round(r.z*2)+'"/>';
  if(r.u)p+='<w:u w:val="single"/>';
  if(r.h)p+='<w:shd w:val="clear" w:color="auto" w:fill="'+hex(r.h)+'"/>';
  if(r.v)p+='<w:vertAlign w:val="'+(r.v==="sup"?"superscript":"subscript")+'"/>';
  return"<w:r>"+(p?"<w:rPr>"+p+"</w:rPr>":"")+'<w:t xml:space="preserve">'+x(r.t)+"</w:t></w:r>"}).join("")}

 const tw=v=>Math.round(v*20);
 function boxXml(b={}){let s="",i="";
  if(b.mt!==undefined)s+=' w:before="'+tw(Math.max(0,b.mt))+'"';if(b.mb!==undefined)s+=' w:after="'+tw(Math.max(0,b.mb))+'"';
  if(b.lm)s+=' w:line="'+Math.round(b.lm*240)+'" w:lineRule="auto"';else if(b.lx)s+=' w:line="'+tw(b.lx)+'" w:lineRule="exact"';
  if(b.ml)i+=' w:left="'+tw(b.ml)+'"';if(b.ti)i+=b.ti>0?' w:firstLine="'+tw(b.ti)+'"':' w:hanging="'+tw(-b.ti)+'"';
  return(s?"<w:spacing"+s+"/>":"")+(i?"<w:ind"+i+"/>":"")}

 const liSpacing=(b={})=>'<w:spacing w:after="60"'+(b.lm?' w:line="'+Math.round(b.lm*240)+'" w:lineRule="auto"':"")+"/>";

 function block(k,cell){
  const jc=k.al?'<w:jc w:val="'+JC[k.al]+'"/>':"",sp=cell?'<w:spacing w:before="20" w:after="40"/>':"";
  if(k.k==="br")return'<w:p><w:r><w:br w:type="page"/></w:r></w:p>';
  if(k.k==="h1"||k.k==="h2")return'<w:p><w:pPr><w:pStyle w:val="'+(k.k==="h1"?"Heading1":"Heading2")+'"/>'+boxXml(k.box)+jc+"</w:pPr>"+runs(k.runs)+"</w:p>";
  if(k.k==="li"){const l=720+360*(k.lv||0);
   return'<w:p><w:pPr><w:tabs><w:tab w:val="left" w:pos="'+l+'"/></w:tabs>'+liSpacing(k.box)+'<w:ind w:left="'+(l+tw((k.box&&k.box.ml)||0))+'" w:hanging="360"/>'+jc+'</w:pPr><w:r><w:t>'+x(k.m)+'</w:t></w:r><w:r><w:tab/></w:r>'+runs(k.runs)+"</w:p>"}
  const bx=boxXml(k.box),pr=(bx||sp)+jc;
  return"<w:p>"+(pr?"<w:pPr>"+pr+"</w:pPr>":"")+runs(k.runs)+"</w:p>";
 }

 function table(k,total){
  const sum=k.w.reduce((a,b)=>a+b,0),cw=k.w.map(v=>Math.round(total*v/sum));
  const bd=["top","left","bottom","right","insideH","insideV"].map(s=>"<w:"+s+' w:val="single" w:sz="4" w:space="0" w:color="808080"/>').join("");
  let b="<w:tbl><w:tblPr>"+'<w:tblW w:w="'+total+'" w:type="dxa"/><w:tblBorders>'+bd+'</w:tblBorders><w:tblLayout w:type="fixed"/><w:tblCellMar><w:top w:w="40" w:type="dxa"/><w:left w:w="100" w:type="dxa"/><w:bottom w:w="40" w:type="dxa"/><w:right w:w="100" w:type="dxa"/></w:tblCellMar></w:tblPr>';
  b+="<w:tblGrid>"+cw.map(w=>'<w:gridCol w:w="'+w+'"/>').join("")+"</w:tblGrid>";
  k.rows.forEach(r=>{let c=0;b+="<w:tr>";
   r.forEach(cell=>{const w=cw.slice(c,c+cell.span).reduce((a,v)=>a+v,0);c+=cell.span;
    b+='<w:tc><w:tcPr><w:tcW w:w="'+w+'" w:type="dxa"/>'+(cell.span>1?'<w:gridSpan w:val="'+cell.span+'"/>':"")+(Object.keys(cell.bd||{}).length?"<w:tcBorders>"+["top","left","bottom","right"].filter(s=>cell.bd[s]).map(s=>{const d=cell.bd[s];return"<w:"+s+' w:val="'+(/none|hidden/.test(d.y)?"nil":d.y==="dashed"?"dashed":d.y==="dotted"?"dotted":d.y==="double"?"double":"single")+'" w:sz="'+Math.max(2,Math.round(d.w*8))+'" w:color="'+hex(d.c)+'"/>'}).join("")+"</w:tcBorders>":"")+(cell.bg?'<w:shd w:val="clear" w:color="auto" w:fill="'+hex(cell.bg)+'"/>':"")+"</w:tcPr>"+(cell.blocks.map(q=>block(q,true)).join("")||"<w:p/>")+"</w:tc>"});
   b+="</w:tr>"});
  return b+'</w:tbl><w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="120" w:lineRule="exact"/></w:pPr></w:p>';
 }

 async function buildDocx(o){
  const W=o.page==="letter"?[12240,15840]:[11906,16838];if(o.land)W.reverse();const MG=Math.round((o.margin||25)*56.7);
  const body=o.blocks.map(k=>k.k==="table"?table(k,W[0]-2880):block(k,false)).join("")+
   '<w:sectPr>'+(o.head?'<w:headerReference w:type="default" r:id="rId4"/>':"")+((o.num||o.foot)?'<w:footerReference w:type="default" r:id="rId3"/>':"")+'<w:pgSz w:w="'+W[0]+'" w:h="'+W[1]+'"'+(o.land?' w:orient="landscape"':"")+'/><w:pgMar w:top="'+MG+'" w:right="'+MG+'" w:bottom="'+MG+'" w:left="'+MG+'" w:header="708" w:footer="708" w:gutter="0"/></w:sectPr>';
  const S=Math.round(o.size*2),F='<w:rFonts w:ascii="'+x(o.font)+'" w:hAnsi="'+x(o.font)+'" w:cs="'+x(o.font)+'"/>';
  const st=(id,name,sz,lv,sp)=>'<w:style w:type="paragraph" w:styleId="'+id+'"><w:name w:val="'+name+'"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/><w:spacing w:before="'+sp+'" w:after="120"/><w:outlineLvl w:val="'+lv+'"/></w:pPr><w:rPr><w:b/><w:sz w:val="'+sz+'"/></w:rPr></w:style>';
  const styles='<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles '+NS+'><w:docDefaults><w:rPrDefault><w:rPr>'+F+'<w:sz w:val="'+S+'"/><w:lang w:val="fr-FR"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="120" w:line="276" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style>'+st("Heading1","heading 1",S+16,0,360)+st("Heading2","heading 2",S+8,1,240)+"</w:styles>";
  const fld=(i,t)=>'<w:fldSimple w:instr=" '+i+' "><w:r><w:t>'+t+"</w:t></w:r></w:fldSimple>";
  const para=t=>'<w:p><w:pPr><w:jc w:val="center"/></w:pPr><w:r><w:t xml:space="preserve">'+x(t)+'</w:t></w:r></w:p>';
  const header='<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:hdr '+NS+'>'+para(o.head||"")+'</w:hdr>';
  const footer='<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:ftr '+NS+'>'+(o.foot?para(o.foot):"")+(!o.num?"":'<w:p><w:pPr><w:jc w:val="center"/></w:pPr><w:r><w:t xml:space="preserve">Page </w:t></w:r>'+fld("PAGE","1")+'<w:r><w:t xml:space="preserve"> sur </w:t></w:r>'+fld("NUMPAGES","1")+"</w:p>")+"</w:ftr>";
  const R="http://schemas.openxmlformats.org/officeDocument/2006/relationships/",H='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',CT="application/vnd.openxmlformats-officedocument.wordprocessingml.",z=new JSZip();
  z.file("[Content_Types].xml",H+'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="'+CT+'document.main+xml"/><Override PartName="/word/styles.xml" ContentType="'+CT+'styles+xml"/>'+((o.num||o.foot)?'<Override PartName="/word/footer1.xml" ContentType="'+CT+'footer+xml"/>':"")+(o.head?'<Override PartName="/word/header1.xml" ContentType="'+CT+'header+xml"/>':"")+"</Types>");
  z.file("_rels/.rels",H+'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="'+R+'officeDocument" Target="word/document.xml"/></Relationships>');
  z.file("word/_rels/document.xml.rels",H+'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId2" Type="'+R+'styles" Target="styles.xml"/>'+((o.num||o.foot)?'<Relationship Id="rId3" Type="'+R+'footer" Target="footer1.xml"/>':"")+(o.head?'<Relationship Id="rId4" Type="'+R+'header" Target="header1.xml"/>':"")+"</Relationships>");
  z.file("word/document.xml",H+"<w:document "+NS+"><w:body>"+body+"</w:body></w:document>");
  z.file("word/styles.xml",styles);if(o.num||o.foot)z.file("word/footer1.xml",footer);if(o.head)z.file("word/header1.xml",header);
  return z.generateAsync({type:"blob",mimeType:CT+"document"});
 }
 TW.buildDocx=buildDocx;
})();
