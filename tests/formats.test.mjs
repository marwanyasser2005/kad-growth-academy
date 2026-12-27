// Files that leave the academy: CSV, Excel, calendar. And the prompt checker, which works without any AI.
import test from "node:test";
import assert from "node:assert/strict";
import {loadContent} from "../backend/lib/content-source.mjs";
import {unzipOne} from "../backend/lib/extract.mjs";
import {workbook} from "../backend/lib/xlsx.mjs";
import {calendarFile,nextWeekday} from "../src/core/calendar.mjs";
import {parseCsv,toCsv} from "../src/core/csv.mjs";
import {addDays,daysBetween,localDay,safeFilename} from "../src/core/dom.mjs";
import {checkPrompt,findRisks} from "../src/core/prompt-check.mjs";

test("CSV quotes cells and defuses formulas",()=>{assert.equal(toCsv([["a","b"],['He said "hi"',"=1+1"],[null,-3],["x,y","+44"],["line\nbreak","@me"]]),'\ufeffa,b\r\n"He said ""hi""",\'=1+1\r\n,-3\r\n"x,y",\'+44\r\n"line\nbreak",\'@me\r\n');});
test("CSV import reads quotes, commas, line breaks and semicolons",()=>{assert.deepEqual(parseCsv('name,email\r\n"Ali, Sr.",a@b.co\n\n"Two\nlines",c@d.co'),[["name","email"],["Ali, Sr.","a@b.co"],["Two\nlines","c@d.co"]]);assert.deepEqual(parseCsv("name;email\nسارة;s@b.co"),[["name","email"],["سارة","s@b.co"]]);});
test("an Excel workbook holds numbers as numbers and text as text",()=>{const file=workbook([{name:"A/B: *very* long sheet name that Excel would refuse",rows:[["Name","Score"],["=1+1 & <b>",42],["س",null]],widths:[20,10]}],{rtl:true}),sheet=unzipOne(file,"xl/worksheets/sheet1.xml").toString("utf8");assert(sheet.includes("<v>42</v>"));assert(sheet.includes("=1+1 &amp; &lt;b&gt;"));assert(!sheet.includes("<f>"));const name=/<sheet name="([^"]+)"/.exec(unzipOne(file,"xl/workbook.xml").toString("utf8"))[1];assert(name.length<=31&&!/[/:*]/.test(name),name);});
test("calendar files follow the format that calendars expect",()=>{
  const text=calendarFile([{id:"1",title:"Learning, part 1; read",note:"درس عن التنسيق بين التخصصات في مكتب التصميم، مع مهمة تطبيقية قصيرة في مشروع حقيقي",start:new Date(2026,11,28,9,30),minutes:15,weekly:4}],new Date("2026-12-27T10:00:00Z"));
  assert(text.startsWith("BEGIN:VCALENDAR\r\nVERSION:2.0"));assert(text.includes("SUMMARY:Learning\\, part 1\\; read"));assert(text.includes("DTSTART:20261228T093000"));assert(text.includes("RRULE:FREQ=WEEKLY;COUNT=4"));assert(text.split("\r\n").every(l=>Buffer.byteLength(l)<=75),"long lines are folded");
  assert.equal(localDay(nextWeekday(0,"09:00",new Date(2026,11,27,10,0))),"2027-01-03","today’s time has passed");assert.equal(localDay(nextWeekday(0,"11:00",new Date(2026,11,27,10,0))),"2026-12-27");
});
test("whole days and fixed moments are written in their own way",()=>{
  const text=calendarFile([{id:"a",day:"2026-12-31",title:"Due"},{id:"b",utc:true,start:new Date("2027-01-05T08:30:00Z"),minutes:45,title:"Meeting"}],new Date("2026-12-27T10:00:00Z"));assert.match(text,/DTSTART;VALUE=DATE:20261231\r\nDTEND;VALUE=DATE:20270101/);assert.match(text,/DTSTART:20270105T083000Z\r\nDTEND:20270105T091500Z/);assert.equal(text.match(/BEGIN:VALARM/g).length,1,"no alarm for a whole day");
});
test("dates and file names",()=>{assert.equal(localDay(addDays("2026-12-31",1)),"2027-01-01");assert.equal(daysBetween("2026-12-27","2027-01-03"),7);assert.equal(localDay("nonsense"),"");assert.equal(safeFilename("../../etc/passwd"),"-etc-passwd");});
test("the checker finds data that should not leave the company",()=>{
  for(const [text,id] of [["Write to sara@client.com","email"],["Call 0100 123 4567","phone"],["اتصل على 01001234567","phone"],["Card 4111 1111 1111 1111","id"],["the password is Blue-7","password"],["Total EGP 1,250,000","money"],["المبلغ 3 مليون جنيه","money"],["Ask Eng. Mona","title"],["المهندس كريم","title"],["CONFIDENTIAL draft","secret"],["مستند سري","secret"]])assert(findRisks(text).some(r=>r.id===id),`${id}: ${text}`);
  for(const text of ["Compare two facade options for a school in 120 words.","اكتب ملخصًا من خمس نقاط عن مراجعة الأبواب.","The slab is 250 mm thick, level +12.50.","Use 3 columns and 10 rows, dated 2026-12-27."])assert.deepEqual(findRisks(text),[],text);
});
test("the checker praises complete prompts and shows what is missing in thin ones",()=>{
  assert.equal(checkPrompt("").verdict,"empty");const thin=checkPrompt("make it very professional");assert(["weak","thin"].includes(thin.verdict));assert(thin.vague.length>0);
  const good=checkPrompt("Write an email for the contractor. Facts: the ceiling level on sheet A-101 changed from 2.70 to 2.60 on Tuesday because of the duct. Maximum 120 words, one table with old and new level. If something is missing, ask me.");assert.equal(good.verdict,"strong",JSON.stringify(good.parts.filter(p=>!p.ok).map(p=>p.id)));assert(good.parts.every(p=>p.title.ar&&p.tip.ar&&p.add.ar));
});
test("the academy’s own prompts carry no confidential data",()=>{for(const p of loadContent().prompts)for(const l of ["en","ar"])assert.deepEqual(findRisks(p.template[l].replace(/[{[][^}\]]+[}\]]/g,"")).filter(r=>r.id!=="secret"),[],`${p.id} ${l}`);});
