// A small QR code writer: bytes, error correction level M, versions 1 to 6 (up to 106 characters).
// Certificates that a company server issued carry their verification address in it.
const EXP=[],LOG=[];for(let i=0,x=1;i<255;i++){EXP[i]=x;LOG[x]=i;x<<=1;if(x&256)x^=0x11d;}
const mul=(a,b)=>a&&b?EXP[(LOG[a]+LOG[b])%255]:0;
// version: [error correction bytes per block, blocks, data bytes per block, centre of the alignment mark]
const TABLE=[null,[10,1,16,0],[16,1,28,18],[26,1,44,22],[18,2,32,26],[24,2,43,30],[16,4,27,34]];
function correction(data,n){
  let g=[1];for(let i=0;i<n;i++){const next=Array(g.length+1).fill(0);g.forEach((c,j)=>{next[j]^=c;next[j+1]^=mul(c,EXP[i]);});g=next;}
  const r=[...data,...Array(n).fill(0)];
  for(let i=0;i<data.length;i++){const f=r[i];if(f)g.forEach((c,j)=>{r[i+j]^=mul(c,f);});}
  return r.slice(data.length);
}
const MASKS=[(r,c)=>(r+c)%2===0,r=>r%2===0,(r,c)=>c%3===0,(r,c)=>(r+c)%3===0,(r,c)=>(Math.floor(r/2)+Math.floor(c/3))%2===0,(r,c)=>(r*c)%2+(r*c)%3===0,(r,c)=>((r*c)%2+(r*c)%3)%2===0,(r,c)=>((r+c)%2+(r*c)%3)%2===0];
function format(mask){let d=mask<<10;const base=mask;for(let i=4;i>=0;i--)if(d>>(i+10)&1)d^=0x537<<i;return ((base<<10)|d)^0x5412;}
function penalty(m){
  const n=m.length;let score=0,dark=0;const lines=[...m,...m.map((_,c)=>m.map(row=>row[c]))];
  for(const line of lines){
    let run=1;for(let i=1;i<=n;i++){if(i<n&&line[i]===line[i-1])run++;else{if(run>=5)score+=run-2;run=1;}}
    const text=line.map(Number).join("");for(const mark of ["10111010000","00001011101"])for(let at=text.indexOf(mark);at>=0;at=text.indexOf(mark,at+1))score+=40;
  }
  for(let r=0;r<n;r++)for(let c=0;c<n;c++){if(m[r][c])dark++;if(r&&c&&m[r][c]===m[r-1][c]&&m[r][c]===m[r][c-1]&&m[r][c]===m[r-1][c-1])score+=3;}
  return score+Math.floor(Math.abs(dark/(n*n)*100-50)/5)*10;
}
// Returns rows of true (dark) and false, or null when the text is too long.
export function qr(text){
  const bytes=[...new TextEncoder().encode(text)],version=TABLE.findIndex(t=>t&&t[1]*t[2]>=bytes.length+2);if(version<0)return null;
  const [ec,blocks,size,align]=TABLE[version],bits=[],put=(value,n)=>{for(let i=n-1;i>=0;i--)bits.push(value>>i&1);};
  put(4,4);put(bytes.length,8);for(const b of bytes)put(b,8);
  const room=blocks*size*8;put(0,Math.min(4,room-bits.length));while(bits.length%8)bits.push(0);
  const data=[];for(let i=0;i<bits.length;i+=8)data.push(parseInt(bits.slice(i,i+8).join(""),2));for(let i=0;data.length<blocks*size;i++)data.push(i%2?0x11:0xec);
  const parts=Array.from({length:blocks},(_,i)=>data.slice(i*size,(i+1)*size)),checks=parts.map(p=>correction(p,ec)),stream=[];
  for(let i=0;i<size;i++)for(const p of parts)stream.push(p[i]);for(let i=0;i<ec;i++)for(const c of checks)stream.push(c[i]);
  const n=17+4*version,m=Array.from({length:n},()=>Array(n).fill(null)),set=(r,c,v)=>{if(r>=0&&c>=0&&r<n&&c<n)m[r][c]=v;};
  const finder=(r,c)=>{for(let i=-1;i<8;i++)for(let j=-1;j<8;j++)set(r+i,c+j,i>=0&&j>=0&&i<7&&j<7&&(i===0||i===6||j===0||j===6||(i>1&&i<5&&j>1&&j<5)));};
  finder(0,0);finder(0,n-7);finder(n-7,0);
  if(align)for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++)set(align+i,align+j,Math.max(Math.abs(i),Math.abs(j))!==1);
  for(let i=8;i<n-8;i++){m[6][i]=i%2===0;m[i][6]=i%2===0;}
  const spots=[];for(let i=0;i<15;i++)spots.push([i<6?[i,8]:i<8?[i+1,8]:[n-15+i,8],i<8?[8,n-1-i]:i<9?[8,7]:[8,14-i]]);
  for(const pair of spots)for(const [r,c] of pair)m[r][c]=false;m[n-8][8]=true;
  const free=[];for(let right=n-1,up=true;right>0;right-=2,up=!up){if(right===6)right--;for(let k=0;k<n;k++)for(let j=0;j<2;j++){const r=up?n-1-k:k,c=right-j;if(m[r][c]===null)free.push([r,c]);}}
  let best=null;
  MASKS.forEach((mask,id)=>{
    const out=m.map(row=>[...row]);free.forEach(([r,c],i)=>{const bit=(stream[i>>3]??0)>>(7-(i&7))&1;out[r][c]=Boolean(bit)!==mask(r,c);});
    const code=format(id);spots.forEach((pair,i)=>{for(const [r,c] of pair)out[r][c]=Boolean(code>>i&1);});out[n-8][8]=true;
    const score=penalty(out);if(!best||score<best.score)best={score,out};
  });
  return best.out;
}
// One path for all dark squares.
export function qrPath(text,size){
  const m=qr(text);if(!m)return "";const u=size/m.length,f=x=>Math.round(x*100)/100;let d="";
  m.forEach((row,r)=>{for(let c=0;c<row.length;c++)if(row[c]){let e=c;while(row[e+1])e++;d+=`M${f(c*u)} ${f(r*u)}h${f((e-c+1)*u)}v${f(u)}h${f(-(e-c+1)*u)}z`;c=e;}});
  return d;
}
