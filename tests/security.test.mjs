import test from "node:test";
import assert from "node:assert/strict";
import {createLimiter,csrfFor,hashPassword,parseCookies,passwordProblem,safeEqual,sha256,temporaryPassword,validEmail,validPassword,verifyPassword} from "../backend/security.mjs";
import {clean,dateOnly,httpsLink,strings} from "../backend/lib/http.mjs";
import {esc} from "../src/core/dom.mjs";
import {richText} from "../src/ui/rich.mjs";

test("passwords are stored as salted scrypt hashes",async()=>{
  const first=await hashPassword("Strong-phrase-27!"),second=await hashPassword("Strong-phrase-27!");assert.match(first,/^scrypt\$32768\$8\$1\$/);assert.notEqual(first,second);
  assert(await verifyPassword("Strong-phrase-27!",first));assert(!await verifyPassword("wrong-phrase",first));for(const bad of ["broken","","scrypt$1","erased",null])assert(!await verifyPassword("x",bad));
});
test("the password rule wants length and refuses what is easy to guess",()=>{
  for(const good of ["Strong-phrase-27!","four blue paper boats","كلمة سر طويلة ومختلفة"])assert(validPassword(good),good);
  for(const weak of ["short!2","aaaaaaaaaaaaaaa","password-2027-x","Qwerty-qwerty-1","KADesigns-2027!","x".repeat(200),null,undefined,42])assert(!validPassword(weak),String(weak));
  assert(passwordProblem("mariam-likes-tea",["mariam"]));assert(passwordProblem("x").ar&&passwordProblem("x").en);
});
test("temporary passwords are different and pass the rule",()=>{const values=Array.from({length:50},temporaryPassword);assert(values.every(validPassword));assert.equal(new Set(values).size,50);});
test("tokens, cookies and addresses",()=>{
  assert.notEqual(sha256("token"),sha256("other"));assert.notEqual(csrfFor("a"),csrfFor("b"));assert(safeEqual("abc","abc"));assert(!safeEqual("abc","abcd"));assert.deepEqual(parseCookies("a=1; kad_session=abc%20123; bad=%E0%A4%A"),{a:"1",kad_session:"abc 123",bad:"%E0%A4%A"});
  assert(validEmail("a.b@company.example"));for(const bad of ["a@b","a b@c.co","a@c.co,b@d.co","","<a@b.co>",null])assert(!validEmail(bad),String(bad));
});
test("the limiter blocks at its limit, clears and forgets",async()=>{const l=createLimiter();l.hit("k",60000);assert(!l.blocked("k",2));l.hit("k",60000);assert(l.blocked("k",2));l.clear("k");assert(!l.blocked("k",2));l.hit("short",5);await new Promise(r=>setTimeout(r,15));assert(!l.blocked("short",1));l.prune();});
test("input checks",()=>{
  assert.equal(clean("  a\u0000b\r\nc  "),"ab\nc");assert.equal(clean({}),"");assert.equal(clean("x".repeat(30),10).length,10);assert.deepEqual(strings(["a","a",1,null," b "]),["a","b"]);
  assert.equal(dateOnly("2026-02-28"),"2026-02-28");for(const bad of ["2026-02-30","28.02.2026","2026-2-3",5])assert.throws(()=>dateOnly(bad));assert.equal(httpsLink("https://a.example/x"),"https://a.example/x");for(const bad of ["http://a.example","javascript:alert(1)","data:text/html,x","//a.example"])assert.throws(()=>httpsLink(bad),bad);
});
test("text from people never becomes markup",()=>{
  assert.equal(esc('<img src=x onerror="x()">'),"&lt;img src=x onerror=&quot;x()&quot;&gt;");assert.equal(esc("' &"),"&#39; &amp;");assert.equal(esc(null),"");assert.equal(esc(undefined),"");
  const html=richText('# Title\n<script>alert(1)</script> **bold**\n- one\n- https://a.example/?q="><img src=x onerror=alert(1)>\n1. first\njavascript:alert(1) [x](javascript:alert(1))');assert(!/<script|<img|href="javascript/i.test(html),html);assert.match(html,/<h3>Title<\/h3>/);assert.match(html,/<b>bold<\/b>/);assert.match(html,/rel="noopener noreferrer nofollow"/);assert.equal(richText(null),"");
});
