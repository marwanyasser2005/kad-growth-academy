// CSV that Excel opens correctly: UTF-8 mark, quotes, and no cell that could run as a formula.
export const csvCell=value=>{const text=value===null||value===undefined?"":typeof value==="number"?String(value):String(value).replace(/^([\s]*[=+\-@\t\r])/,"'$1");return /[",\n\r]/.test(text)?`"${text.replace(/"/g,'""')}"`:text;};
export const toCsv=rows=>`\ufeff${rows.map(r=>r.map(csvCell).join(",")).join("\r\n")}\r\n`;
// CSV with quotes, as Excel writes it. A semicolon is accepted, too.
export function parseCsv(text){
  const mark=/^[^\n]*;/.test(text)&&!/^[^\n]*,/.test(text)?";":",",rows=[];let row=[],cell="",quoted=false;
  for(let i=0;i<text.length;i++){const c=text[i];if(quoted){if(c==='"'&&text[i+1]==='"'){cell+='"';i++;}else if(c==='"')quoted=false;else cell+=c;}else if(c==='"')quoted=true;else if(c===mark){row.push(cell);cell="";}else if(c==="\n"){row.push(cell);rows.push(row);row=[];cell="";}else if(c!=="\r")cell+=c;}
  row.push(cell);rows.push(row);return rows.map(r=>r.map(x=>x.trim())).filter(r=>r.some(Boolean));
}
