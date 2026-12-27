import test from "node:test";
import assert from "node:assert/strict";
// These modules touch the page only when their functions run, except for one lookup of "document".
globalThis.document??={getElementById:()=>null,addEventListener:()=>{},querySelector:()=>null};
const {toCsv,parseCsv}=await import("../src/pages/team.mjs"),{normalizeSearch,searchAll}=await import("../src/pages/search.mjs");

test("CSV export quotes cells and defuses spreadsheet formulas",()=>{
 assert.equal(toCsv([["a","b"],['He said "hi"',"=1+1"],[null,-3]]),'\ufeff"a","b"\r\n"He said ""hi""","\'=1+1"\r\n"","\'-3"');
});
test("CSV import reads quotes, commas, line breaks and semicolons",()=>{
 assert.deepEqual(parseCsv('\ufeffname,email\r\n"Ali, Sr.",a@b.co\n\n"Two\nlines",c@d.co'),[["name","email"],["Ali, Sr.","a@b.co"],["Two\nlines","c@d.co"]]);
 assert.deepEqual(parseCsv("name;email\nسارة;s@b.co"),[["name","email"],["سارة","s@b.co"]]);
});
test("search folds Arabic spelling and ranks titles first",()=>{
 assert.equal(normalizeSearch("إدارةُ الأولويّات"),"اداره الاولويات");
 assert.equal(searchAll("تفاوض")[0].href,"/unit/connect-negotiate");assert.equal(searchAll("negotiate interests")[0].href,"/unit/connect-negotiate");assert.deepEqual(searchAll("  "),[]);assert.deepEqual(searchAll("zzzz"),[]);
});
