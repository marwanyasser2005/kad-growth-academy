// Reads the text of uploaded files. Uploaded files are untrusted: sizes are limited and nothing in them is executed.
import {inflateRawSync} from "node:zlib";
import {reject} from "./http.mjs";
const MAX_TEXT=3_000_000,MAX_XML=60*1048576;
const bad=(en,ar)=>reject(400,"UNREADABLE_FILE",en,ar);
export const KINDS={txt:"text/plain; charset=utf-8",md:"text/markdown; charset=utf-8",docx:"application/vnd.openxmlformats-officedocument.wordprocessingml.document",pdf:"application/pdf"};
function decode(buffer){try{return new TextDecoder("utf-8",{fatal:true}).decode(buffer);}catch{return new TextDecoder("windows-1256").decode(buffer);}}
// One file out of a ZIP archive, found through the central directory.
export function unzipOne(buffer,wanted,limit=MAX_XML){
  let end=-1;for(let i=buffer.length-22;i>=Math.max(0,buffer.length-66000);i--)if(buffer.readUInt32LE(i)===0x06054b50){end=i;break;}if(end<0)return null;
  let at=buffer.readUInt32LE(end+16);const count=buffer.readUInt16LE(end+10);
  for(let i=0;i<count&&at+46<=buffer.length&&buffer.readUInt32LE(at)===0x02014b50;i++){
    const method=buffer.readUInt16LE(at+10),packed=buffer.readUInt32LE(at+20),nameLength=buffer.readUInt16LE(at+28),name=buffer.toString("utf8",at+46,at+46+nameLength),offset=buffer.readUInt32LE(at+42);
    if(name===wanted){const start=offset+30+buffer.readUInt16LE(offset+26)+buffer.readUInt16LE(offset+28),data=buffer.subarray(start,start+packed);if(method===0)return data.length<=limit?data:null;if(method===8)return inflateRawSync(data,{maxOutputLength:limit});return null;}
    at+=46+nameLength+buffer.readUInt16LE(at+30)+buffer.readUInt16LE(at+32);
  }
  return null;
}
const entity=s=>s.replace(/&(?:lt|gt|quot|apos|amp|#(\d+)|#x([0-9a-f]+));/gi,(m,d,h)=>d||h?String.fromCodePoint(Math.min(0x10ffff,parseInt(d||h,d?10:16))):({"&lt;":"<","&gt;":">","&quot;":'"',"&apos;":"'","&amp;":"&"})[m.toLowerCase()]);
function docx(buffer){
  let xml;try{xml=unzipOne(buffer,"word/document.xml");}catch{bad("This Word file cannot be read","لا يمكن قراءة ملف Word هذا");}if(!xml)bad("This Word file cannot be read","لا يمكن قراءة ملف Word هذا");
  const sections=[];let current={title:"",lines:[]};
  for(const [,p] of xml.toString("utf8").matchAll(/<w:p[ >]([\s\S]*?)<\/w:p>/g)){
    const text=entity([...p.matchAll(/<w:t(?: [^>]*)?>([\s\S]*?)<\/w:t>|<w:(tab|br)\b[^>]*\/>/g)].map(m=>m[2]?" ":m[1]).join("")).trim();if(!text)continue;
    if(/<w:pStyle w:val="(?:Heading|Title|heading|1|2|3)[^"]*"/.test(p)&&text.length<200){if(current.lines.length)sections.push(current);current={title:text,lines:[]};}else current.lines.push(text);
  }
  if(current.lines.length)sections.push(current);return sections;
}
async function pdf(buffer){
  let lib;try{lib=await import("pdfjs-dist/legacy/build/pdf.mjs");}catch{reject(501,"PDF_NOT_INSTALLED","PDF reading is not installed on this server. Upload a Word or text file","قراءة PDF غير مثبتة على هذا الخادم. ارفع ملف Word أو نصًا");}
  let doc;try{doc=await lib.getDocument({data:new Uint8Array(buffer),isEvalSupported:false,useSystemFonts:false,disableFontFace:true,verbosity:0}).promise;}catch{bad("This PDF cannot be opened. It may be damaged or protected","لا يمكن فتح ملف PDF هذا. قد يكون تالفًا أو محميًا");}
  if(doc.numPages>500)bad("The PDF has more than 500 pages","ملف PDF يزيد على 500 صفحة");const sections=[];
  try{for(let n=1;n<=doc.numPages;n++){const page=await doc.getPage(n),content=await page.getTextContent();let line="";const lines=[];for(const item of content.items){line+=item.str;if(item.hasEOL){lines.push(line.trim());line="";}else if(item.str&&!/\s$/.test(line))line+=" ";}lines.push(line.trim());sections.push({title:`p. ${n}`,lines:lines.filter(Boolean)});page.cleanup();}}finally{await doc.destroy?.();}
  if(!sections.some(s=>s.lines.length))bad("This PDF has no text. It may be a scan. Use a version with text","لا يحتوي ملف PDF على نص. قد يكون ممسوحًا ضوئيًا. استخدم نسخة نصية");return sections;
}
// Returns sections [{title, lines[]}] and the type of the file, judged by its content and not only by its name.
export async function extract(name,buffer){
  const ending=/\.([a-z]+)$/i.exec(name)?.[1]?.toLowerCase();if(!KINDS[ending])bad("Upload a TXT, MD, DOCX or PDF file","ارفع ملف TXT أو MD أو DOCX أو PDF");
  if(ending==="pdf"&&buffer.toString("latin1",0,5)!=="%PDF-")bad("This is not a PDF file","هذا ليس ملف PDF");if(ending==="docx"&&buffer.readUInt32LE(0)!==0x04034b50)bad("This is not a Word file","هذا ليس ملف Word");
  let sections;if(ending==="docx")sections=docx(buffer);else if(ending==="pdf")sections=await pdf(buffer);
  else{const text=decode(buffer);if(text.includes("\u0000"))bad("This is not a text file","هذا ليس ملفًا نصيًا");sections=[];let current={title:"",lines:[]};for(const line of text.replace(/\r/g,"").split("\n")){const head=/^#{1,6}\s+(.+)$/.exec(line);if(head){if(current.lines.length)sections.push(current);current={title:head[1].trim(),lines:[]};}else if(line.trim())current.lines.push(line.trim());}if(current.lines.length)sections.push(current);}
  const size=sections.reduce((n,s)=>n+s.lines.reduce((m,l)=>m+l.length,0),0);if(!size)bad("No text was found in this file","لم يُعثر على نص في هذا الملف");if(size>MAX_TEXT)bad("The file contains too much text. Split it","يحتوي الملف على نص كبير جدًا. قسّمه");
  return {type:KINDS[ending],sections};
}
// Passages of about 900 characters. Each keeps the title of its section and a little overlap with the one before.
export function chunk(sections,{size=900,overlap=140}={}){
  const out=[];
  for(const section of sections){
    let buffer="";const push=()=>{const text=buffer.trim();if(text)out.push({section:section.title.slice(0,200),text});};
    for(const line of section.lines.flatMap(l=>l.length>size?l.match(new RegExp(`[\\s\\S]{1,${size}}(?:\\s|$)|[\\s\\S]{1,${size}}`,"g")):[l])){
      if(buffer&&buffer.length+line.length>size){push();const tail=buffer.slice(-overlap),cut=tail.indexOf(" ");buffer=cut>=0?`${tail.slice(cut+1)}\n`:"";}
      buffer+=`${line}\n`;
    }
    push();
  }
  return out;
}
