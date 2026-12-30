export function phaseDays(h,i,start){
 if(h==='7')return 7;
 if(h==='30')return 15;
 if(h==='60'||h==='90')return 30;
 const m=h==='year'?3:1,y=start.getFullYear(),month=start.getMonth(),d=start.getDate();
 return Math.round((Date.UTC(y,month+m,Math.min(d,new Date(y,month+m+1,0).getDate()))-Date.UTC(y,month,d))/86400000);
}
