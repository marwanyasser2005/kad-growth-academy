// Turns a certificate into a PNG or a PDF on this device. Nothing is sent anywhere.
// A picture inside an <img> cannot use the fonts of the page, so the fonts travel inside the SVG.
const NEED=["Alexandria","Plus Jakarta Sans"];
let css=null;
const base64=async url=>{const data=new Uint8Array(await (await fetch(url)).arrayBuffer());let text="";for(let i=0;i<data.length;i+=8192)text+=String.fromCharCode(...data.subarray(i,i+8192));return btoa(text);};
export async function fontCss(){
  if(css)return css;const jobs=[];
  for(const sheet of document.styleSheets){
    let rules=[];try{rules=[...sheet.cssRules];}catch{continue;}
    for(const rule of rules)if(rule.type===CSSRule.FONT_FACE_RULE){
      const family=rule.style.getPropertyValue("font-family").replace(/["']/g,"").trim(),range=rule.style.getPropertyValue("unicode-range"),src=/url\(["']?([^"')]+)["']?\)/.exec(rule.style.getPropertyValue("src"))?.[1];
      if(src&&NEED.includes(family)&&!/U\+100-|U\+0100-/i.test(range))jobs.push(base64(new URL(src,sheet.href||location.href)).then(data=>`@font-face{font-family:"${family}";font-weight:${rule.style.getPropertyValue("font-weight")||400};src:url(data:font/woff2;base64,${data}) format("woff2");unicode-range:${range}}`));
    }
  }
  css=(await Promise.all(jobs)).join("");return css;
}
async function canvasOf(svg,width,height){
  const fonts=await fontCss(),full=svg.replace("<defs>",`<defs><style>${fonts}</style>`).replace("<svg ",`<svg width="${width}" height="${height}" `),image=new Image();
  image.src=`data:image/svg+xml;charset=utf-8,${encodeURIComponent(full)}`;await image.decode();
  const canvas=document.createElement("canvas");canvas.width=width;canvas.height=height;const pen=canvas.getContext("2d");
  // Safari shows embedded fonts only from the second drawing on.
  for(const wait of [0,150]){if(wait)await new Promise(r=>setTimeout(r,wait));pen.fillStyle="#fff";pen.fillRect(0,0,width,height);pen.drawImage(image,0,0,width,height);}
  return canvas;
}
const blobOf=(canvas,type,quality)=>new Promise((ok,no)=>canvas.toBlob(b=>b?ok(b):no(new Error("The picture could not be made")),type,quality));
export async function pngFile(svg,{px:[w,h]},name){const k=w>2000?1.5:2;return new File([await blobOf(await canvasOf(svg,Math.round(w*k),Math.round(h*k)),"image/png")],`${name}.png`,{type:"image/png"});}
// A PDF with one page and one picture. The page has the real paper size.
export function pdfBytes(jpeg,width,height,page,title){
  const enc=new TextEncoder(),parts=[],offsets=[];let size=0;const push=x=>{const b=typeof x==="string"?enc.encode(x):x;parts.push(b);size+=b.length;},pt=mm=>Math.round(mm/25.4*72*100)/100,hex=`FEFF${[...title].flatMap(c=>c.length>1?[c.charCodeAt(0),c.charCodeAt(1)]:[c.charCodeAt(0)]).map(n=>n.toString(16).padStart(4,"0")).join("")}`.toUpperCase();
  const open=n=>{offsets[n]=size;push(`${n} 0 obj\n`);},draw=`q ${pt(page.w)} 0 0 ${pt(page.h)} 0 0 cm /C Do Q`;
  push("%PDF-1.4\n%\u00e2\u00e3\u00cf\u00d3\n");
  open(1);push("<</Type/Catalog/Pages 2 0 R>>\nendobj\n");open(2);push("<</Type/Pages/Kids[3 0 R]/Count 1>>\nendobj\n");
  open(3);push(`<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${pt(page.w)} ${pt(page.h)}]/Resources<</XObject<</C 4 0 R>>>>/Contents 5 0 R>>\nendobj\n`);
  open(4);push(`<</Type/XObject/Subtype/Image/Width ${width}/Height ${height}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${jpeg.length}>>\nstream\n`);push(jpeg);push("\nendstream\nendobj\n");
  open(5);push(`<</Length ${draw.length}>>\nstream\n${draw}\nendstream\nendobj\n`);open(6);push(`<</Title<${hex}>/Creator(KAD ELEVATE Academy)>>\nendobj\n`);
  const start=size;push(`xref\n0 7\n0000000000 65535 f \n${[1,2,3,4,5,6].map(n=>`${String(offsets[n]).padStart(10,"0")} 00000 n \n`).join("")}trailer\n<</Size 7/Root 1 0 R/Info 6 0 R>>\nstartxref\n${start}\n%%EOF\n`);
  const out=new Uint8Array(size);let at=0;for(const b of parts){out.set(b,at);at+=b.length;}return out;
}
export async function pdfFile(svg,page,name,title){
  const [w,h]=page.px,k=w>2000?1.6:2,W=Math.round(w*k),H=Math.round(h*k),jpeg=new Uint8Array(await (await blobOf(await canvasOf(svg,W,H),"image/jpeg",.92)).arrayBuffer());
  return new File([pdfBytes(jpeg,W,H,page,title)],`${name}.pdf`,{type:"application/pdf"});
}
export function saveFile(file){const url=URL.createObjectURL(file),a=document.createElement("a");a.href=url;a.download=file.name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);}
