// Small synthetic files. They are written by hand, so the tests need no office program and hold no real document.
import {crc32,deflateRawSync} from "node:zlib";
export function zip(files,{deflate=true}={}){
  const parts=[],central=[];let offset=0;
  for(const [name,content] of Object.entries(files)){
    const data=Buffer.from(content),packed=deflate?deflateRawSync(data):data,id=Buffer.from(name),head=Buffer.alloc(30),entry=Buffer.alloc(46);
    head.writeUInt32LE(0x04034b50,0);head.writeUInt16LE(20,4);head.writeUInt16LE(deflate?8:0,8);head.writeUInt32LE(crc32(data),14);head.writeUInt32LE(packed.length,18);head.writeUInt32LE(data.length,22);head.writeUInt16LE(id.length,26);
    entry.writeUInt32LE(0x02014b50,0);entry.writeUInt16LE(20,6);entry.writeUInt16LE(deflate?8:0,10);entry.writeUInt32LE(crc32(data),16);entry.writeUInt32LE(packed.length,20);entry.writeUInt32LE(data.length,24);entry.writeUInt16LE(id.length,28);entry.writeUInt32LE(offset,42);
    parts.push(head,id,packed);central.push(entry,id);offset+=30+id.length+packed.length;
  }
  const directory=Buffer.concat(central),end=Buffer.alloc(22);end.writeUInt32LE(0x06054b50,0);end.writeUInt16LE(Object.keys(files).length,8);end.writeUInt16LE(Object.keys(files).length,10);end.writeUInt32LE(directory.length,12);end.writeUInt32LE(offset,16);return Buffer.concat([...parts,directory,end]);
}
const xml=s=>s.replace(/&/g,"&amp;").replace(/</g,"&lt;");
// Lines that start with "# " become headings.
export const docx=lines=>zip({"[Content_Types].xml":'<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"/>',"word/document.xml":`<?xml version="1.0"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${lines.map(l=>`<w:p>${l.startsWith("# ")?'<w:pPr><w:pStyle w:val="Heading1"/></w:pPr>':""}<w:r><w:t xml:space="preserve">${xml(l.replace(/^# /,""))}</w:t></w:r></w:p>`).join("")}</w:body></w:document>`});
export function pdf(pages){
  const objects=["<< /Type /Catalog /Pages 2 0 R >>",`<< /Type /Pages /Kids [${pages.map((_,i)=>`${4+i*2} 0 R`).join(" ")}] /Count ${pages.length} >>`,"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>"];
  for(const [i,lines] of pages.entries()){const stream=`BT /F1 12 Tf 50 780 Td 16 TL ${lines.map(l=>`(${l.replace(/[\\()]/g,"\\$&")}) Tj T*`).join(" ")} ET`;objects.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R >> >> /Contents ${5+i*2} 0 R >>`,`<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`);}
  let out="%PDF-1.4\n";const at=[];objects.forEach((o,i)=>{at.push(out.length);out+=`${i+1} 0 obj\n${o}\nendobj\n`;});const start=out.length;
  return Buffer.from(`${out}xref\n0 ${objects.length+1}\n0000000000 65535 f \n${at.map(n=>`${String(n).padStart(10,"0")} 00000 n \n`).join("")}trailer\n<< /Size ${objects.length+1} /Root 1 0 R >>\nstartxref\n${start}\n%%EOF\n`,"latin1");
}
