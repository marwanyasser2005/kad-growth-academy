// Isometric drawings: every course is a building and every finished lesson adds to it. What is not built yet
// is drawn as a wire frame. Nothing here is a picture file: a building is a list of boxes.
import {hue} from "./hues.mjs";
const CX=.866,SY=.5,f=n=>Math.round(n*10)/10;
const at=(x,y,z,u)=>`${f((x-y)*CX*u)} ${f(((x+y)*SY-z)*u)}`;
const spot=(x,y,z,u)=>[f((x-y)*CX*u),f(((x+y)*SY-z)*u)];
const area=pts=>`M${pts.join("L")}Z`;
const face=(pts,fill)=>`<path d="${area(pts)}" fill="${fill}"/>`;

// ---- Colours of a drawing ----
// night: coloured buildings on a dark ground. day: the same on a light ground. model: a white model on a coloured panel.
export function paint(id,mode="day"){
  const h=hue(id);
  if(mode==="model")return {t:"#FFFFFF",l:h.ml,r:h.mr,w:h.mw,w2:h.mx,n:h.mn,wire:h.o==="#FFFFFF"?"rgba(255,255,255,.8)":"rgba(20,22,58,.55)",pole:"#FFFFFF",flag:h.o==="#FFFFFF"?"#FFD15C":"#D7263D",flag2:h.o==="#FFFFFF"?"#E9A92A":"#A81526",g1:"rgba(255,255,255,.22)",g2:"rgba(255,255,255,.13)",g3:"rgba(0,0,0,.14)",sh:"rgba(0,0,0,.16)",trunk:"#FFFFFF",leaf:"#FFFFFF",leaf2:h.ml};
  const c={t:h.t,l:h.l,r:h.r,w:"#FFE7A8",w2:"#FFD879",n:h.n,flag:"#F0384A",flag2:"#B5182A",trunk:"#8A6A55",leaf:"#3FBF7F",leaf2:"#2A9A63"};
  return mode==="night"?{...c,wire:h.b,pole:"#D9DDF5",g1:"#262B63",g2:"#1D2150",g3:"#171A42",sh:"rgba(0,0,0,.3)"}:{...c,wire:h.m,pole:"#464969",g1:"#E9ECFA",g2:"#D5DAF0",g3:"#C3C9E6",sh:"rgba(20,22,58,.16)"};
}

// ---- Parts ----
// A box with windows (win: [rows, width of one bay]) or with ribbon windows (band: rows).
function box(b,c,u){
  const {x,y,z,w,d,h}=b,t=z+h,p=(i,j,k)=>at(i,j,k,u);
  let out=face([p(x,y+d,t),p(x+w,y+d,t),p(x+w,y+d,z),p(x,y+d,z)],c.l)+face([p(x+w,y,t),p(x+w,y+d,t),p(x+w,y+d,z),p(x+w,y,z)],c.r)+face([p(x,y,t),p(x+w,y,t),p(x+w,y+d,t),p(x,y+d,t)],c.t);
  const lit={l:"",r:""};let dark="";
  if(b.win){
    const [rows,bay]=b.win,rh=h/rows;
    for(const side of ["l","r"]){
      const len=side==="l"?w:d,n=Math.max(1,Math.round(len/bay)),cw=len/n;
      for(let r=0;r<rows;r++)for(let i=0;i<n;i++){
        const a=(i+.2)*cw,e=(i+.8)*cw,z0=z+(r+.28)*rh,z1=z+(r+.8)*rh,on=((i*7+r*5+Math.round(x*3+y*5+z*4)+(side==="l"?0:3))%4)!==0;
        const d1=side==="l"?area([p(x+a,y+d,z1),p(x+e,y+d,z1),p(x+e,y+d,z0),p(x+a,y+d,z0)]):area([p(x+w,y+d-a,z1),p(x+w,y+d-e,z1),p(x+w,y+d-e,z0),p(x+w,y+d-a,z0)]);
        if(on)lit[side]+=d1;else dark+=d1;
      }
    }
  }else if(b.band){
    const rh=h/b.band,i=.12;
    for(let r=0;r<b.band;r++){
      const z0=z+(r+.3)*rh,z1=z+(r+.78)*rh;
      lit.l+=area([p(x+i,y+d,z1),p(x+w-i,y+d,z1),p(x+w-i,y+d,z0),p(x+i,y+d,z0)]);lit.r+=area([p(x+w,y+d-i,z1),p(x+w,y+i,z1),p(x+w,y+i,z0),p(x+w,y+d-i,z0)]);
    }
  }
  if(lit.l)out+=`<path d="${lit.l}" fill="${c.w}"/><path d="${lit.r}" fill="${c.w2}"/>`;
  return dark?`${out}<path d="${dark}" fill="${c.n}"/>`:out;
}
const frame=(b,u)=>{const {x,y,z,w,d,h}=b,t=z+h,p=(i,j,k)=>at(i,j,k,u);return `M${p(x,y+d,z)}L${p(x+w,y+d,z)}L${p(x+w,y,z)}M${p(x,y+d,t)}L${p(x+w,y+d,t)}L${p(x+w,y,t)}L${p(x,y,t)}ZM${p(x,y+d,z)}L${p(x,y+d,t)}M${p(x+w,y+d,z)}L${p(x+w,y+d,t)}M${p(x+w,y,z)}L${p(x+w,y,t)}`;};
// What is not built yet stands there as glass: it shows what is coming.
function glass(list,c,u){
  const side={t:"",l:"",r:""};
  for(const {x,y,z,w,d,h} of list){const t=z+h,p=(i,j,k)=>at(i,j,k,u);side.l+=area([p(x,y+d,t),p(x+w,y+d,t),p(x+w,y+d,z),p(x,y+d,z)]);side.r+=area([p(x+w,y,t),p(x+w,y+d,t),p(x+w,y+d,z),p(x+w,y,z)]);side.t+=area([p(x,y,t),p(x+w,y,t),p(x+w,y+d,t),p(x,y+d,t)]);}
  return `<g class="glass" fill="${c.wire}"><path d="${side.l}" fill-opacity=".16"/><path d="${side.r}" fill-opacity=".09"/><path d="${side.t}" fill-opacity=".24"/><path d="${list.map(b=>frame(b,u)).join("")}" fill="none" stroke="${c.wire}" stroke-opacity=".5" stroke-width=".8" stroke-linejoin="round"/></g>`;
}
const line=(d,stroke,width,extra="")=>`<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${f(width)}" stroke-linecap="round" stroke-linejoin="round"${extra}/>`;
const accent=c=>({...c,t:c.flag,l:c.flag,r:c.flag2});
function tree(x,y,c,u,size=1){
  const [cx,cy]=spot(x,y,0,u),r=.2*u*size;
  return `<ellipse cx="${cx}" cy="${cy}" rx="${f(r*.9)}" ry="${f(r*.45)}" fill="${c.sh}"/>${line(`M${cx} ${cy}V${f(cy-r*1.4)}`,c.trunk,r*.24)}<circle cx="${cx}" cy="${f(cy-r*2)}" r="${f(r)}" fill="${c.leaf}"/><path d="M${cx} ${f(cy-r*3)}a${f(r)} ${f(r)} 0 0 1 0 ${f(r*2)}z" fill="${c.leaf2}"/>`;
}
// The plot: a tile that every building stands on.
const PLOT=2.25;
export function plot(c,u,trees=true){
  const s=PLOT,p=(i,j,k)=>at(i,j,k,u);
  return face([p(-s,s,0),p(s,s,0),p(s,s,-.22),p(-s,s,-.22)],c.g2)+face([p(s,-s,0),p(s,s,0),p(s,s,-.22),p(s,-s,-.22)],c.g3)+face([p(-s,-s,0),p(s,-s,0),p(s,s,0),p(-s,s,0)],c.g1)+(trees?tree(-1.9,1.75,c,u,.95)+tree(1.95,-1.7,c,u,.85):"");
}

// ---- The twelve buildings ----
const B=(x,y,z,w,d,h,o={})=>({x,y,z,w,d,h,...o}),win=n=>({win:[1,n]}),band={band:1};
const floors=(x,y,w,d,n,{h=.5,z=0,...o})=>Array.from({length:n},(_,i)=>B(x,y,z+i*h,w,d,h,o));
const rise=list=>[...list].sort((a,b)=>a.z-b.z);
// parts: in the order in which they are built. roof: what crowns the finished building.
export const BUILDINGS={
  // Two towers that talk to each other over a bridge.
  soft:{parts:rise([...floors(-1.5,-.5,1.1,1.2,7,win(.4)),...floors(.55,-.5,1.1,1.2,9,win(.4)),B(-.4,-.2,2,.95,.6,.5,band)]),
    roof:(c,u)=>{const [x,y]=spot(1.1,.1,4.5,u);return `<ellipse cx="${x}" cy="${y}" rx="${f(.34*u)}" ry="${f(.2*u)}" fill="${c.flag}"/>${box(B(-1.3,-.3,3.5,.5,.5,.18),accent(c),u)}`;}},
  // One tower that rises in steps, with a flag.
  lead:{parts:[B(-1.3,-1.3,0,2.6,2.6,.5,band),...floors(-1,-1,2,2,3,{z:.5,...win(.5)}),...floors(-.7,-.7,1.4,1.4,4,{z:2,...win(.45)}),...floors(-.4,-.4,.8,.8,3,{z:4,...win(.4)})],
    roof:(c,u)=>{const [x,y]=spot(0,0,5.5,u);return `${line(`M${x} ${y}V${f(y-1.35*u)}`,c.pole,.07*u)}<path class="wave" d="M${x} ${f(y-1.35*u)}l${f(.85*u)} ${f(.24*u)}l${f(-.85*u)} ${f(.26*u)}z" fill="${c.flag}"/>`;}},
  // Modules that shift, like steps of a flow.
  digital:{parts:[B(-1.4,-1.1,0,2.4,2.2,.8,band),B(-1,-1.4,.8,2.4,2.2,.8,band),B(-1.5,-.8,1.6,2.2,2,.8,band),B(-.7,-1.2,2.4,2.1,2,.8,band),B(-1.1,-.9,3.2,1.8,1.7,.8,band),B(-.5,-1,4,1.5,1.4,.7,band)],
    roof:(c,u)=>box(B(-.1,-.6,4.7,.5,.5,.35),accent(c),u)},
  // Layers around one core, with a signal on top.
  ai:{parts:[B(-1.35,-1.35,0,2.7,2.7,.35),B(-.8,-.8,.35,1.6,1.6,.75,win(.4)),B(-1.35,-1.35,1.1,2.7,2.7,.35),B(-.8,-.8,1.45,1.6,1.6,.75,win(.4)),B(-1.15,-1.15,2.2,2.3,2.3,.35),B(-.65,-.65,2.55,1.3,1.3,.75,win(.43)),B(-.9,-.9,3.3,1.8,1.8,.35)],
    roof:(c,u)=>{const [x,y]=spot(0,0,3.65,u);return `${line(`M${x} ${y}V${f(y-.75*u)}`,c.pole,.08*u)}<circle class="glow" cx="${x}" cy="${f(y-1.05*u)}" r="${f(.36*u)}" fill="${c.flag}"/><circle cx="${f(x-.1*u)}" cy="${f(y-1.15*u)}" r="${f(.11*u)}" fill="#fff" opacity=".7"/>`;}},
  // Terraces. The last one is still a drawing.
  aieng:{parts:[B(-1.5,-1.5,0,3,3,.6,win(.5)),B(-1.5,-1.5,.6,2.5,3,.6,win(.5)),B(-1.5,-1.5,1.2,2.5,2.4,.6,win(.5)),B(-1.5,-1.5,1.8,2,2.4,.6,win(.5)),B(-1.5,-1.5,2.4,2,1.8,.6,win(.5)),B(-1.5,-1.5,3,1.5,1.8,.6,win(.5)),B(-1.5,-1.5,3.6,1.5,1.2,.6,win(.5))],
    roof:(c,u)=>line(frame(B(-1.5,-1.5,4.2,1.5,1.2,.9),u),c.flag,.06*u,` stroke-dasharray="${f(.18*u)} ${f(.14*u)}"`)},
  // A studio with a long hall and a crane beside it.
  practice:{parts:[B(-1.6,-.6,0,3.2,1.5,.6,win(.4)),B(-1.6,-.6,.6,3.2,1.5,.6,win(.4)),B(-1.6,-.6,1.2,1.7,1.5,.6,win(.42)),B(-1.6,-.6,1.8,1.7,1.5,.6,win(.42)),B(-1.6,-.6,2.4,1.7,1.5,.6,win(.42)),B(-1.6,-.6,3,1.7,1.5,.3)],
    roof:(c,u)=>{const p=(x,z)=>at(x,.15,z,u);return `${line(`M${p(1.05,1.2)}L${p(1.05,4.9)}`,c.flag,.16*u)}${line(`M${p(-1.1,4.35)}L${p(2,4.35)}M${p(1.05,4.95)}L${p(-.6,4.35)}M${p(1.05,4.95)}L${p(1.85,4.35)}M${p(-.75,4.35)}L${p(-.75,3.75)}`,c.flag,.085*u)}${box(B(1.55,-.02,4,.4,.34,.3),accent(c),u)}${box(B(-.95,-.02,3.45,.4,.34,.3),{...c,t:c.pole,l:c.pole,r:c.pole},u)}`;}},
  // Floors that start and end like the bars of a programme.
  pm:{parts:[B(-1.7,-.8,0,2,1.6,.55,band),B(-1.3,-.8,.55,2.2,1.6,.55,band),B(-.9,-.8,1.1,2.4,1.6,.55,band),B(-1.2,-.8,1.65,2,1.6,.55,band),B(-.5,-.8,2.2,2.1,1.6,.55,band),B(-.9,-.8,2.75,1.8,1.6,.55,band),B(-.2,-.8,3.3,1.7,1.6,.55,band)],
    roof:(c,u)=>box(B(.4,-.4,3.85,.5,.7,.35),accent(c),u)},
  // A bar chart that people work in.
  data:{parts:[...floors(-1.7,-.55,.75,1.1,2,win(.38)),...floors(-.85,-.55,.75,1.1,4,win(.38)),...floors(0,-.55,.75,1.1,6,win(.38)),...floors(.85,-.55,.75,1.1,8,win(.38))],
    roof:(c,u)=>{const dots=[[-1.3,1.55],[-.45,2.55],[.4,3.55],[1.2,4.7]].map(([x,z])=>spot(x,.55,z,u));return line(`M${dots.map(d=>d.join(" ")).join("L")}`,c.flag,.1*u)+dots.map(([x,y])=>`<circle cx="${x}" cy="${y}" r="${f(.13*u)}" fill="#fff" stroke="${c.flag}" stroke-width="${f(.07*u)}"/>`).join("");}},
  // A strong block on a wide base, with a shield.
  security:{parts:[B(-1.6,-1.6,0,3.2,3.2,.5),B(-1.05,-1.05,.5,2.1,2.1,.8,win(.7)),B(-1.05,-1.05,1.3,2.1,2.1,.8,win(.7)),B(-1.05,-1.05,2.1,2.1,2.1,.8,win(.7)),B(-1.25,-1.25,2.9,2.5,2.5,.4)],
    roof:(c,u)=>{const [x,y]=spot(0,0,3.3,u),s=.62*u;return `<path d="M${x} ${f(y-s*2.1)}l${f(s*.95)} ${f(s*.35)}v${f(s*.75)}c0 ${f(s*.6)} ${f(-s*.5)} ${f(s*.95)} ${f(-s*.95)} ${f(s*1.1)}c${f(-s*.45)} ${f(-s*.15)} ${f(-s*.95)} ${f(-s*.5)} ${f(-s*.95)} ${f(-s*1.1)}v${f(-s*.75)}z" fill="${c.flag}"/>${line(`M${f(x-s*.4)} ${f(y-s*1.05)}l${f(s*.3)} ${f(s*.32)}l${f(s*.55)} ${f(-s*.62)}`,"#fff",s*.2)}`;}},
  // Two halves that meet above a street.
  business:{parts:rise([...floors(-1.55,-.7,1.2,1.4,3,{h:.6,...win(.4)}),...floors(.45,-.7,1.2,1.4,3,{h:.6,...win(.4)}),B(-1.55,-.7,1.8,3.2,1.4,.6,win(.4)),B(-1.55,-.7,2.4,3.2,1.4,.6,win(.4)),B(-1.1,-.7,3,2.3,1.4,.6,win(.46))]),
    roof:(c,u)=>box(B(-1.3,-.9,3.6,2.7,1.8,.14),accent(c),u)},
  // A workshop under a dome.
  innovation:{parts:[B(-1.4,-1.4,0,2.8,2.8,.6,win(.56)),B(-1.4,-1.4,.6,2.8,2.8,.6,win(.56)),B(-1.15,-1.15,1.2,2.3,2.3,.6,win(.46)),B(-1.15,-1.15,1.8,2.3,2.3,.6,win(.46)),B(-.95,-.95,2.4,1.9,1.9,.35)],
    roof:(c,u)=>{const [x,y]=spot(0,0,2.75,u),r=.98*u,q=.57*u;return `<path class="glow" d="M${f(x-r)} ${y}a${f(r)} ${f(r*1.12)} 0 0 1 ${f(2*r)} 0a${f(r)} ${f(q)} 0 0 1 ${f(-2*r)} 0z" fill="${c.flag}"/>${line(`M${f(x-r*.5)} ${f(y+q*.8)}C${f(x-r*.62)} ${f(y-r*.5)} ${f(x-r*.3)} ${f(y-r)} ${x} ${f(y-r*1.12)}C${f(x+r*.3)} ${f(y-r)} ${f(x+r*.62)} ${f(y-r*.5)} ${f(x+r*.5)} ${f(y+q*.8)}M${f(x-r*.93)} ${f(y-r*.4)}Q${x} ${f(y+q*.45)} ${f(x+r*.93)} ${f(y-r*.4)}`,"#fff",.05*u,' stroke-opacity=".65"')}`;}},
  // A gate: steps, an open way in and a pin that says "here".
  onboarding:{parts:[B(-1.5,-1,0,3,2.4,.3),B(-1.3,-1,.3,2.6,1.9,.3),B(-1.2,-.9,.6,.75,1.2,.9,win(.38)),B(.45,-.9,.6,.75,1.2,.9,win(.38)),B(-1.2,-.9,1.5,.75,1.2,.9,win(.38)),B(.45,-.9,1.5,.75,1.2,.9,win(.38)),B(-1.35,-1.05,2.4,2.7,1.5,.55,band)],
    roof:(c,u)=>{const [x,y]=spot(0,-.3,2.95,u),s=.62*u;return `<path d="M${x} ${f(y-.05*u)}c${f(-s*.95)} ${f(-s*1.05)} ${f(-s*1.05)} ${f(-s*1.35)} ${f(-s*.95)} ${f(-s*1.75)}a${f(s)} ${f(s)} 0 0 1 ${f(s*1.9)} 0c${f(s*.1)} ${f(s*.4)} 0 ${f(s*.7)} ${f(-s*.95)} ${f(s*1.75)}z" fill="${c.flag}"/><circle cx="${x}" cy="${f(y-s*1.75)}" r="${f(s*.36)}" fill="#fff"/>`;}}
};
const NAMES=Object.keys(BUILDINGS);
const near=(a,b)=>a.z-b.z||(a.x+a.w/2+a.y+a.d/2)-(b.x+b.w/2+b.y+b.d/2);
const shapeOf=id=>{if(BUILDINGS[id])return BUILDINGS[id];let n=0;for(const c of String(id))n=(n*31+c.charCodeAt(0))>>>0;return BUILDINGS[NAMES[n%NAMES.length]];};
// How many parts stand after a share of the lessons. The first lesson always shows, and the roof waits for the last one.
export function built(id,progress){
  const total=shapeOf(id).parts.length;if(progress>=1)return total;if(progress<=0)return 0;return Math.min(total-1,Math.max(1,Math.floor(progress*total+1e-9)));
}
// A building as a group around the middle of its plot. fresh: parts from this number on are marked as new.
export function building(id,{progress=1,colors,u=24,wires=true,ground=true,trees=true,fresh=Infinity}={}){
  const shape=shapeOf(id),n=built(id,progress),parts=shape.parts.map((p,i)=>({...p,i})),solid=parts.filter(p=>p.i<n).sort(near),open=parts.filter(p=>p.i>=n);
  const cls=i=>i>=fresh?"fl new":"fl";
  return `${ground?plot(colors,u,trees):""}${solid.map(p=>`<g class="${cls(p.i)}" style="--i:${p.i}">${box(p,colors,u)}</g>`).join("")}${wires&&open.length?glass(open,colors,u):""}${n===shape.parts.length&&progress>=1?`<g class="${cls(n)}" style="--i:${n}">${shape.roof(colors,u)}</g>`:""}`;
}
// One building as its own picture.
export const buildingSvg=(id,{mode="day",progress=1,label="",cls="",fresh,trees=true,ground=true}={})=>`<svg class="iso${cls?` ${cls}`:""}" viewBox="-104 -176 208 236" ${label?`role="img" aria-label="${label}"`:'aria-hidden="true" focusable="false"'}>${building(id,{progress,colors:paint(id,mode),u:26,fresh,trees,ground})}</svg>`;

// ---- A track is a staircase: one step for every lesson, and a flag on the last one ----
export function stairs(n,{done=n,colors:c,u=24,fresh=Infinity,trees=true}={}){
  const w=3.9/n,up=3.5/n,p=(i,j,k)=>at(i,j,k,u),steps=Array.from({length:n},(_,i)=>({x:1.95-(i+1)*w,y:-.85,z:0,w,d:1.7,h:(i+1)*up+.1,i}));
  // A carpet runs up the middle: over the front of every step and then over its top.
  const carpet=b=>{const low=b.i?b.h-up:0,x=b.x+b.w;return face([p(x,-.35,b.h),p(x,.35,b.h),p(x,.35,low),p(x,-.35,low)],c.flag2)+face([p(b.x,-.35,b.h),p(x,-.35,b.h),p(x,.35,b.h),p(b.x,.35,b.h)],c.flag);};
  const solid=steps.filter(b=>b.i<done).reverse(),open=steps.filter(b=>b.i>=done).reverse(),[x,y]=spot(1.95-n*w+w/2,-.6,n*up+.1,u);
  return `${plot(c,u,trees)}${open.length?glass(open,c,u):""}${done>=n?`<g class="${n>fresh?"fl new":"fl"}" style="--i:${n}">${line(`M${x} ${y}V${f(y-1.5*u)}`,c.pole,.08*u)}<path class="wave" d="M${x} ${f(y-1.5*u)}l${f(.95*u)} ${f(.27*u)}l${f(-.95*u)} ${f(.29*u)}z" fill="${c.flag}"/></g>`:""}${solid.map(b=>`<g class="${b.i>=fresh?"fl new":"fl"}" style="--i:${b.i}">${box(b,c,u)}${carpet(b)}</g>`).join("")}`;
}
export const stairsSvg=(n,id,{mode="day",done=n,label="",cls="",fresh}={})=>`<svg class="iso${cls?` ${cls}`:""}" viewBox="-104 -176 208 236" ${label?`role="img" aria-label="${label}"`:'aria-hidden="true" focusable="false"'}>${stairs(n,{done,colors:paint(id,mode),u:26,fresh})}</svg>`;

// ---- The town: all courses on one street grid ----
// items: {id, progress, title, path, note}. columns: buildings in the back row; every second row stands half a block nearer.
export function town(items,{columns=6,mode="night",u=17,label=""}={}){
  const G=4.95,dx=G*CX*u,dy=G*SY*u,spots=items.map((item,i)=>{const row=Math.floor(i/columns)*2+(i%columns)%2,col=i%columns;return {item,x:col*dx,y:Math.floor(i/columns)*2*dy+((i%columns)%2)*dy,row};});
  const w=(columns-1)*dx,h=Math.max(...spots.map(s=>s.y)),pad=3.95*u,top=7.1*u,box4=[f(-pad),f(-top),f(w+2*pad),f(h+top+2.55*u)];
  return `<svg class="town" viewBox="${box4.join(" ")}" role="group" aria-label="${label}">${spots.sort((a,b)=>a.y-b.y||a.x-b.x).map(({item,x,y})=>{const body=building(item.id,{progress:item.progress,colors:paint(item.id,mode),u});return `<g transform="translate(${f(x)} ${f(y)})">${item.path?`<a class="lot" href="#${item.path}" aria-label="${item.note||item.title}"><title>${item.note||item.title}</title>${body}</a>`:`<g class="lot">${body}</g>`}</g>`;}).join("")}</svg>`;
}

// ---- Floating plates with a symbol: the picture of one lesson ----
const tile=(w,r,x,y,fill,extra="")=>`<g transform="translate(${x} ${y})"><rect x="${-w/2}" y="${-w/2}" width="${w}" height="${w}" rx="${r}" fill="${fill}" transform="matrix(.866 .5 -.866 .5 0 0)"${extra}/></g>`;
function slab(w,r,y,h,top,side){
  const reach=f(1.732*(w/2-r)+1.2247*r);
  return `${tile(w,r,0,y+h,side)}<rect x="${-reach}" y="${y}" width="${2*reach}" height="${h}" fill="${side}"/>${tile(w,r,0,y,top)}`;
}
export function plates(id,symbol,sprite,{cls=""}={}){
  const h=hue(id);
  return `<svg class="plates${cls?` ${cls}`:""}" viewBox="-110 -92 220 200" aria-hidden="true" focusable="false"><g class="pl" style="--i:0">${tile(104,20,0,62,"rgba(10,12,40,.14)")}${slab(96,18,44,11,h.d,"#0A0C28")}</g><g class="pl" style="--i:1">${slab(96,18,14,11,h.a,h.d)}${tile(76,12,0,14,"none",` stroke="${h.b}" stroke-width="1.5" stroke-opacity=".7" stroke-dasharray="5 4"`)}</g><g class="pl" style="--i:2">${slab(96,18,-20,12,"#FFFFFF",h.b)}<g transform="translate(0 -20) matrix(.866 .5 -.866 .5 0 0)" style="color:${h.a}"><use href="${sprite}#${symbol}" x="-25" y="-25" width="50" height="50"/></g></g><g class="pl" style="--i:3"><path d="M74 -54l9 -5l9 5l-9 5z" fill="${h.m}"/><path d="M74 -54v10l9 5v-10z" fill="${h.a}"/><path d="M92 -54v10l-9 5v-10z" fill="${h.d}"/><path d="M-88 -30l6 -3.500l6 3.500l-6 3.500z" fill="#F0384A"/><path d="M-88 -30v7l6 3.500v-7z" fill="#D7263D"/><path d="M-76 -30v7l-6 3.500v-7z" fill="#A81526"/></g></svg>`;
}
// Layers that pile up while ideas are explained one after the other. The last one carries the symbol of the lesson.
export function layers(id,symbol,sprite,count,shown,{cls=""}={}){
  const h=hue(id),gap=Math.min(30,118/count),base=52,tops=[h.a,h.m,h.b],sides=[h.d,h.a,h.m];
  return `<svg class="plates${cls?` ${cls}`:""}" viewBox="-110 -112 220 220" aria-hidden="true" focusable="false">${tile(104,20,0,base+20,"rgba(10,12,40,.16)")}${Array.from({length:count},(_,i)=>{
    const y=base-i*gap,on=i<shown,last=i===count-1;if(!on)return `<g opacity=".5">${tile(96,18,0,y,"none",' stroke="currentColor" stroke-width="1.2" stroke-dasharray="4 5"')}</g>`;
    return `<g class="${i===shown-1?"fl new":"fl"}" style="--i:0">${slab(96,18,y,10,last?"#FFFFFF":tops[i%3],last?h.b:sides[i%3])}${last?`<g transform="translate(0 ${y}) matrix(.866 .5 -.866 .5 0 0)" style="color:${h.a}"><use href="${sprite}#${symbol}" x="-25" y="-25" width="50" height="50"/></g>`:""}</g>`;}).join("")}</svg>`;
}
