// CSV that Excel opens correctly: UTF-8 mark, quotes, and no cell that could run as a formula.
export const csvCell=value=>{const text=value===null||value===undefined?"":typeof value==="number"?String(value):String(value).replace(/^([\s]*[=+\-@\t\r])/,"'$1");return /[",\n\r]/.test(text)?`"${text.replace(/"/g,'""')}"`:text;};
export const toCsv=rows=>`\ufeff${rows.map(r=>r.map(csvCell).join(",")).join("\r\n")}\r\n`;
