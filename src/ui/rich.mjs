// Shows plain text with a little structure: headings (##), lists (- or 1.), **bold** and https links.
// Everything is escaped first, so text from people, documents or an AI service can never add markup.
import {esc} from "../core/dom.mjs";
const inline=text=>esc(text).replace(/\*\*([^*\n]+)\*\*/g,"<b>$1</b>").replace(/\bhttps:\/\/[^\s<>"']+[^\s<>"'.,;:!?)\]]/g,url=>`<a href="${url}" target="_blank" rel="noopener noreferrer nofollow">${url}</a>`);
export function richText(value){
  const out=[];let list=null,para=[];
  const flush=()=>{if(para.length){out.push(`<p>${para.map(inline).join("<br>")}</p>`);para=[];}if(list){out.push(`<${list.tag}>${list.items.map(i=>`<li>${inline(i)}</li>`).join("")}</${list.tag}>`);list=null;}};
  for(const raw of String(value||"").replace(/\r/g,"").split("\n")){
    const line=raw.trimEnd(),head=/^#{1,4}\s+(.+)$/.exec(line),item=/^\s*(?:([-*•])|(\d{1,2})[.)])\s+(.+)$/.exec(line);
    if(!line.trim()){flush();continue;}
    if(head){flush();out.push(`<h3>${inline(head[1])}</h3>`);continue;}
    if(item){const tag=item[2]?"ol":"ul";if(para.length||(list&&list.tag!==tag))flush();list??={tag,items:[]};list.items.push(item[3]);continue;}
    if(list)flush();para.push(line);
  }
  flush();return out.join("");
}
