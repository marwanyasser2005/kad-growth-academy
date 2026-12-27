// Small charts without a library. Each one has a text alternative and a table with the same numbers.
import {esc} from "../core/dom.mjs";
import {T,number,state} from "../core/store.mjs";
import {table} from "./components.mjs";

const asTable=(caption,columns,items)=>`<details class="as-table"><summary>${T("Show as a table","عرض كجدول")}</summary>${table({caption,columns,items})}</details>`;
// A chart keeps its text size: on a phone it is drawn for the narrow screen instead of being shrunk.
const narrow=()=>typeof innerWidth==="number"&&innerWidth<640;
const ticksFor=max=>{const raw=max/4,power=10**Math.floor(Math.log10(raw||1)),step=[1,2,2.5,5,10].map(m=>m*power).find(s=>s>=raw)||1,whole=Math.max(1,Math.ceil(step));const s=max<=4?1:Number.isInteger(step)?step:whole;const out=[];for(let v=0;v<=max+s*.999;v+=s)out.push(Math.round(v*100)/100);return out;};
// Horizontal bars: compare named things. items: {label, value, note?, path?}
export function hbars({title,items,unit="",max=0,format=number}){
  const top=max||Math.max(1,...items.map(i=>i.value));
  return `<figure class="chart"><figcaption class="sr">${esc(title)}</figcaption><ul class="hbar">${items.map(i=>`<li data-tip="${esc(`${i.label}: ${format(i.value)}${unit}${i.note?`\n${i.note}`:""}`)}" tabindex="0"><span>${i.path?`<a href="#${esc(i.path)}">${esc(i.label)}</a>`:esc(i.label)}</span><span class="track"><i style="--v:${i.value/top*100}%"></i></span><b>${format(i.value)}${unit}</b></li>`).join("")}</ul></figure>`;
}
// Columns over time. points: {label, value, tip?}. goal draws a named dashed line.
export function columns({title,points,unit="",goal=0,goalLabel=""}){
  const slim=narrow(),W=slim?330:640,H=slim?200:220,L=slim?30:36,B=26,TOP=14,R=8,every=Math.ceil(points.length/(slim?5:14)),rtl=state.language==="ar",list=rtl?[...points].reverse():points,max=Math.max(goal,1,...points.map(p=>p.value)),ticks=ticksFor(max),top=ticks.at(-1),y=v=>TOP+(H-TOP-B)*(1-v/top),slot=(W-L-R)/list.length,w=Math.min(24,slot-4),x0=rtl?R:L;
  return `<figure class="chart"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(`${title}. ${points.map(p=>`${p.label}: ${p.value}${unit}`).join(", ")}`)}">${ticks.map(t=>`<line class="grid-line" x1="${x0}" x2="${W-(rtl?L:R)}" y1="${y(t)}" y2="${y(t)}"/><text x="${rtl?W-L+8:L-8}" y="${y(t)+4}" text-anchor="${rtl?"start":"end"}" direction="ltr">${number(t)}</text>`).join("")}
  ${list.map((p,i)=>{const x=x0+slot*i+(slot-w)/2,h=y(0)-y(p.value),r=Math.min(4,h);return `<g data-tip="${esc(p.tip||`${p.label}: ${number(p.value)}${unit}`)}"><rect x="${x0+slot*i}" y="${TOP}" width="${slot}" height="${H-TOP-B}" fill="transparent"/>${p.value?`<path d="M${x} ${y(0)}V${y(p.value)+r}q0-${r} ${r}-${r}h${w-2*r}q${r} 0 ${r} ${r}V${y(0)}z" fill="var(--c1)"/>`:""}<text x="${x+w/2}" y="${H-8}" text-anchor="middle">${(rtl?i:list.length-1-i)%every?"":esc(p.label)}</text></g>`;}).join("")}
  <line class="axis" x1="${x0}" x2="${W-(rtl?L:R)}" y1="${y(0)}" y2="${y(0)}"/>${goal?`<line x1="${x0}" x2="${W-(rtl?L:R)}" y1="${y(goal)}" y2="${y(goal)}" stroke="var(--text-2)" stroke-width="1.5" stroke-dasharray="6 4"/><text x="${rtl?x0+4:W-R-4}" y="${y(goal)-6}" text-anchor="end" style="fill:var(--text-2)" direction="${rtl?"rtl":"ltr"}">${esc(goalLabel)}</text>`:""}</svg>${asTable(title,[[T("Period","الفترة"),p=>esc(p.label)],[title,p=>`${number(p.value)}${unit}`,{num:true}]],points)}</figure>`;
}
// Radar: the shape of up to ten skills against targets. The table carries the exact levels.
export function radar({title,axes,max=5,series}){
  const slim=narrow(),S=slim?330:360,c=S/2,R=slim?84:124,n=axes.length,angle=i=>-Math.PI/2+i*2*Math.PI/n,at=(i,v)=>[c+Math.cos(angle(i))*R*v/max,c+Math.sin(angle(i))*R*v/max],poly=values=>values.map((v,i)=>at(i,v).map(x=>x.toFixed(1)).join(",")).join(" ");
  const wrap=text=>{const words=text.split(" "),lines=[""];for(const w of words){if((lines.at(-1)+w).length>(slim?11:15)&&lines.at(-1))lines.push(w);else lines[lines.length-1]=`${lines.at(-1)} ${w}`.trim();}return lines;};
  return `<figure class="chart radar"><svg viewBox="${slim?`0 16 ${S} ${S-16}`:`-56 8 ${S+112} ${S-16}`}" role="img" aria-label="${esc(`${title}. ${axes.map((a,i)=>`${a}: ${series.map(s=>`${s.label} ${s.values[i]}`).join(", ")}`).join("; ")}`)}">${[1,2,3,4,5].map(l=>`<polygon class="grid-line" fill="none" points="${poly(axes.map(()=>l))}"/>`).join("")}${axes.map((a,i)=>{const [x,y]=at(i,max);return `<line class="grid-line" x1="${c}" y1="${c}" x2="${x}" y2="${y}"/>`;}).join("")}
  ${series.map(s=>`<polygon points="${poly(s.values)}" fill="${s.fill?`var(${s.color})`:"none"}" fill-opacity=".12" stroke="var(${s.color})" stroke-width="2" stroke-linejoin="round"${s.dash?' stroke-dasharray="6 4"':""}/>${s.dash?"":s.values.map((v,i)=>{const [x,y]=at(i,v);return `<circle cx="${x}" cy="${y}" r="4" fill="var(${s.color})" stroke="var(--surface)" stroke-width="2" data-tip="${esc(`${axes[i]}\n${series.map(q=>`${q.label}: ${number(q.values[i])}`).join("\n")}`)}"/>`;}).join("")}`).join("")}
  ${axes.map((a,i)=>{const [x,y]=at(i,max+.75),cos=Math.cos(angle(i)),lines=wrap(a),anchor=Math.abs(cos)<.25?"middle":(cos>0)===(state.language!=="ar")?"start":"end";const lift=anchor!=="middle"?(lines.length-1)*7:Math.sin(angle(i))<0?(lines.length-1)*15:0;return `<text x="${x}" y="${y-lift}" text-anchor="${anchor}">${lines.map((l,k)=>`<tspan x="${x}" dy="${k?15:4}">${esc(l)}</tspan>`).join("")}</text>`;}).join("")}</svg>
  <div class="legend" style="justify-content:center">${series.map(s=>`<span><i style="--k:var(${s.color});${s.dash?"height:0;border-block-start:2px dashed var(--k);background:none":""}"></i>${esc(s.label)}</span>`).join("")}</div></figure>`;
}
// Lines over time. series: {label, color, values}; labels: x axis.
export function lines({title,labels,series,max=0,unit=""}){
  const slim=narrow(),W=slim?330:640,H=slim?200:230,L=slim?30:36,B=26,TOP=14,R=14,every=Math.ceil(labels.length/(slim?5:12)),rtl=state.language==="ar",top=max||ticksFor(Math.max(1,...series.flatMap(s=>s.values.filter(v=>v!==null)))).at(-1),ticks=ticksFor(top),x=i=>{const p=labels.length>1?i/(labels.length-1):.5;return rtl?W-L-p*(W-L-R):L+p*(W-L-R);},y=v=>TOP+(H-TOP-B)*(1-v/top);
  return `<figure class="chart"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(`${title}. ${series.map(s=>`${s.label}: ${labels.map((l,i)=>s.values[i]===null?"":`${l} ${s.values[i]}${unit}`).filter(Boolean).join(", ")}`).join("; ")}`)}">${ticks.map(t=>`<line class="grid-line" x1="${rtl?R:L}" x2="${rtl?W-L:W-R}" y1="${y(t)}" y2="${y(t)}"/><text x="${rtl?W-L+8:L-8}" y="${y(t)+4}" text-anchor="${rtl?"start":"end"}" direction="ltr">${number(t)}</text>`).join("")}${labels.map((l,i)=>(labels.length-1-i)%every?"":`<text x="${x(i)}" y="${H-8}" text-anchor="middle">${esc(l)}</text>`).join("")}
  ${series.map(s=>{const pts=s.values.map((v,i)=>v===null?null:[x(i),y(v)]).filter(Boolean);return `<polyline points="${pts.map(p=>p.map(n=>n.toFixed(1)).join(",")).join(" ")}" fill="none" stroke="var(${s.color})" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>${s.values.map((v,i)=>v===null?"":`<circle cx="${x(i)}" cy="${y(v)}" r="4" fill="var(${s.color})" stroke="var(--surface)" stroke-width="2" data-tip="${esc(`${labels[i]}\n${s.label}: ${number(v)}${unit}`)}"/>`).join("")}`;}).join("")}</svg>${series.length>1?`<div class="legend">${series.map(s=>`<span><i style="--k:var(${s.color})"></i>${esc(s.label)}</span>`).join("")}</div>`:""}${asTable(title,[[T("Period","الفترة"),r=>esc(r.label)],...series.map((s,k)=>[esc(s.label),r=>r.values[k]===null?"—":`${number(r.values[k])}${unit}`,{num:true}])],labels.map((label,i)=>({label,values:series.map(s=>s.values[i])})))}</figure>`;
}
// Heat map: rows by columns with one hue. cells: values 0..max or null.
export function heat({title,columns:cols,rows,max,format=number}){
  const step=v=>v===null||v===undefined?0:Math.min(4,Math.max(0,Math.ceil(v/max*4)));
  return `<div class="table-wrap" tabindex="0" role="region" aria-label="${esc(title)}"><table class="heat"><caption class="sr">${esc(title)}</caption><thead><tr><td></td>${cols.map(c=>`<th scope="col">${esc(c)}</th>`).join("")}</tr></thead><tbody>${rows.map(r=>`<tr><th scope="row">${esc(r.label)}</th>${r.values.map((v,i)=>`<td class="v${step(v)}" data-tip="${esc(`${r.label} · ${cols[i]}: ${v===null?T("no data","لا بيانات"):format(v)}`)}">${v===null?"–":format(v)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
}
export const stats=items=>`<dl class="stats">${items.map(([label,value,note])=>`<div><dt>${label}</dt><dd>${value}${note?`<small>${note}</small>`:""}</dd></div>`).join("")}</dl>`;

// One tooltip for every mark with data-tip, for the mouse and for keyboard focus.
let box=null;
const hide=()=>{box?.remove();box=null;};
function show(el,x,y){
  if(!box){box=document.createElement("div");box.className="tipbox";box.setAttribute("aria-hidden","true");document.body.appendChild(box);}
  box.textContent=el.dataset.tip;const r=box.getBoundingClientRect();box.style.left=`${Math.max(8,Math.min(innerWidth-r.width-8,x-r.width/2))}px`;box.style.top=`${y-r.height-12<8?y+16:y-r.height-12}px`;
}
if(typeof document!=="undefined"){
  document.addEventListener("pointermove",e=>{const el=e.target.closest?.("[data-tip]");if(el)show(el,e.clientX,e.clientY);else hide();},{passive:true});
  document.addEventListener("focusin",e=>{const el=e.target.closest?.("[data-tip]");if(el&&el.matches(":focus-visible")){const r=el.getBoundingClientRect();show(el,r.left+r.width/2,r.top);}});
  document.addEventListener("focusout",hide);window.addEventListener("hashchange",hide);window.addEventListener("scroll",hide,{passive:true});
}
